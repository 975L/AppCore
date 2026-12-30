/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 } as const;

// Apple's window, answered by a test
export const apple: { answer: (nonce?: string) => Promise<string | null> } = { answer: async () => "apple-token" };

export async function signInAsync(options: { nonce?: string }): Promise<{ identityToken: string | null }> {
  return { identityToken: await apple.answer(options.nonce) };
}
