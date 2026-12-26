import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { openPage } from "../src/page.ts";
import { browser, opened } from "../testing/stubs/expo-web-browser.ts";
import { Linking, openedUrls } from "../testing/stubs/react-native.ts";

beforeEach(() => {
  browser.missing = false;
  opened.length = 0;
  openedUrls.length = 0;
});

test("opens a web page over the app", async () => {
  await openPage("https://site.test/register");
  await openPage("HTTP://site.test/shop");
  assert.deepEqual(opened, ["https://site.test/register", "HTTP://site.test/shop"]);
  assert.deepEqual(openedUrls, []);
});

test("leaves another kind of address to the phone", async () => {
  await openPage("mailto:contact@site.test");
  assert.deepEqual(opened, []);
  assert.deepEqual(openedUrls, ["mailto:contact@site.test"]);
});

test("opens the page outside the app on a phone without that browser", async () => {
  browser.missing = true;
  await openPage("https://site.test/register");
  assert.deepEqual(openedUrls, ["https://site.test/register"]);
});

test("never throws, even when nothing opens the address", async (context) => {
  browser.missing = true;
  context.mock.method(Linking, "openURL", async () => {
    throw new Error("No application");
  });
  await assert.doesNotReject(openPage("https://site.test/register"));
});
