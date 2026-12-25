import { Platform } from "react-native";

import type { ProviderWindow } from "./sign-in.ts";

// Google's window. On an iPhone it closes an app built without its scheme, so it only opens for the client ID this build carries, given by the app; never import it in an app made for children, out of which Google Play keeps it
export const googleWindow = (builtIosClientId: () => string): ProviderWindow => ({
  opens: (provider) =>
    "ios" === Platform.OS
      ? "" !== builtIosClientId() && builtIosClientId() === provider.iosClientId
      : provider.android,
  // Its account picker opens even on a phone holding one account: a family shares it
  async ask(provider, nonce) {
    const { GoogleOneTapSignIn } = await import("react-native-nitro-google-signin");
    GoogleOneTapSignIn.configure({ webClientId: provider.clientId ?? "", iosClientId: provider.iosClientId, nonce });
    await GoogleOneTapSignIn.checkPlayServices();
    const { data } = await GoogleOneTapSignIn.presentExplicitSignIn();

    return data?.idToken ?? null;
  },
});
