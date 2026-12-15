/**
 * The parent gate question: adding two 2-digit numbers. A barrier for small children, not
 * security (an older child who can add may pass, accepted).
 */
export interface MathChallenge {
  a: number;
  b: number;
}

const MIN = 12;
const MAX = 89;
/** The longest possible answer (178) has this many digits. */
export const MAX_ANSWER_DIGITS = 3;

function twoDigitNumber(random: () => number): number {
  const value = Math.min(MAX, MIN + Math.floor(random() * (MAX - MIN + 1)));
  return value % 10 === 0 ? value + 1 : value; // "20 + 30" is too easy to guess
}

export function createMathChallenge(random: () => number = Math.random): MathChallenge {
  return { a: twoDigitNumber(random), b: twoDigitNumber(random) };
}

export function checkAnswer({ a, b }: MathChallenge, answer: string): boolean {
  return /^\d+$/.test(answer) && Number(answer) === a + b;
}
