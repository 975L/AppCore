import { Platform } from "react-native";

import type { ProviderWindow } from "./sign-in.ts";

// Apple's window, which only an iPhone has
export const appleWindow: ProviderWindow = {
  opens: (provider) => "ios" === Platform.OS && null !== provider.iosClientId,
  async ask(_provider, nonce) {
    const { AppleAuthenticationScope, signInAsync } = await import("expo-apple-authentication");
    const { identityToken } = await signInAsync({ requestedScopes: [AppleAuthenticationScope.EMAIL], nonce });

    return identityToken;
  },
};
