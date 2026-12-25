// A hook outside any screen reads the current value, which is all the tests ask of it
export function useSyncExternalStore<T>(
  _subscribe: (listener: () => void) => () => void,
  getSnapshot: () => T,
): T {
  return getSnapshot();
}

// An effect outside any screen is kept, not run, for a test to run it and its cleanup itself
export const effects: (() => void | (() => void))[] = [];

export function useEffect(
  effect: () => void | (() => void),
  _deps?: unknown[],
) {
  effects.push(effect);
}
