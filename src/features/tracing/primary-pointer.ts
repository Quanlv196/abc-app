/**
 * Single-finger filter for the tracing gesture (pure, no gesture-handler types).
 * While a stroke is being traced, only the finger that started it counts — extra fingers
 * and a resting palm are ignored. When the caller allows it (see `TraceInput.canTakeOver`)
 * a new finger replaces the tracked one, so a palm that landed first never locks the
 * child out, even if it landed on the start dot.
 */
export interface PrimaryPointer {
  /** A finger touched down. True → it is now the tracked one. */
  accept(id: number, canTakeOver: boolean): boolean;
  isPrimary(id: number): boolean;
  /** Stop tracking. True only if `id` was the tracked finger. */
  release(id: number): boolean;
  /** Stop tracking whatever is tracked. True if something was. */
  releaseAny(): boolean;
}

export function createPrimaryPointer(): PrimaryPointer {
  let primary: number | null = null;
  return {
    accept(id, canTakeOver) {
      if (primary !== null && !canTakeOver) return false;
      primary = id;
      return true;
    },
    isPrimary: (id) => primary === id,
    release(id) {
      if (primary !== id) return false;
      primary = null;
      return true;
    },
    releaseAny() {
      const had = primary !== null;
      primary = null;
      return had;
    },
  };
}
