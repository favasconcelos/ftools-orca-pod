export type RefreshScheduler = {
  /** Runs once after `delayMs`; calls made while one is already waiting are coalesced. */
  schedule(delayMs?: number): void;
  /** Runs now and resolves when that run, and any run requested during it, has finished. */
  flush(): Promise<void>;
  dispose(): void;
};

/**
 * Debounces and serialises refreshes: one runs at a time, and a request during a run
 * asks for exactly one more.
 * @param run The refresh to perform.
 * @param onError Called when `run` throws; the scheduler keeps going.
 * @param debounceMs Default delay of `schedule`.
 * @returns The scheduler handle.
 */
export function createRefreshScheduler(run: () => Promise<void>, onError: (error: unknown) => void, debounceMs: number): RefreshScheduler {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inflight: Promise<void> | null = null;
  let pending = false;

  function flush(): Promise<void> {
    if (inflight) {
      pending = true;
      return inflight;
    }
    inflight = (async () => {
      try {
        do {
          pending = false;
          await run();
        } while (pending);
      } catch (error) {
        onError(error);
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  return {
    dispose() {
      if (timer) {
        clearTimeout(timer);
      }
      timer = undefined;
    },
    flush,
    schedule(delayMs = debounceMs) {
      if (timer) {
        return;
      }
      timer = setTimeout(() => {
        timer = undefined;
        void flush();
      }, delayMs);
    },
  };
}
