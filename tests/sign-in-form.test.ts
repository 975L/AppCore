/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import type { Offer, Outcome, Provider } from "../src/sign-in.ts";
import { opened } from "../testing/stubs/expo-web-browser.ts";
import { button, createElement, during, render, texts } from "./render.ts";

const { SignInForm } = await import("../src/sign-in-form.tsx");

const colors = { main: "green", onMain: "yellow", ink: "black", field: "white", fieldInk: "navy", error: "red" };
const words = {
  passkey: "Use the fingerprint",
  continueWith: (name: string) => `Continue with ${name}`,
  or: "or",
  email: "E-mail",
  password: "Password",
  submit: "Sign in",
  browser: "Sign in on the site",
  forgottenPassword: "Password forgotten",
  register: "Create an account",
  failed: "No answer",
  passkeyUnknown: "Key unknown",
};
const childWords = {
  under15: "Under 15",
  over15: "15 or over",
  pseudo: "Pseudo",
  forgottenPseudo: "Pseudo forgotten",
  registerChild: "Create a child's account",
};
const provider = (key: string, name: string): Provider => ({ key, name, clientId: null, iosClientId: null, android: true });
const plain: Offer = { passkeys: false, providers: [], register: "https://site.test/register", forgotten: "https://site.test/forgotten" };
const children = { forgotten: "https://site.test/child/forgotten", register: "https://site.test/child/register" };

// What was tried, in order, and how the next try ends
let tried: string[] = [];
let outcome: Outcome | Promise<Outcome> = { status: "connected" };
let connected: object | null = null;
const session = { currentSession: async () => connected };

// The app's sign-in, on a site offering this
function signInOn(offer: Offer | null, held = false) {
  const way =
    (name: string) =>
    async (...given: unknown[]) => {
      tried.push([name, ...given].join(" "));

      return outcome;
    };

  return {
    fetchOffer: async () => offer,
    hasPasskeys: async () => held,
    isNative: ({ key }: Provider) => "apple" === key,
    signInAsChild: way("child"),
    signInOnSite: way("site"),
    signInWith: ({ key }: Provider) => way("provider")(key),
    signInWithPasskey: way("passkey"),
    signInWithPassword: way("member"),
  };
}

type Props = Parameters<typeof SignInForm>[0];

// The form on a site offering this
const show = async (offer: Offer | null, props: Partial<Props> = {}, held = false) =>
  (await render(createElement(SignInForm, { signIn: signInOn(offer, held), session, colors, words, ...props }))).root;

// A field, by the label read out for it
const field = (root: ReactTestInstance, label: string) =>
  root.find((node) => "TextInput" === (node.type as unknown) && label === node.props.accessibilityLabel);

const press = (root: ReactTestInstance, label: string) => during(() => button(root, label).props.onPress());

beforeEach(() => {
  tried = [];
  outcome = { status: "connected" };
  connected = null;
  opened.length = 0;
});

test("waits for the site, and drops an answer arriving after it left", async () => {
  let answer = (_offer: Offer) => {};
  const signIn = { ...signInOn(plain), fetchOffer: () => new Promise<Offer>((resolve) => (answer = resolve)) };
  const shown = await render(createElement(SignInForm, { signIn, session, colors, words }));
  assert.equal(shown.root.findAllByType("ActivityIndicator" as never).length, 1);

  await during(() => shown.unmount());
  await during(() => answer(plain));
  assert.equal(shown.toJSON(), null);
});

test("leaves to the site's page when the site answers nothing", async () => {
  const root = await show(null, { childWords });
  assert.deepEqual(texts(root), ["Sign in on the site"]);

  await press(root, "Sign in on the site");
  assert.deepEqual(tried, ["site"]);
});

test("signs a member in with an address and a password, by the button or the keyboard", async () => {
  const root = await show(plain);
  assert.deepEqual(texts(root), ["E-mail", "Password", "Sign in", "Password forgotten", "Create an account"]);

  // Nothing leaves while a field is empty
  assert.equal(button(root, "Sign in").props.disabled, true);
  await during(() => field(root, "Password").props.onSubmitEditing());
  assert.deepEqual(tried, []);

  await during(() => field(root, "E-mail").props.onChangeText("a@site.test"));
  await during(() => field(root, "Password").props.onChangeText("secret"));
  await press(root, "Sign in");
  await during(() => field(root, "Password").props.onSubmitEditing());
  assert.deepEqual(tried, ["member a@site.test secret", "member a@site.test secret"]);

  await press(root, "Password forgotten");
  await press(root, "Create an account");
  assert.deepEqual(opened, ["https://site.test/forgotten", "https://site.test/register"]);
});

