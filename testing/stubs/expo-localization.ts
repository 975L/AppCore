/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The phone's languages, a French phone unless a test says otherwise
export const phone = { languages: ["fr"] };

export function getLocales() {
  return phone.languages.map((languageCode) => ({ languageCode, languageTag: languageCode }));
}
