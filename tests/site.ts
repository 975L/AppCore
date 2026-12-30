/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { resetPhone as resetStorage, siteAt } from "../testing/site.ts";
import { apple } from "../testing/stubs/expo-apple-authentication.ts";
import { browser, opened } from "../testing/stubs/expo-web-browser.ts";
import { google } from "../testing/stubs/react-native-nitro-google-signin.ts";
import { lock } from "../testing/stubs/react-native-passkeys.ts";
import { appStateListeners, Platform } from "../testing/stubs/react-native.ts";

export { connectPhone, offline, type Sent, settle } from "../testing/site.ts";

export const siteUrl = "https://example.com";

// The API of the site, played by a test
export const serve = siteAt(`${siteUrl}/app/api`);

// The phone as it is installed, its windows answering as a person who accepts, its browser as one who gives up
export function resetPhone(): void {
  resetStorage();
  opened.length = 0;
  appStateListeners.clear();
  Platform.OS = "android";
  browser.answer = async () => ({ type: "cancel" });
  browser.missing = false;
  apple.answer = async () => "apple-token";
  google.answer = async () => "google-token";
  google.opened = null;
  lock.supported = true;
  lock.answer = async () => ({ id: "key-1" });
}
