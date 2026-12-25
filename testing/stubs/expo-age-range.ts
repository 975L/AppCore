type Response = { lowerBound: number | null; upperBound: number | null };

// What Google Play answers, as the test plays it, and how many times it was asked
export const play: { answer: () => Promise<Response>; asked: number } = {
  answer: async () => ({ lowerBound: null, upperBound: null }),
  asked: 0,
};

export function requestAgeRangeAsync(_options: {
  threshold1: number;
}): Promise<Response> {
  play.asked++;

  return play.answer();
}
