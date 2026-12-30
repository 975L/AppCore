/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { Platform } from "react-native";

import type { ProviderWindow } from "./sign-in.ts";

// Google's window, opened only with this build's client ID since iOS crashes without its scheme, never imported in an app for children
export const googleWindow = (builtIosClientId: () => string): ProviderWindow => ({
  opens: (provider) =>
    "ios" === Platform.OS ? "" !== builtIosClientId() && builtIosClientId() === provider.iosClientId : provider.android,
  // Its account picker opens even on a phone holding one account: a family shares it
  async ask(provider, nonce) {
    const { GoogleOneTapSignIn } = await import("react-native-nitro-google-signin");
    GoogleOneTapSignIn.configure({ webClientId: provider.clientId ?? "", iosClientId: provider.iosClientId, nonce });
    await GoogleOneTapSignIn.checkPlayServices();
    const { data } = await GoogleOneTapSignIn.presentExplicitSignIn();

    return data?.idToken ?? null;
  },
});
