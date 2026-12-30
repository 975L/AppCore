/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

type Result = { type: "success"; url: string } | { type: "cancel" };

// What the member does on the site, as the test plays it: the address the app opened and where it waits to be sent back; "missing" on a phone without a browser to open a page in
export const browser: {
  answer: (url: string, redirect: string) => Promise<Result>;
  missing: boolean;
} = {
  answer: async () => ({ type: "cancel" }),
  missing: false,
};

export function openAuthSessionAsync(url: string, redirect: string): Promise<Result> {
  return browser.answer(url, redirect);
}

// The pages the app opened in the browser, in order
export const opened: string[] = [];

export async function openBrowserAsync(url: string): Promise<{ type: "opened" }> {
  if (browser.missing) {
    throw new Error("No browser");
  }
  opened.push(url);

  return { type: "opened" };
}
