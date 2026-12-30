/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

type Response = { lowerBound: number | null; upperBound: number | null };

// What Google Play answers, as the test plays it, and how many times it was asked
export const play: { answer: () => Promise<Response>; asked: number } = {
  answer: async () => ({ lowerBound: null, upperBound: null }),
  asked: 0,
};

export function requestAgeRangeAsync(_options: { threshold1: number }): Promise<Response> {
  play.asked++;

  return play.answer();
}
