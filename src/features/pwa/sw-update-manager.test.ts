const mockWorkbox = { addEventListener: jest.fn(), register: jest.fn(), messageSkipWaiting: jest.fn(), update: jest.fn() };
jest.mock('workbox-window', () => ({ Workbox: jest.fn(() => mockWorkbox) }));

const mockSavePending = jest.fn<Promise<boolean>, []>();
jest.mock('@/features/progress/progress-recovery-actions', () => ({ savePendingProgress: () => mockSavePending() }));

type Sw = typeof import('./sw-update-manager.web');

const settle = () => new Promise((resolve) => setImmediate(resolve));
/** Fires a workbox event the module subscribed to (last subscription wins). */
const emit = (name: string, isUpdate = false) => {
  const call = mockWorkbox.addEventListener.mock.calls.filter(([event]) => event === name).pop();
  if (!call) throw new Error(`no listener for ${name}`);
  (call[1] as (e: { isUpdate: boolean }) => void)({ isUpdate });
};

describe('service worker updates', () => {
  const dev = __DEV__;
  let sw: Sw;

  beforeAll(() => {
    Object.assign(globalThis, { __DEV__: false });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { serviceWorker: {} } });
  });
  afterAll(() => Object.assign(globalThis, { __DEV__: dev }));

  // The module keeps `wb`, `waiting` and `registered` at module level, so each test gets a fresh copy.
  beforeEach(() => {
    jest.clearAllMocks();
    mockWorkbox.register.mockResolvedValue({ scope: '/', waiting: null });
    mockWorkbox.update.mockResolvedValue(undefined);
    mockSavePending.mockResolvedValue(true);
    jest.isolateModules(() => {
      sw = require('./sw-update-manager.web') as Sw;
    });
  });

  it('checks for a new version when none is waiting', async () => {
    sw.registerServiceWorker();
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.update).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.messageSkipWaiting).not.toHaveBeenCalled();
  });

  it('cold start: applies a version that was already waiting, before any waiting event', async () => {
    mockWorkbox.register.mockResolvedValue({ scope: '/', waiting: {} });
    sw.registerServiceWorker();
    expect(sw.hasWaitingUpdate()).toBe(false);
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.messageSkipWaiting).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.update).not.toHaveBeenCalled();
  });

  it('cold start race: the call comes before register() resolves, and the waiting version is still applied', async () => {
    let resolveRegister: (reg: object) => void = () => undefined;
    mockWorkbox.register.mockReturnValue(new Promise((resolve) => (resolveRegister = resolve)));
    sw.registerServiceWorker();
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.messageSkipWaiting).not.toHaveBeenCalled();
    resolveRegister({ scope: '/', waiting: {} });
    await settle();
    expect(mockWorkbox.messageSkipWaiting).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.update).not.toHaveBeenCalled();
  });

  it('waiting event that arrives after the first call: the next call applies it', async () => {
    sw.registerServiceWorker();
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.update).toHaveBeenCalledTimes(1);

    emit('waiting');
    expect(sw.hasWaitingUpdate()).toBe(true);
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.messageSkipWaiting).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.update).toHaveBeenCalledTimes(1);
  });

  it('register() rejects: no throw, and the call falls back to an update check', async () => {
    mockWorkbox.register.mockRejectedValue(new Error('SecurityError'));
    expect(() => sw.registerServiceWorker()).not.toThrow();
    expect(() => sw.applyUpdateIfSafe()).not.toThrow();
    await settle();
    expect(mockWorkbox.update).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.messageSkipWaiting).not.toHaveBeenCalled();
  });

  it('update check fails (offline): error is caught, nothing is applied', async () => {
    mockWorkbox.update.mockRejectedValue(new Error('offline'));
    sw.registerServiceWorker();
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.update).toHaveBeenCalledTimes(1);
    expect(mockWorkbox.messageSkipWaiting).not.toHaveBeenCalled();
  });

  it('applyUpdateIfSafe before registerServiceWorker: does nothing', async () => {
    sw.applyUpdateIfSafe();
    await settle();
    expect(mockWorkbox.update).not.toHaveBeenCalled();
    expect(mockWorkbox.messageSkipWaiting).not.toHaveBeenCalled();
  });

  it('does not register in dev mode', async () => {
    Object.assign(globalThis, { __DEV__: true });
    try {
      sw.registerServiceWorker();
      expect(mockWorkbox.register).not.toHaveBeenCalled();
    } finally {
      Object.assign(globalThis, { __DEV__: false });
    }
  });

  describe('reload once the new version controls the page', () => {
    const page = { pathname: '/', reload: jest.fn() };
    const control = async (pathname: string, isUpdate = true) => {
      page.pathname = pathname;
      sw.registerServiceWorker();
      emit('controlling', isUpdate);
      await jest.advanceTimersByTimeAsync(0);
    };

    beforeAll(() => Object.defineProperty(globalThis, 'location', { configurable: true, value: page }));
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('reloads at once on a screen that is not a lesson', async () => {
      await control('/profiles');
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('does not reload on the first install', async () => {
      await control('/', false);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(page.reload).not.toHaveBeenCalled();
    });

    it.each(['/trace/letter-a', '/games/listen-choose'])('%s: waits until the screen is left, then reloads once', async (path) => {
      await control(path);
      await jest.advanceTimersByTimeAsync(10 * 60_000);
      expect(page.reload).not.toHaveBeenCalled();
      page.pathname = '/lesson-complete'; // its JS file may be gone already
      await jest.advanceTimersByTimeAsync(500);
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('waits while new progress could not be written', async () => {
      mockSavePending.mockResolvedValue(false);
      await control('/home');
      await jest.advanceTimersByTimeAsync(60_000);
      expect(page.reload).not.toHaveBeenCalled();
      mockSavePending.mockResolvedValue(true);
      await jest.advanceTimersByTimeAsync(5_000);
      expect(page.reload).toHaveBeenCalledTimes(1);
    });

    it('a lesson opened while the write was failing is not interrupted either', async () => {
      mockSavePending.mockResolvedValue(false);
      await control('/home');
      page.pathname = '/trace/letter-a';
      mockSavePending.mockResolvedValue(true);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(page.reload).not.toHaveBeenCalled();
      page.pathname = '/letters/letter-a';
      await jest.advanceTimersByTimeAsync(5_000);
      expect(page.reload).toHaveBeenCalledTimes(1);
    });
  });
});