test("offers the phone's key and every provider the site has", async () => {
  const offer = {
    ...plain,
    passkeys: true,
    providers: [provider("google", "Google"), provider("apple", "Apple"), provider("other", "Other")],
  };
  const root = await show(offer, {}, true);
  assert.deepEqual(texts(root).slice(0, 5), [
    "Use the fingerprint",
    "Continue with Google",
    "Continue with Apple",
    "Continue with Other",
    "or",
  ]);

  await press(root, "Use the fingerprint");
  await press(root, "Continue with Google");
  assert.deepEqual(tried, ["passkey", "provider google"]);

  // A phone unable to hold a key is not offered one
  assert.ok(!texts(await show(offer)).includes("Use the fingerprint"));
});

test("leaves a provider without a window to the site's page once the app names it", async () => {
  const root = await show(
    { ...plain, providers: [provider("google", "Google"), provider("apple", "Apple")] },
    { words: { ...words, onSite: "Another way, on the site" } },
  );
  assert.ok(texts(root).includes("Continue with Apple"));
  assert.ok(!texts(root).includes("Continue with Google"));

  await press(root, "Another way, on the site");
  assert.deepEqual(tried, ["site"]);
});

test("puts a child and a member each behind their own button", async () => {
  const root = await show({ ...plain, children }, { childWords });
  assert.deepEqual(texts(root), ["Under 15", "15 or over"]);

  await press(root, "Under 15");
  assert.equal(root.findByProps({ testID: "sign-in-child" }).props.accessibilityState.checked, true);
  await during(() => field(root, "Pseudo").props.onChangeText("item-1"));
  await during(() => field(root, "Password").props.onChangeText("secret"));
  await press(root, "Sign in");
  assert.deepEqual(tried, ["child item-1 secret"]);
  await press(root, "Pseudo forgotten");
  assert.deepEqual(opened, [children.forgotten]);

  // What a child typed does not follow to the member's side
  await press(root, "15 or over");
  assert.equal(field(root, "E-mail").props.value, "");
  assert.equal(field(root, "Password").props.value, "");
});

test("puts the app's gate before the pages linked on the children's side", async () => {
  const Gate = ({ onPass }: { onPass: () => void }) =>
    createElement("Pressable", { onPress: onPass } as object, createElement("Text", {}, "Gate"));
  const root = await show({ ...plain, children }, { childWords, Gate });
  await press(root, "Under 15");
  await press(root, "Create a child's account");
  assert.deepEqual(opened, []);
  assert.deepEqual(texts(root), ["Under 15", "15 or over", "Gate"]);

  // The other side chosen leaves the gate
  await press(root, "15 or over");
  await press(root, "Under 15");
  await press(root, "Pseudo forgotten");
  await press(root, "Gate");
  assert.deepEqual(opened, [children.forgotten]);
  assert.ok(texts(root).includes("Pseudo"));
});

test("shows no children's side to an app or a site without any", async () => {
  assert.ok(texts(await show({ ...plain, children })).includes("E-mail"));
  assert.ok(texts(await show({ ...plain, children: null }, { childWords })).includes("E-mail"));
});

test("takes the app's own buttons for the sides", async () => {
  const Door = ({ side, label, chosen, onPress }: { side: string; label: string; chosen: string | null; onPress: () => void }) =>
    createElement("Pressable", { onPress } as object, createElement("Text", {}, `${label} ${side === chosen}`));
  const root = await show({ ...plain, children }, { childWords, Door });
  await press(root, "Under 15 false");
  assert.deepEqual(texts(root).slice(0, 2), ["Under 15 true", "15 or over false"]);
});

test("says why a try failed, until another side or another try", async () => {
  const root = await show({ ...plain, children, passkeys: true }, { childWords }, true);
  await press(root, "15 or over");
  for (const [ended, said] of [
    [{ status: "refused", message: "Account closed" }, "Account closed"],
    [{ status: "failed" }, "No answer"],
    [{ status: "unknown" }, "Key unknown"],
  ] as [Outcome, string][]) {
    outcome = ended;
    await press(root, "Use the fingerprint");
    assert.equal(texts(root).at(-1), said);
  }

  outcome = { status: "cancelled" };
  await press(root, "Use the fingerprint");
  assert.ok(!texts(root).includes("Key unknown"));

  outcome = { status: "failed" };
  await press(root, "Use the fingerprint");
  await press(root, "Under 15");
  assert.ok(!texts(root).includes("No answer"));
});

test("tries one way at a time, and frees the form after it", async () => {
  let end = (_outcome: Outcome) => {};
  outcome = new Promise<Outcome>((resolve) => (end = resolve));
  const root = await show({ ...plain, passkeys: true }, {}, true);

  // Two taps before the screen was drawn again
  const { onPress } = button(root, "Use the fingerprint").props;
  await during(() => {
    onPress();
    onPress();
  });
  assert.deepEqual(tried, ["passkey"]);
  assert.equal(button(root, "Use the fingerprint").props.disabled, true);

  await during(() => end({ status: "cancelled" }));
  assert.equal(button(root, "Use the fingerprint").props.disabled, false);
});

test("does not connect a phone already connected", async () => {
  const root = await show({ ...plain, passkeys: true }, {}, true);
  connected = {};
  await press(root, "Use the fingerprint");
  assert.deepEqual(tried, []);
});
