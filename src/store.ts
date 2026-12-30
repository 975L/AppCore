/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useSyncExternalStore } from "react";

// A value held outside the screens, which every screen reading it follows: set it once, they all show the new one
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();

  // Stable, so a screen subscribes once and not on each render
  const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };
  const get = () => value;

  return {
    get,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    use: (): T => useSyncExternalStore(subscribe, get),
  };
}
