/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createAccount } from "../src/account.ts";
import { appleWindow } from "../src/apple-window.ts";
import { googleWindow } from "../src/google-window.ts";
import { createSession } from "../src/session.ts";
import { createSignIn, type Provider } from "../src/sign-in.ts";
import { stored } from "../testing/stubs/async-storage.ts";
import { apple } from "../testing/stubs/expo-apple-authentication.ts";
import { browser } from "../testing/stubs/expo-web-browser.ts";
import { google } from "../testing/stubs/react-native-nitro-google-signin.ts";
import { lock } from "../testing/stubs/react-native-passkeys.ts";
import { Platform } from "../testing/stubs/react-native.ts";
import { connectPhone, offline, resetPhone, type Sent, serve, siteUrl } from "./site.ts";

const googleProvider: Provider = { key: "google", name: "Google", clientId: "web-id", iosClientId: "ios-id", android: true };
const appleProvider: Provider = { key: "apple", name: "Apple", clientId: "services-id", iosClientId: "com.example.app", android: false };

// The iOS client ID this build carries
let builtId = "";

// The site's answer to a sign-in going through, changed by what a test is about
const opened = (changes: object = {}) => ({
  json: { token: "new-token", identifier: "member@example.com", notice: null, passkey: null, ...changes },
});

// A site answering one sign-in, the nonce and the options asked before it, and nothing of note to the rest
const site = (path: string, reply: { status?: number; json?: unknown }) => (sent: Sent) => {
  if (`/login/${path}` === sent.path) {
    return reply;
  }
  if ("/login/nonce" === sent.path) {
    return { json: { nonce: "site-nonce" } };
  }

  return { json: sent.path.endsWith("/options") ? { challenge: "abc" } : {} };
};

// A start of the app
function start() {
  const session = createSession({ siteUrl });
  const account = createAccount({ session, redirect: "example://account", name: "Example" });
  const signIn = createSignIn(account, { apple: appleWindow, google: googleWindow(() => builtId) });

  return { signIn, who: async () => (await session.currentSession())?.identifier };
}

const closed = () => Promise.reject(Object.assign(new Error("The user canceled"), { code: "ERR_REQUEST_CANCELED" }));

beforeEach(() => {
  resetPhone();
  builtId = "";
});

// The site says what it offers, the browser being the only way in when it says nothing
test("reads what the site offers", async () => {
  const offer = { passkeys: true, providers: [googleProvider], register: "r", forgotten: "f" };
  serve(() => ({ json: offer }));
  const { signIn } = start();
  assert.deepEqual(await signIn.fetchOffer(), offer);

  for (const reply of [{ status: 404 }, { json: {} }, { json: null }, { json: { ...offer, register: undefined } }]) {
    serve(() => reply);
    assert.equal(await signIn.fetchOffer(), null);
  }
  serve(offline);
  assert.equal(await signIn.fetchOffer(), null);
});

// An address and its password open the account on this phone, which the site names by its label
test("signs a member in", async () => {
  const calls = serve(site("password", opened()));
  const { signIn, who } = start();

  assert.deepEqual(await signIn.signInWithPassword(" member@example.com ", "right "), { status: "connected" });
  assert.equal(await who(), "member@example.com");
  assert.equal(calls[0].body?.email, "member@example.com");
  assert.equal(calls[0].body?.password, "right ");
  assert.match(String(calls[0].body?.label), /\(android\)$/);
  assert.equal(signIn.currentWelcome(), null);
});

// The site's own words for a refusal, and nothing of an error nobody can read
test("says why it was refused", async () => {
  serve(site("password", { status: 422, json: { error: "refused", message: "Wrong password." } }));
  const { signIn, who } = start();
  assert.deepEqual(await signIn.signInWithPassword("a", "b"), { status: "refused", message: "Wrong password." });

  for (const reply of [{ status: 500 }, { status: 422, json: {} }]) {
    serve(site("password", reply));
    assert.deepEqual(await signIn.signInWithPassword("a", "b"), { status: "failed" });
  }
  serve(offline);
  assert.deepEqual(await signIn.signInWithPassword("a", "b"), { status: "failed" });
  assert.equal(await who(), undefined);
});

// What only a page can ask opens the site
test("goes to the browser when the site says so", async () => {
  serve(site("password", { status: 409, json: { error: "browser" } }));
  const { signIn } = start();
  let address = "";
  browser.answer = async (url) => {
    address = url;

    return { type: "cancel" };
  };

  assert.deepEqual(await signIn.signInWithPassword("a", "b"), { status: "cancelled" });
  assert.equal(new URL(address).pathname, "/app/connect");
});

