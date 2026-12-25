// The phone's lock, answered by a test: whether it holds keys, and what it signs
export const lock: { supported: boolean; answer: () => Promise<object | null> } = {
  supported: true,
  answer: async () => ({ id: "key-1" }),
};

export const isSupported = () => lock.supported;
export const create = (_options: object) => lock.answer();
export const get = (_options: object) => lock.answer();
