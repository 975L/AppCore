/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";

import { createStore } from "./store.ts";

// Norwegian phones answer Bokmål or Nynorsk, where the words of an app and the catalogues of its site are named "no"
const written: Readonly<Record<string, string>> = { nb: "no", nn: "no" };

// The first of the phone's languages the app speaks, English otherwise, or the app's first one when it has no English
export function pickLanguage<L extends string>(languages: readonly L[], codes: readonly (string | null | undefined)[]): L {
  for (const code of codes) {
    const base = (code ?? "").split(/[-_]/)[0]?.toLowerCase();
    const spoken = languages.find((language) => base === language) ?? languages.find((language) => written[base ?? ""] === language);
    if (undefined !== spoken) {
      return spoken;
    }
  }

  const first = languages.find((language) => "en" === language) ?? languages[0];
  if (undefined === first) {
    throw new Error("No language given");
  }

  return first;
}

// The language of the phone, or the one its settings give this app, among those the app speaks
export const phoneLanguage = <L extends string>(languages: readonly L[]): L =>
  pickLanguage(
    languages,
    getLocales().map((locale) => locale.languageCode),
  );

// The language chosen in the app and kept on the phone, the phone's own until one is chosen. Created once, by the app's own language module
export function createLanguageChoice<L extends string>(languages: readonly L[], storageKey = "language") {
  const current = createStore<L>(phoneLanguage(languages));
  let chosen = false;

  return {
    get: current.get,
    use: current.use,

    // Settled once the choice of an earlier visit was read, a value the app does not speak being left aside, as is one read after a new choice
    loaded: AsyncStorage.getItem(storageKey)
      .then((stored) => {
        const kept = languages.find((language) => stored === language);
        if (undefined !== kept && !chosen) {
          current.set(kept);
        }
      })
      .catch(() => {}),

    // Speaks another language, for good
    async choose(next: L): Promise<void> {
      chosen = true;
      current.set(next);
      await AsyncStorage.setItem(storageKey, next).catch(() => {});
    },
  };
}

// Gives the app its "t": a word in the language spoken, its {names} filled in, the fallback's standing in for a missing translation
export function createTranslator<L extends string, K extends string>(words: Record<L, Record<K, string>>, fallback: L, spoken: () => L) {
  return (key: K, values: Record<string, string | number> = {}, language: L = spoken()): string => {
    const translated: Partial<Record<K, string>> = words[language];

    return (translated[key] ?? words[fallback][key]).replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
  };
}
