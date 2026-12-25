import { storage, stored } from "../testing/stubs/async-storage.ts";
import { apple } from "../testing/stubs/expo-apple-authentication.ts";
import { secured } from "../testing/stubs/expo-secure-store.ts";
import { browser, opened } from "../testing/stubs/expo-web-browser.ts";
import { google } from "../testing/stubs/react-native-nitro-google-signin.ts";
import { lock } from "../testing/stubs/react-native-passkeys.ts";
import { appStateListeners, Platform } from "../testing/stubs/react-native.ts";

export const siteUrl = "https://example.com";

// A call the app made to the site, as it left the phone
export type Sent = {
  path: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | undefined;
  raw: unknown;
  signal: AbortSignal | undefined;
};

type Reply = { status?: number; json?: unknown };

// The site the app talks to, played by a test: every call is kept and answered by the test's handler, throwing in it being the network down
export function serve(answer: (sent: Sent) => Reply): Sent[] {
  const calls: Sent[] = [];
  globalThis.fetch = async (input, init) => {
    const sent: Sent = {
      path: String(input).replace(`${siteUrl}/app/api`, ""),
      method: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: "string" === typeof init?.body ? JSON.parse(init.body) : undefined,
      raw: init?.body,
      signal: init?.signal ?? undefined,
    };
    calls.push(sent);
    const { status = 200, json = {} } = answer(sent);

    return new Response(204 === status ? null : JSON.stringify(json), { status });
  };

  return calls;
}

// The network down
export const offline = () => {
  throw new Error("No network");
};

// The phone as it is installed: nothing stored, no network until a test serves the site
export function resetPhone(): void {
  stored.clear();
  storage.broken = false;
  secured.clear();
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
  serve(offline);
}

// A phone connected to a member's account, its token in the keystore
export const connectPhone = (): void => {
  secured.set("session", JSON.stringify({ token: "member-token", identifier: "member@example.com" }));
};

// Lets the promises the app left running settle
export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
