/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { registerHooks } from "node:module";

// The native modules AppCore's own code imports, each replaced by a stub of this package
const names = [
  "@react-native-async-storage/async-storage",
  "expo-age-range",
  "expo-apple-authentication",
  "expo-crypto",
  "expo-in-app-updates",
  "expo-linking",
  "expo-localization",
  "expo-screen-orientation",
  "expo-secure-store",
  "expo-updates",
  "expo-video",
  "expo-web-browser",
  "react",
  "react-native",
  "react-native-nitro-google-signin",
  "react-native-passkeys",
  "react-native-reanimated",
  "react-native-safe-area-context",
  "react-native-svg",
];

// The stubs are read as sources in this repository, compiled once installed
const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";

// A stub's file carries the name of its module, without its scope
const ownStub = (name: string) => new URL(`./stubs/${name.split("/").pop()}.${extension}`, import.meta.url).href;

// Makes Node run app logic with native modules stubbed, extensionless imports and a query string giving each test fresh state
export function installStubs(extra: Record<string, string> = {}): void {
  const stubs = new Map([...names.map((name) => [name, ownStub(name)] as const), ...Object.entries(extra)]);
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const stub = stubs.get(specifier);
      if (undefined !== stub) {
        return { url: stub, shortCircuit: true };
      }
      if (!specifier.startsWith(".") || undefined === context.parentURL) {
        return nextResolve(specifier, context);
      }
      const query = new URL(context.parentURL).search;
      const resolved = nextResolve(/^[^?]*\.[a-z]+(\?|$)/.test(specifier) ? specifier : `${specifier}.ts`, context);

      return "" === query || resolved.url.includes("?") ? resolved : { ...resolved, url: `${resolved.url}${query}` };
    },
  });
}
