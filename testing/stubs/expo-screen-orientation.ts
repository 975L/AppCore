// The last orientation the app asked for, read by a test
export const asked: { last: "free" | "portrait" | null } = { last: null };

export const OrientationLock = { PORTRAIT_UP: 2 };

export async function unlockAsync() {
  asked.last = "free";
}

export async function lockAsync(_lock: number) {
  asked.last = "portrait";
}
