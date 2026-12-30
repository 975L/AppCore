/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

type Params = { webClientId: string; iosClientId?: string | null; nonce?: string | null };

// Google's window, answered by a test: what it was opened with, and the token it hands, null when closed
export const google: { opened: Params | null; answer: () => Promise<string | null> } = { opened: null, answer: async () => "google-token" };

export const GoogleOneTapSignIn = {
  configure(params: Params) {
    google.opened = params;
  },
  async checkPlayServices() {},
  async presentExplicitSignIn() {
    const idToken = await google.answer();

    return null === idToken ? { type: "cancelled", data: null } : { type: "success", data: { idToken } };
  },
};
