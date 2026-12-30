/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

  assert.deepEqual(
    [...new Set(imported)].filter((name) => !(name in packageJson.peerDependencies)),
    [],
  );
});

// What an app imports is what the build writes: the paths of the package lead to a source
test("exports paths that exist", () => {
  const root = new URL("../", import.meta.url);
  const names = readdirSync(new URL("src/", root)).map((file) => file.replace(/\.tsx?$/, ""));
  assert.equal(new Set(names).size, names.length);

  for (const target of Object.values(packageJson.exports).filter((path) => path.startsWith("./dist/"))) {
    const source = target.replace("./dist/", "").replace(/\*?\.js$/, target.includes("*") ? "" : ".ts");
    assert.ok(existsSync(new URL(source, root)), target);
  }
});
