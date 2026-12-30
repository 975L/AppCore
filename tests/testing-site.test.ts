/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { connectPhone, freshApp, offline, resetPhone, settle, siteAt, waitFor } from "../testing/site.ts";
import { storage, stored } from "../testing/stubs/async-storage.ts";
import { secured } from "../testing/stubs/expo-secure-store.ts";

const serve = siteAt("https://example.com");

beforeEach(resetPhone);

test("keeps the calls and answers them", async () => {
  const calls = serve(({ path }) =>
    "/empty" === path ? { status: 204 } : "/page" === path ? { text: "<p>" } : { status: 201, json: { id: 1 } },
  );

  const created = await fetch("https://example.com/items", {
    method: "POST",
    headers: { "X-Item": "1" },
    body: JSON.stringify({ name: "item-1" }),
  });
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { id: 1 });
  assert.equal((await fetch("https://example.com/empty")).status, 204);
  assert.equal(await (await fetch("https://example.com/page")).text(), "<p>");
  await fetch("https://example.com/file", { method: "PUT", body: new Uint8Array([1, 2]) });

  assert.deepEqual(
    calls.map(({ method, path }) => `${method} ${path}`),
    ["POST /items", "GET /empty", "GET /page", "PUT /file"],
  );
  assert.deepEqual([calls[0].body, calls[0].headers], [{ name: "item-1" }, { "X-Item": "1" }]);
  assert.deepEqual([calls[3].body, calls[3].bytes], [undefined, new Uint8Array([1, 2])]);
});

test("starts from a phone just installed, without network", async () => {
  stored.set("item", "1");
  storage.broken = true;
  connectPhone();
  assert.deepEqual(JSON.parse(secured.get("session") ?? ""), { token: "member-token", identifier: "member@example.com" });

  resetPhone();
  assert.deepEqual([stored.size, secured.size, storage.broken], [0, 0, false]);
  await assert.rejects(fetch("https://example.com/items"), /No network/);
  assert.throws(offline, /No network/);
});

// Two starts share nothing, two modules of one start do
test("loads the app afresh", async () => {
  const sources = new URL("../src/", import.meta.url);
  const [one, other] = [freshApp(sources), freshApp(sources)];
  assert.equal(await one("gate"), await one("gate"));
  assert.notEqual(await one("gate"), await other("gate"));
});

test("waits for what runs in the background", async () => {
  let done = false;
  void Promise.resolve().then(() => (done = true));
  await settle();
  assert.equal(done, true);

  setTimeout(() => (done = false), 5);
  await waitFor(() => !done);
  await assert.rejects(
    waitFor(() => done, 10),
    /Waited in vain/,
  );
});
