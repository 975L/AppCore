// The phone's keystore, held in memory
export const secured = new Map<string, string>();

export async function getItemAsync(key: string): Promise<string | null> {
  return secured.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  secured.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  secured.delete(key);
}
