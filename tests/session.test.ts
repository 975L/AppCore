/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { type Account, createSession } from "../src/session.ts";
import { secured } from "../testing/stubs/expo-secure-store.ts";
import { connectPhone, resetPhone, serve, siteUrl } from "./site.ts";

const member: Account = { token: "member-token", identifier: "member@example.com" };

beforeEach(resetPhone);

// Connected for good: the next start of the app reads it back
test("keeps the account in the keystore", async () => {
  const session = createSession({ siteUrl });
  assert.equal(await session.currentSession(), null);
  await session.openSession(member);
  assert.deepEqual(session.account(), member);
  assert.deepEqual(session.useSession(), member);

  const next = createSession({ siteUrl });
  assert.deepEqual(await next.currentSession(), member);
  await next.closeSession();
  assert.equal(next.account(), null);
  assert.equal(secured.size, 0);
});

test("starts signed out from a keystore it cannot read", async () => {
  secured.set("session", "{");
  assert.equal(await createSession({ siteUrl }).currentSession(), null);
});

// A visitor's call carries neither account nor language when the app names none
test("calls the site as a visitor, then as the account", async () => {
  const calls = serve(() => ({}));
  const session = createSession({ siteUrl });
  await session.call("/item", "GET");
  assert.equal(calls[0].path, "/item");
  assert.deepEqual(calls[0].headers, { Accept: "application/json" });
  assert.ok(calls[0].signal);

  await session.openSession(member);
  await session.call("/item", "POST", { a: 1 });
  assert.equal(calls[1].headers.Authorization, "Bearer member-token");
  assert.equal(calls[1].headers["Content-Type"], "application/json");
  assert.deepEqual(calls[1].body, { a: 1 });

  await session.call("/item", "GET", undefined, { token: "traded" });
  assert.equal(calls[2].headers.Authorization, "Bearer traded");
});

test("sends raw bytes as they are", async () => {
  const calls = serve(() => ({}));
  const bytes = new Uint8Array([1, 2]);
  await createSession({ siteUrl }).call("/file", "PUT", bytes);
  assert.equal(calls[0].headers["Content-Type"], "application/octet-stream");
  assert.equal(calls[0].bytes, bytes);
});

// The language may have to be read from the phone first
test("speaks the language of the app", async () => {
  const calls = serve(() => ({}));
  await createSession({ siteUrl, language: () => "fr" }).call("/item", "GET");
  await createSession({ siteUrl, language: async () => "es" }).call("/item", "GET");
  assert.deepEqual(
    calls.map((sent) => sent.headers["Accept-Language"]),
    ["fr", "es"],
  );
});

// A site taking the call without ever answering
test("gives up on a silent site", async () => {
  globalThis.fetch = (_input, init) =>
    new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("Aborted"))));
  // Holds the process while the timeout of the signal runs, which alone does not
  const awake = setInterval(() => {}, 5);
  await assert.rejects(createSession({ siteUrl }).call("/item", "GET", undefined, { timeout: 10 }));
  clearInterval(awake);
});

// The scope goes with the account's calls, never with a visitor's nor with what is the account's own
test("names the scope chosen", async () => {
  const calls = serve(() => ({}));
  const session = createSession({ siteUrl, scope: { key: "group", header: "X-Group" } });
  await session.chooseScope("group-1");
  await session.call("/item", "GET");
  assert.equal(calls[0].headers["X-Group"], undefined);

  await session.openSession(member);
  assert.equal(await session.currentScope(), null);
  await session.chooseScope("group-2");
  assert.equal(session.scope(), "group-2");
  assert.equal(session.useScope(), "group-2");
  await session.call("/item", "GET");
  await session.call("/item", "GET", undefined, { asAccount: true });
  await session.call("/item", "GET", undefined, { scope: "group-3" });
  assert.deepEqual(
    calls.slice(1).map((sent) => sent.headers["X-Group"]),
    ["group-2", undefined, "group-3"],
  );

  const next = createSession({ siteUrl, scope: { key: "group", header: "X-Group" } });
  assert.equal(await next.currentScope(), "group-2");
});

// A new account never reads what the former one chose, and the app forgets what it kept of it
test("forgets the scope with the account", async () => {
  let cleared = 0;
  const startsWith = ({ identifier }: Account) => ("item" === identifier ? "own" : null);
  const session = createSession({ siteUrl, scope: { key: "group", header: "X-Group", startsWith, onClear: () => (cleared += 1) } });
  await session.openSession({ token: "t", identifier: "item" });
  assert.equal(session.scope(), "own");
  assert.equal(cleared, 0);

  await session.openSession(member);
  assert.equal(session.scope(), null);
  assert.equal(cleared, 1);
  await session.chooseScope("group-1");
  await session.closeSession();
  assert.equal(cleared, 2);
  assert.equal(secured.size, 0);
});

test("has no scope to choose without one declared", async () => {
  connectPhone();
  const session = createSession({ siteUrl });
  await session.chooseScope("group-1");
  assert.equal(await session.currentScope(), null);
});