// Google's window is opened with the site's nonce, its token sent on
test("signs in with Google in the app", async () => {
  const calls = serve(site("provider/google", opened()));
  const { signIn, who } = start();

  assert.deepEqual(await signIn.signInWith(googleProvider), { status: "connected" });
  assert.deepEqual(google.opened, { webClientId: "web-id", iosClientId: "ios-id", nonce: "site-nonce" });
  assert.equal(calls.find((sent) => sent.path.endsWith("/google"))?.body?.token, "google-token");
  assert.equal(await who(), "member@example.com");

  google.answer = async () => null;
  assert.deepEqual(await signIn.signInWith(googleProvider), { status: "cancelled" });
});

// Apple's window on an iPhone, a window closed being nobody's failure
test("signs in with Apple on an iPhone", async () => {
  Platform.OS = "ios";
  let nonce: string | undefined;
  apple.answer = async (given) => {
    nonce = given;

    return "apple-token";
  };
  serve(site("provider/apple", opened()));
  const { signIn } = start();

  assert.deepEqual(await signIn.signInWith(appleProvider), { status: "connected" });
  assert.equal(nonce, "site-nonce");
});

test("does not call a closed window a failure", async () => {
  Platform.OS = "ios";
  apple.answer = closed;
  serve(site("provider/apple", opened()));
  const { signIn } = start();

  assert.deepEqual(await signIn.signInWith(appleProvider), { status: "cancelled" });
  apple.answer = () => Promise.reject(new Error("Unknown"));
  assert.deepEqual(await signIn.signInWith(appleProvider), { status: "failed" });
});

// Apple on Android goes through the site's page for it, which then connects the app
test("opens the provider's page where it has no window", async () => {
  serve(site("provider/apple", opened()));
  const { signIn } = start();
  let address = new URL("https://example.com");
  browser.answer = async (url) => {
    address = new URL(url);

    return { type: "cancel" };
  };

  await signIn.signInWith(appleProvider);
  assert.equal(address.pathname, "/connect/apple");
  assert.match(address.searchParams.get("redirect") ?? "", /^\/app\/connect\?redirect=/);
});

// Google's window closes an iPhone app built without its scheme: it only opens for the client ID this build carries
test("opens a native window only where it is built in", async () => {
  const { signIn } = start();
  assert.equal(signIn.isNative(googleProvider), true);
  assert.equal(signIn.isNative({ ...googleProvider, android: false }), false);
  assert.equal(signIn.isNative(appleProvider), false);

  Platform.OS = "ios";
  assert.equal(signIn.isNative(appleProvider), true);
  assert.equal(signIn.isNative({ ...appleProvider, iosClientId: null }), false);
  assert.equal(signIn.isNative(googleProvider), false);
  builtId = "ios-id";
  assert.equal(signIn.isNative(googleProvider), true);
  assert.equal(signIn.isNative({ ...googleProvider, iosClientId: "another-id" }), false);
  assert.equal(signIn.isNative({ ...googleProvider, key: "item" }), false);
});

// The key this phone holds opens its account, none found or a lock turned away opening nothing
test("signs in with the phone's key", async () => {
  const calls = serve(site("passkey", opened()));
  const { signIn } = start();

  assert.deepEqual(await signIn.signInWithPasskey(), { status: "connected" });
  assert.deepEqual(calls.find((sent) => sent.path.endsWith("/passkey"))?.body?.credential, { id: "key-1" });

  lock.answer = async () => null;
  assert.deepEqual(await signIn.signInWithPasskey(), { status: "unknown" });
  lock.answer = () => Promise.reject(new Error("UnknownError"));
  assert.deepEqual(await signIn.signInWithPasskey(), { status: "failed" });
});

// Nothing on this phone to sign in with: told so, and offered again at the next sign-in even after a "later"
test("offers the fingerprint again to a phone holding no key", async () => {
  serve(site("password", opened({ passkey: "grant-1" })));
  const { signIn } = start();
  for (const word of ["UserCancelled", "NoCredentials"]) {
    stored.set("passkey-asked", "1");
    lock.answer = () => Promise.reject(new Error(word));
    assert.deepEqual(await signIn.signInWithPasskey(), { status: "unknown" });
    assert.equal(stored.has("passkey-asked"), false);
  }

  await signIn.signInWithPassword("a", "b");
  assert.equal(signIn.currentWelcome()?.grant, "grant-1");
});

