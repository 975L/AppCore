import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import packageJson from "../package.json" with { type: "json" };

// Every module the package leans on has its stub, or an app's tests would load the native one
test("ships a stub for each peer dependency", () => {
  const stubs = readdirSync(new URL("../testing/stubs", import.meta.url)).map((file) => file.replace(".ts", ""));
  const peers = Object.keys(packageJson.peerDependencies).map((name) => name.split("/").pop());

  assert.deepEqual(stubs.sort(), peers.sort());
});

// A module imported without being declared would be missing in an app that does not have it by chance
test("declares every module it imports", () => {
  const folder = new URL("../src/", import.meta.url);
  const sources = readdirSync(folder).map((file) => readFileSync(new URL(file, folder), "utf8"));
  const imported = sources.flatMap((source) => [...source.matchAll(/(?:from |import\()"([^."][^"]*)"/g)].map((match) => match[1]));

  assert.deepEqual([...new Set(imported)].filter((name) => !(name in packageJson.peerDependencies)), []);
});
