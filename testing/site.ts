/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { storage, stored } from "./stubs/async-storage.ts";
import { secured } from "./stubs/expo-secure-store.ts";

// A call the app made to the site, as it left the phone
export type Sent = {
  path: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | undefined;
  bytes: Uint8Array | undefined;
  signal: AbortSignal | undefined;
};

// What the site answers: JSON, or a text as it is
export type Reply = { status?: number; json?: unknown; text?: string };

// The call as a test reads it, its path told after the given address
const sentTo = (address: string, input: unknown, init: RequestInit = {}): Sent => ({
  path: String(input).replace(address, ""),
  method: init.method ?? "GET",
  headers: (init.headers ?? {}) as Record<string, string>,
  body: "string" === typeof init.body ? (JSON.parse(init.body) as Record<string, unknown>) : undefined,
  bytes: init.body instanceof Uint8Array ? init.body : undefined,
  signal: init.signal ?? undefined,
});

// The site the app talks to, played by a test: every call is kept and answered by the test's handler, throwing in it being the network down
export const siteAt =
  (address: string) =>
  (answer: (sent: Sent) => Reply | Promise<Reply>): Sent[] => {
    const calls: Sent[] = [];
    globalThis.fetch = async (input, init) => {
      const sent = sentTo(address, input, init);
      calls.push(sent);
      const { status = 200, json = {}, text } = await answer(sent);

      return new Response(204 === status ? null : (text ?? JSON.stringify(json)), { status });
    };

    return calls;
  };

// The network down
export const offline = (): never => {
  throw new Error("No network");
};

// The phone as it is installed: nothing stored, no network until a test serves the site
export function resetPhone(): void {
  stored.clear();
  storage.broken = false;
  secured.clear();
  siteAt("")(offline);
}

// A phone connected to an account, its token in the keystore
export function connectPhone(token = "member-token", identifier = "member@example.com"): void {
  secured.set("session", JSON.stringify({ token, identifier }));
}

let count = 0;

// The app loaded afresh from its folder of sources, every module a test asks for sharing that one start: the state they keep in memory starts from the phone's storage
export function freshApp(sources: URL): <T>(module: string) => Promise<T> {
  count += 1;
  const start = count;

  return (module) => import(new URL(`${module}.ts?test=${start}`, sources).href);
}

// Lets the promises the app left running settle
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

// Waits for what the app does in the background
export async function waitFor(done: () => boolean, timeout = 3000): Promise<void> {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() > end) {
      throw new Error("Waited in vain");
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
