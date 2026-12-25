// The code downloaded in the background, played by a test: whether one waits, and the restarts asked
const listeners = new Set<(event: { context: { isUpdatePending: boolean } }) => void>();

export const latestContext = { isUpdatePending: false };

export const updates = {
  reloads: 0,
  reset() {
    latestContext.isUpdatePending = false;
    updates.reloads = 0;
    listeners.clear();
  },
};

// The code downloaded while the app runs
export function downloaded() {
  latestContext.isUpdatePending = true;
  listeners.forEach((listener) => listener({ context: latestContext }));
}

export function addUpdatesStateChangeListener(listener: (event: { context: { isUpdatePending: boolean } }) => void) {
  listeners.add(listener);

  return { remove: () => listeners.delete(listener) };
}

export async function reloadAsync(): Promise<void> {
  updates.reloads += 1;
}
