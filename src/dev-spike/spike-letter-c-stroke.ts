/**
 * SPIKE ONLY. Letter "c" (lower) copied by hand from data package v1.3.0 letters.json.
 * Coordinates live in a 100x100 box (origin top-left, y down) — see tracing.json.
 */
export const SPIKE_BOX = 100;

export const SPIKE_GUIDES = {"top":26.2,"mid":50.8,"base":83.6};

export const SPIKE_STROKE_C = {
  d: "M62.95 56.66 C58.96 51.38 52.42 49.43 46.59 51.79 C40.76 54.15 36.88 60.31 36.88 67.2 C36.88 74.09 40.76 80.25 46.59 82.61 C52.42 84.97 58.96 83.02 62.95 77.74",
  start: [63,56.7] as const,
  startRadius: 10,
};
