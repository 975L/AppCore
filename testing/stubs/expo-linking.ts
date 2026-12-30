/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// Reads the query of an address the site sends the app back to
export function parse(url: string): {
  queryParams: Record<string, string> | null;
} {
  return { queryParams: Object.fromEntries(new URL(url).searchParams) };
}
