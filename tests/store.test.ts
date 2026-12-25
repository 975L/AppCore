import assert from "node:assert/strict";
import { test } from "node:test";

import { createStore } from "../src/store.ts";

// A store hands the value it was last given, to the code and to the screens alike
test("holds the value last set", () => {
  const store = createStore<string | null>(null);
  assert.equal(store.get(), null);
  assert.equal(store.use(), null);

  store.set("held");
  assert.equal(store.get(), "held");
  assert.equal(store.use(), "held");
});
