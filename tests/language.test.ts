/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createLanguageChoice, createTranslator, phoneLanguage, pickLanguage } from "../src/language.ts";
import { storage, stored } from "../testing/stubs/async-storage.ts";
import { phone } from "../testing/stubs/expo-localization.ts";

const languages = ["fr", "en", "es"] as const;

beforeEach(() => {
  stored.clear();
  storage.broken = false;
  phone.languages = ["fr"];
});

test("picks the first of the phone's languages the app speaks, English then its own first one otherwise", () => {
  assert.equal(pickLanguage(languages, ["de", "es-MX", "en"]), "es");
  assert.equal(pickLanguage(languages, ["EN_us"]), "en");
  assert.equal(pickLanguage(languages, ["de", null, undefined]), "en");
  assert.equal(pickLanguage(["fr", "es"], ["de"]), "fr");
  assert.equal(pickLanguage(["en", "fr"], []), "en");
  assert.throws(() => pickLanguage([], ["fr"]), /No language given/);

  // Filipino is not Finnish
  assert.equal(pickLanguage(["en", "fi"], ["fil-PH"]), "en");

  // A Norwegian phone says which of the two written forms it reads, never "no" alone
  assert.equal(pickLanguage(["fr", "no"], ["nb-NO", "fr"]), "no");
  assert.equal(pickLanguage(["fr", "no"], ["nn"]), "no");
  assert.equal(pickLanguage(["no", "nb"], ["nb"]), "nb");
  assert.equal(pickLanguage(["fr", "en"], ["nb", "en"]), "en");

  phone.languages = ["de", "en"];
  assert.equal(phoneLanguage(languages), "en");
});

test("speaks the phone's language until one is chosen, then keeps the choice", async () => {
  phone.languages = ["en"];
  const choice = createLanguageChoice(languages);
  await choice.loaded;
  assert.equal(choice.get(), "en");

  await choice.choose("es");
  assert.equal(choice.get(), "es");

  const next = createLanguageChoice(languages);
  await next.loaded;
  assert.equal(next.get(), "es");
});

test("keeps a choice made before the earlier one was read", async () => {
  stored.set("language", "es");
  const choice = createLanguageChoice(languages);
  const chosen = choice.choose("en");
  await choice.loaded;
  await chosen;
  assert.equal(choice.get(), "en");
  assert.equal(stored.get("language"), "en");
});

test("leaves aside a stored language the app does not speak", async () => {
  stored.set("language", "de");
  const choice = createLanguageChoice(languages);
  await choice.loaded;
  assert.equal(choice.get(), "fr");
});

test("speaks the language chosen on a phone that keeps nothing", async () => {
  storage.broken = true;
  const choice = createLanguageChoice(languages);
  await choice.loaded;
  assert.equal(choice.get(), "fr");
  await choice.choose("en");
  assert.equal(choice.get(), "en");
});

test("keeps each choice under the key it is given", async () => {
  await createLanguageChoice(languages, "tales").choose("en");
  assert.equal(stored.get("tales"), "en");
  assert.equal(stored.has("language"), false);
});

test("fills the names in, and falls back on the first language for a missing word", () => {
  let spoken: "fr" | "en" = "en";
  const words = {
    fr: { hello: "Bonjour {name}, {count} fois", bye: "Au revoir" },
    en: { hello: "Hello {name}, {count} times" } as Record<"hello" | "bye", string>,
  };
  const t = createTranslator(words, "fr", () => spoken);

  assert.equal(t("hello", { name: "Ada", count: 0 }), "Hello Ada, 0 times");
  assert.equal(t("hello", { count: 2 }), "Hello {name}, 2 times");
  assert.equal(t("bye"), "Au revoir");
  assert.equal(t("hello", { name: "Ada", count: 1 }, "fr"), "Bonjour Ada, 1 fois");

  spoken = "fr";
  assert.equal(t("hello", { name: "Ada", count: 1 }), "Bonjour Ada, 1 fois");
});
