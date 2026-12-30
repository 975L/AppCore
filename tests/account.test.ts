/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { type AccountOptions, createAccount } from "../src/account.ts";
import { type Account, createSession } from "../src/session.ts";
import { browser, opened } from "../testing/stubs/expo-web-browser.ts";
import { appStateListeners, Platform } from "../testing/stubs/react-native.ts";
import { connectPhone, offline, resetPhone, type Sent, serve, settle, siteUrl } from "./site.ts";

const redirect = "example://account";

// A start of the app, with what it does of its own
function start(options: Partial<AccountOptions<Account>> = {}) {
  const session = createSession({ siteUrl });

  return { session, account: createAccount({ session, redirect, name: "Example", ...options }) };
}

// The member agreeing on the site, which sends them back with its code
function agree(state?: string): URL[] {
  const asked: URL[] = [];
  browser.answer = async (url, back) => {
    const page = new URL(url);
    asked.push(page);

    return { type: "success", url: `${back}?code=one-time&state=${state ?? page.searchParams.get("state")}` };
  };

  return asked;
}

// The site trading its code for a token, then saying whose it is
const trading = (sent: Sent) => ({
  json: "/token" === sent.path ? { token: "new-token" } : { identifier: "member@example.com", extra: true },
});

beforeEach(resetPhone);

test("connects the phone through the site", async () => {
  const [asked, calls] = [agree(), serve(trading)];
  const { account, session } = start();

  assert.equal(await account.connect(), "connected");
  assert.equal(asked[0].pathname, "/app/connect");
  assert.equal(asked[0].searchParams.get("redirect"), redirect);
  assert.equal(asked[0].searchParams.get("label"), "Example (android)");
  assert.match(asked[0].searchParams.get("challenge") ?? "", /^[\w-]+$/);
  assert.equal(calls[0].body?.code, "one-time");
  assert.equal(calls[1].headers.Authorization, "Bearer new-token");
  assert.deepEqual(await session.currentSession(), { token: "new-token", identifier: "member@example.com" });
});

// The app says what it keeps of the account, and what it does around it
test("opens the account the way the app wants", async () => {
  agree();
  serve(trading);
  const accepted: object[] = [];
  const { account } = start({ read: (answer) => answer, accept: async (next) => void accepted.push(next) });

  assert.equal(await account.connect(), "connected");
  assert.deepEqual(accepted, [{ token: "new-token", identifier: "member@example.com", extra: true }]);
});

// Straight to a provider's page, which comes back to the site's own
test("goes to the provider named", async () => {
  let page = new URL(siteUrl);
  browser.answer = async (url) => {
    page = new URL(url);

    return { type: "cancel" };
  };
  assert.equal(await start().account.connect("item"), "cancelled");
  assert.equal(page.pathname, "/connect/item");
  assert.match(page.searchParams.get("redirect") ?? "", /^\/app\/connect\?redirect=/);
});

// Neither an answer to someone else's request nor one without a code is traded
test("trusts only the answer to its own request", async () => {
  const calls = serve(trading);
  agree("someone-else");
  assert.equal(await start().account.connect(), "failed");
  browser.answer = async (_url, back) => ({ type: "success", url: `${back}?error=denied` });
  assert.equal(await start().account.connect(), "cancelled");
  assert.equal(calls.length, 0);
});

test("fails when the site refuses, cannot be reached or the phone keeps nothing", async () => {
  agree();
  for (const answer of [
    () => ({ status: 422 }),
    () => ({ json: {} }),
    (sent: Sent) => ("/me" === sent.path ? { status: 401 } : trading(sent)),
    offline,
  ]) {
    serve(answer);
    const { account, session } = start();
    assert.equal(await account.connect(), "failed");
    assert.equal(await session.currentSession(), null);
  }
  serve(trading);
  assert.equal(await start({ accept: () => Promise.reject(new Error("Full")) }).account.connect(), "failed");
  browser.answer = () => Promise.reject(new Error("No browser"));
  assert.equal(await start().account.connect(), "failed");
});

// In order: the app's last calls while the token still works, the site, the phone, the app again
test("disconnects the phone, the site reached or not", async () => {
  for (const answer of [() => ({ status: 204 }), offline]) {
    connectPhone();
    const calls = serve(answer);
    const steps: string[] = [];
    const { account, session } = start({
      beforeDisconnect: async () => void steps.push(`before ${session.account()?.identifier}`),
      afterDisconnect: async () => void steps.push(`after ${session.account()}`),
    });
    await account.disconnect();
    assert.deepEqual([calls[0].method, calls[0].path, calls[0].headers.Authorization], ["DELETE", "/token", "Bearer member-token"]);
    assert.deepEqual(steps, ["before member@example.com", "after null"]);
  }
});

// What the app does before is its own: failing, it holds nobody connected
test("disconnects the phone even when the app's own step fails", async () => {
  connectPhone();
  const calls = serve(() => ({ status: 204 }));
  const { account, session } = start({ beforeDisconnect: () => Promise.reject(new Error("No push token")) });
  await account.disconnect();
  assert.equal(calls[0].path, "/token");
  assert.equal(session.account(), null);
});

test("has nothing to revoke when signed out", async () => {
  const calls = serve(() => ({}));
  const { account } = start();
  await account.disconnect();
  await account.checkAccount();
  assert.equal(calls.length, 0);
});

// Only the site saying it does not know the token forgets the account
test("forgets an account the site no longer knows", async () => {
  for (const [answer, kept] of [
    [() => ({ status: 401 }), false],
    [() => ({}), true],
    [offline, true],
  ] as const) {
    connectPhone();
    serve(answer);
    let told = 0;
    const { account, session } = start({ afterDisconnect: async () => (told += 1) });
    await account.checkAccount();
    assert.equal(null !== session.account(), kept);
    assert.equal(told, kept ? 0 : 1);
  }
});

// A slow answer about the former account says nothing of the one connected since
test("keeps an account connected while the former one was asked for", async () => {
  connectPhone();
  const { account, session } = start();
  await session.currentSession();
  const next = { token: "next-token", identifier: "item" };
  let answer = (_response: Response) => {};
  globalThis.fetch = () => new Promise((resolve) => (answer = resolve));
  const checked = account.checkAccount();
  await settle();
  await session.openSession(next);
  answer(new Response(null, { status: 401 }));
  await checked;
  assert.deepEqual(session.account(), next);
});

// Android's browser hands back as soon as it opens: the account is asked for once the app is back
test("deletes the account on the site", async () => {
  connectPhone();
  const calls = serve(() => ({ status: 401 }));
  const { account, session } = start();
  const deleted = account.deleteAccount();
  await settle();
  assert.deepEqual(opened, [`${siteUrl}/account/delete`]);
  appStateListeners.forEach((listener) => listener("background"));
  await settle();
  assert.equal(calls.length, 0);
  appStateListeners.forEach((listener) => listener("active"));
  await deleted;
  assert.equal(session.account(), null);
  assert.equal(appStateListeners.size, 0);

  Platform.OS = "ios";
  connectPhone();
  await start().account.deleteAccount();
  assert.equal(calls.length, 2);
});

// Nothing left the app, so there is no coming back to wait for
test("does not wait for a browser that never opened", async () => {
  connectPhone();
  serve(() => ({}));
  browser.missing = true;
  const { account, session } = start();
  await account.deleteAccount();
  assert.notEqual(session.account(), null);
  assert.equal(appStateListeners.size, 0);
});
