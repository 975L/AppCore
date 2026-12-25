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
