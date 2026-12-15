import { createIdlePrompter } from './idle-prompter';

describe('idle prompter', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('prompts after each delay, up to the maximum', () => {
    const prompt = jest.fn(() => true);
    createIdlePrompter(6000, 3, prompt).arm();
    jest.advanceTimersByTime(5999);
    expect(prompt).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(prompt).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(60_000);
    expect(prompt).toHaveBeenCalledTimes(3);
  });

  it('a skipped prompt (voice busy) does not use up the budget', () => {
    let busy = true;
    const spoken = jest.fn();
    createIdlePrompter(6000, 1, () => {
      if (busy) return false;
      spoken();
      return true;
    }).arm();
    jest.advanceTimersByTime(12_000);
    expect(spoken).not.toHaveBeenCalled();
    busy = false;
    jest.advanceTimersByTime(60_000);
    expect(spoken).toHaveBeenCalledTimes(1);
  });

  it('disarm stops it, arm restarts the wait and the budget', () => {
    const prompt = jest.fn(() => true);
    const idle = createIdlePrompter(6000, 1, prompt);
    idle.arm();
    jest.advanceTimersByTime(5000);
    idle.disarm();
    jest.advanceTimersByTime(60_000);
    expect(prompt).not.toHaveBeenCalled();
    idle.arm();
    jest.advanceTimersByTime(6000);
    idle.arm();
    jest.advanceTimersByTime(6000);
    expect(prompt).toHaveBeenCalledTimes(2);
  });

  it('arming twice still prompts once per delay (no doubled timers)', () => {
    const prompt = jest.fn(() => true);
    const idle = createIdlePrompter(6000, 5, prompt);
    idle.arm();
    jest.advanceTimersByTime(3000);
    idle.arm();
    jest.advanceTimersByTime(5999);
    expect(prompt).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(prompt).toHaveBeenCalledTimes(1);
  });
});
