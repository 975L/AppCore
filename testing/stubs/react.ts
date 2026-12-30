/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// A hook outside any screen reads the current value, which is all the tests ask of it
export function useSyncExternalStore<T>(_subscribe: (listener: () => void) => () => void, getSnapshot: () => T): T {
  return getSnapshot();
}

// An effect outside any screen is kept, not run, for a test to run it and its cleanup itself
export const effects: (() => void | (() => void))[] = [];

export function useEffect(effect: () => void | (() => void), _deps?: unknown[]) {
  effects.push(effect);
}
