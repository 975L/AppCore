/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

// Opens a page in the phone's built-in browser, other addresses going to their app, never throws and settles on close on iOS only
export async function openPage(url: string): Promise<void> {
  try {
    if (/^https?:\/\//i.test(url)) {
      await WebBrowser.openBrowserAsync(url);

      return;
    }
  } catch {
    // No browser to open it over the app
  }
  await Linking.openURL(url).catch(() => {});
}
