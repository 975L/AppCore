import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

// Opens a page over the app, in the browser built in the phone's system, closed to come back where one was. Another kind of address (mail, phone), or a phone without that browser, goes to the app the phone has for it. Never throws; settles once the page is closed on iOS, as soon as it is opened on Android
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