// Asked once on a phone able to, right after a sign-in, and added with the right that sign-in gave
test("offers the phone's key once", async () => {
  const calls = serve((sent) => ("/passkey" === sent.path ? { status: 204 } : site("password", opened({ passkey: "grant-1" }))(sent)));
  const { signIn } = start();
  await signIn.signInWithPassword("a", "b");
  assert.deepEqual(signIn.currentWelcome(), { notice: null, grant: "grant-1" });

  Platform.OS = "ios";
  assert.deepEqual(await signIn.addPasskey("grant-1"), { status: "connected" });
  const added = calls.find((sent) => "/passkey" === sent.path);
  assert.deepEqual(added?.body, { grant: "grant-1", credential: { id: "key-1" }, device: "iPhone" });
  assert.equal(added?.headers.Authorization, "Bearer new-token");
  await signIn.closeWelcome();
  assert.equal(signIn.currentWelcome(), null);

  await signIn.signInWithPassword("a", "b");
  assert.equal(signIn.currentWelcome(), null);
});

// Turned down, it is not asked again; a phone without a lock never is
test("does not insist", async () => {
  serve(site("password", opened({ passkey: "grant-1" })));
  const { signIn } = start();
  lock.supported = false;
  await signIn.signInWithPassword("a", "b");
  assert.equal(signIn.currentWelcome(), null);

  lock.supported = true;
  await signIn.signInWithPassword("a", "b");
  await signIn.closeWelcome();
  assert.equal(stored.get("passkey-asked"), "1");
  await signIn.signInWithPassword("a", "b");
  assert.equal(signIn.currentWelcome(), null);
});

// What the site had to say is shown, and reading it does not count as turning the fingerprint down
test("shows what the site had to say", async () => {
  serve(site("password", opened({ notice: "Your password was replaced." })));
  const { signIn } = start();
  await signIn.signInWithPassword("a", "b");

  assert.deepEqual(signIn.currentWelcome(), { notice: "Your password was replaced.", grant: null });
  await signIn.closeWelcome();
  assert.equal(stored.has("passkey-asked"), false);
});

// A right too old adds nothing, and the phone is told
test("says when the phone could not be added", async () => {
  connectPhone();
  serve(() => ({ status: 422, json: { error: "refused" } }));
  const { signIn } = start();

  assert.deepEqual(await signIn.addPasskey("grant-1"), { status: "failed" });
});

// Where children sign in, with a pseudo of their own
test("signs a child in", async () => {
  const calls = serve(site("child", opened({ identifier: "item" })));
  const { signIn, who } = start();
  assert.deepEqual(await signIn.signInAsChild(" item ", "right"), { status: "connected" });
  assert.equal(calls[0].body?.pseudo, "item");
  assert.equal(await who(), "item");
});

// The app left for a moment by a window it opened itself
test("knows a sign-in is under way", async () => {
  const { signIn } = start();
  let during = false;
  browser.answer = async () => {
    during = signIn.isSigningIn();

    return { type: "cancel" };
  };
  assert.deepEqual(await signIn.signInOnSite(), { status: "cancelled" });
  assert.equal(during, true);
  assert.equal(signIn.isSigningIn(), false);
});

// A site down between the window and its nonce or options opens nothing
test("fails when the site prepares nothing", async () => {
  serve(() => ({ status: 503 }));
  const { signIn } = start();
  assert.deepEqual(await signIn.signInWith(googleProvider), { status: "failed" });
  assert.deepEqual(await signIn.signInWithPasskey(), { status: "failed" });

  // An answer without its nonce, or without the token of the account, is no better
  serve(site("password", opened({ token: undefined })));
  assert.deepEqual(await signIn.signInWithPassword("a", "b"), { status: "failed" });
  serve(() => ({ json: {} }));
  assert.deepEqual(await signIn.signInWith(googleProvider), { status: "failed" });
  assert.equal(google.opened, null);
});

// A window closed on the way adds nothing, the question being over all the same
test("adds nothing when the lock is turned away", async () => {
  serve(() => ({ json: {} }));
  lock.answer = async () => null;
  assert.deepEqual(await start().signIn.addPasskey("grant-1"), { status: "cancelled" });
  assert.equal(stored.get("passkey-asked"), "1");
});

// An app building no window in sends every provider to the browser
test("opens no window the app did not build in", () => {
  const account = createAccount({ session: createSession({ siteUrl }), redirect: "example://account", name: "Example" });
  assert.equal(createSignIn(account).isNative(googleProvider), false);
});
