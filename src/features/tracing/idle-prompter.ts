/**
 * Nudges a child who stopped touching the board: calls `prompt` after `delayMs` of
 * silence, at most `maxPrompts` times in a row (an abandoned iPad must not talk forever).
 * `prompt` returns false when it chose to stay quiet (a voice is playing) → tried again
 * after another delay without using up a prompt.
 */
export interface IdlePrompter {
  /** (Re)start waiting, with a fresh prompt budget. */
  arm(): void;
  disarm(): void;
}

export function createIdlePrompter(delayMs: number, maxPrompts: number, prompt: () => boolean): IdlePrompter {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let used = 0;

  function wait(): void {
    timer = setTimeout(() => {
      if (prompt()) used++;
      if (used < maxPrompts) wait();
    }, delayMs);
  }

  function disarm(): void {
    clearTimeout(timer);
    timer = undefined;
  }

  return {
    arm() {
      disarm();
      used = 0;
      wait();
    },
    disarm,
  };
}
