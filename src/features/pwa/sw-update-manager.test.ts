import type { HydrationPhase } from '@/features/progress/progress-hydration-status';

const mockSavePending = jest.fn<Promise<boolean>, []>();
const mockHydration: { phase: HydrationPhase } = { phase: 'ready' };
jest.mock('@/features/progress/progress-recovery-actions', () => ({ savePendingProgress: () => mockSavePending() }));
jest.mock('@/features/progress/progress-hydration-status', () => ({ useHydrationStatus: { getState: () => mockHydration } }));

type Sw = typeof import('./sw-update-manager.web');

/** The parts of EventTarget the module uses. */
class Target {
  private listeners: [string, () => void][] = [];
  addEventListener(name: string, fn: () => void) {
    this.listeners.push([name, fn]);
  }
  fire(name: string) {
    this.listeners.filter(([n]) => n === name).forEach(([, fn]) => fn());
  }
}

class Worker extends Target {
  postMessage = jest.fn();
  constructor(public state: string) {
    super();
  }
  become(state: string) {
    this.state = state;
    this.fire('statechange');
  }
}

class Registration extends Target {
  scope = '/';
  installing: Worker | null = null;
  waiting: Worker | null = null;
  update = jest.fn(async () => undefined);
  constructor(public active: Worker | null = new Worker('activated')) {
    super();
  }
  /** The server has a new version: the browser starts downloading it. */
  startDownload(): Worker {
    this.installing = new Worker('installing');
    this.fire('updatefound');
    return this.installing;
  }
  finishDownload() {
    this.waiting = this.installing;
    this.installing = null;
    this.waiting!.become('installed');
  }
}

class Container extends Target {
  controller: object | null = {};
  register = jest.fn();
}

