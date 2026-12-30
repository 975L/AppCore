/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// A sum a parent solves at a glance and a young child cannot
export type Challenge = { question: string; answer: number };

// Two numbers whose sum always carries over the ten, picked by the given source of chance (0 to 1)
export function makeChallenge(random: () => number = Math.random): Challenge {
  const first = 13 + Math.floor(random() * 7);
  const second = 9 - Math.floor(random() * 3);

  return { question: `${first} + ${second}`, answer: first + second };
}

// Whether what was typed is the answer, spaces aside
export function isSolved(challenge: Challenge, typed: string): boolean {
  const digits = typed.trim();

  return /^\d+$/.test(digits) && Number(digits) === challenge.answer;
}
