/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

type Found = {
  updateAvailable: boolean;
  updateInProgress?: boolean;
  readyToInstall?: boolean;
  flexibleAllowed?: boolean;
  storeVersion?: string | null;
};

const listeners = new Map<string, () => void>();

// The store, played by a test: the version it has, what the app asked of it, and whether it fails
export const play = {
  found: { updateAvailable: false } as Found,
  started: [] as unknown[][],
  completed: 0,
  broken: false,
  reset() {
    play.found = { updateAvailable: false };
    play.started = [];
    play.completed = 0;
    play.broken = false;
    listeners.clear();
  },
};

// Throws when the test made the store fail
function check() {
  if (play.broken) {
    throw new Error("Store out of reach");
  }
}

// What the store tells the app
export const tell = (event: string) => listeners.get(event)?.();

export async function checkForUpdate(): Promise<Found> {
  check();

  return play.found;
}

export async function startUpdate(...options: unknown[]): Promise<boolean> {
  check();
  play.started.push(options);

  return true;
}

export async function completeUpdate(): Promise<boolean> {
  check();
  play.completed += 1;

  return true;
}

export function addUpdateListener(event: string, listener: () => void) {
  listeners.set(event, listener);

  return () => listeners.delete(event);
}