describe('service worker updates', () => {
  const dev = __DEV__;
  const page = { pathname: '/home', reload: jest.fn(), assign: jest.fn() };
  let doc: Target & { visibilityState: string };
  let container: Container;
  let reg: Registration;
  let sw: Sw;

  const flush = () => jest.advanceTimersByTimeAsync(0);
  const start = async (pathname = '/home') => {
    page.pathname = pathname;
    sw.registerServiceWorker();
    await flush();
    reg.update.mockClear();
  };
  const download = async () => {
    const worker = reg.startDownload();
    reg.finishDownload();
    await flush();
    return worker;
  };
  const comeBack = async (pathname: string, state = 'visible') => {
    page.pathname = pathname;
    doc.visibilityState = state;
    doc.fire('visibilitychange');
    await flush();
  };
  const define = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { configurable: true, value });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockSavePending.mockResolvedValue(true);
    mockHydration.phase = 'ready';
    doc = Object.assign(new Target(), { visibilityState: 'visible' });
    container = new Container();
    reg = new Registration();
    container.register.mockImplementation(async () => reg);
    Object.assign(globalThis, { __DEV__: false });
    define('navigator', { serviceWorker: container });
    define('location', page);
    define('document', doc);
    // The module keeps its state at module level: a fresh copy for each test.
    jest.isolateModules(() => {
      sw = require('./sw-update-manager.web') as Sw;
    });
  });
  afterEach(() => jest.useRealTimers());
  afterAll(() => Object.assign(globalThis, { __DEV__: dev }));

  it('does not register in dev mode, and every call is then harmless', async () => {
    Object.assign(globalThis, { __DEV__: true });
    sw.registerServiceWorker();
    sw.applyUpdateIfSafe();
    await expect(sw.checkForUpdate(jest.fn())).resolves.toBe('failed');
    expect(container.register).not.toHaveBeenCalled();
  });

  describe('at a safe point', () => {
    it('looks for a new version when none is waiting', async () => {
      await start();
      sw.applyUpdateIfSafe();
      await flush();
      expect(reg.update).toHaveBeenCalledTimes(1);
    });

    it('cold start: applies a waiting version although the registration is not known yet', async () => {
      reg.waiting = new Worker('installed');
      page.pathname = '/';
      sw.registerServiceWorker();
      expect(sw.hasWaitingUpdate()).toBe(false);
      sw.applyUpdateIfSafe();
      await flush();
      expect(reg.waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    });

    it('not applied when the child opened a lesson before the browser answered', async () => {
      reg.waiting = new Worker('installed');
      page.pathname = '/';
      sw.registerServiceWorker();
      sw.applyUpdateIfSafe();
      page.pathname = '/trace/letter-a';
      await flush();
      expect(reg.waiting.postMessage).not.toHaveBeenCalled();
    });

    it('survives a failed registration', async () => {
      container.register.mockRejectedValue(new TypeError('offline'));
      await start();
      sw.applyUpdateIfSafe();
      await flush();
      expect(sw.hasWaitingUpdate()).toBe(false);
    });
  });

  describe('a version that finished downloading', () => {
    it('is applied at once on screen 01', async () => {
      await start('/');
      expect((await download()).postMessage).toHaveBeenCalledTimes(1);
    });

    it.each(['/home', '/trace/letter-a', '/parent/report'])('waits on %s', async (path) => {
      await start(path);
      expect((await download()).postMessage).not.toHaveBeenCalled();
      expect(sw.hasWaitingUpdate()).toBe(true);
    });

    it('waits on screen 01 while the recovery screen is shown there', async () => {
      mockHydration.phase = 'recovery';
      await start('/');
      expect((await download()).postMessage).not.toHaveBeenCalled();
    });

    it('waits while progress could not be written: taking over deletes the old files', async () => {
      mockSavePending.mockResolvedValue(false);
      await start('/');
      expect((await download()).postMessage).not.toHaveBeenCalled();
    });
  });

  describe('coming back from the background', () => {
    it.each(['/home', '/trace/letter-a', '/parent/report'])('%s: looks for a new version', async (path) => {
      await start();
      await comeBack(path, 'hidden');
      expect(reg.update).not.toHaveBeenCalled();
      await comeBack(path);
      expect(reg.update).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['/home', 1],
      ['/letters/letter-a', 1],
      ['/trace/letter-a', 0],
      ['/games/listen-choose', 0],
      ['/lesson-complete', 0],
      ['/stickers/new', 0],
      ['/parent/report', 0],
    ])('%s: a downloaded version is applied %d time(s)', async (path, times) => {
      await start();
      const worker = await download();
      await comeBack(path);
      expect(worker.postMessage).toHaveBeenCalledTimes(times);
    });

    it('tries once more when the network is not back yet', async () => {
      await start();
      reg.update.mockRejectedValueOnce(new TypeError('offline'));
      await comeBack('/home');
      await jest.advanceTimersByTimeAsync(5_000);
      expect(reg.update).toHaveBeenCalledTimes(2);
    });

    it('starts a first install over after it was cut off', async () => {
      reg.active = null;
      await start();
      await comeBack('/home');
      expect(container.register).toHaveBeenCalledTimes(2);
      expect(reg.update).not.toHaveBeenCalled(); // rejects without a worker
    });
  });

  describe('once a version controls the page', () => {
    const takeOver = async (pathname: string) => {
      await start(pathname);
      container.fire('controllerchange');
      await flush();
    };

    it('reloads at once on a screen that is not a lesson', async () => {
      await takeOver('/profiles');
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('first install: no reload, but the next version in the same session does reload', async () => {
      container.controller = null;
      reg.active = null;
      await takeOver('/');
      await jest.advanceTimersByTimeAsync(60_000);
      expect(page.reload).not.toHaveBeenCalled();
      container.fire('controllerchange');
      await flush();
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('opens screen 01 from the report, keeps the gate (and its ?next=)', async () => {
      await takeOver('/parent/report');
      expect(page.assign).toHaveBeenCalledWith('/');
      page.pathname = '/parent/gate';
      container.fire('controllerchange');
      await flush();
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it.each(['/trace/letter-a', '/games/listen-choose'])('%s: waits until the screen is left, then reloads once', async (path) => {
      await takeOver(path);
      await jest.advanceTimersByTimeAsync(10 * 60_000);
      expect(page.reload).not.toHaveBeenCalled();
      page.pathname = '/lesson-complete'; // its JS file may be gone already
      await jest.advanceTimersByTimeAsync(500);
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('waits while progress could not be written, also when a lesson was opened meanwhile', async () => {
      mockSavePending.mockResolvedValue(false);
      await takeOver('/home');
      await jest.advanceTimersByTimeAsync(60_000);
      page.pathname = '/trace/letter-a';
      mockSavePending.mockResolvedValue(true);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(page.reload).not.toHaveBeenCalled();
      page.pathname = '/letters/letter-a';
      await jest.advanceTimersByTimeAsync(5_000);
      expect(page.reload).toHaveBeenCalledTimes(1);
    });
  });

  describe('check asked for by a parent', () => {
    const check = async () => {
      await start('/parent/report');
      const onDownload = jest.fn();
      return { onDownload, result: sw.checkForUpdate(onDownload) };
    };

    it('nothing new', async () => {
      const { result, onDownload } = await check();
      await expect(result).resolves.toBe('latest');
      expect(onDownload).not.toHaveBeenCalled();
    });

    it('new version: reports the download, then that it is ready', async () => {
      reg.update.mockImplementation(async () => void reg.startDownload());
      const { result, onDownload } = await check();
      await flush();
      expect(onDownload).toHaveBeenCalledTimes(1);
      reg.finishDownload();
      await expect(result).resolves.toBe('ready');
    });

    it('a download that breaks off is a failure', async () => {
      reg.update.mockImplementation(async () => void reg.startDownload());
      const { result } = await check();
      await flush();
      reg.installing!.become('redundant');
      await expect(result).resolves.toBe('failed');
    });

    it('no network is a failure', async () => {
      await start();
      reg.update.mockRejectedValue(new TypeError('offline'));
      await expect(sw.checkForUpdate(jest.fn())).resolves.toBe('failed');
    });

    it.each([
      ['a server that never answers', 15_000, () => new Promise<undefined>(() => undefined)],
      ['a download that never ends', 120_000, async () => void reg.startDownload()],
    ])('%s is a failure after a while', async (_name, ms, update) => {
      await start();
      reg.update.mockImplementation(update);
      const result = sw.checkForUpdate(jest.fn());
      await jest.advanceTimersByTimeAsync(ms);
      await expect(result).resolves.toBe('failed');
    });
  });
});
