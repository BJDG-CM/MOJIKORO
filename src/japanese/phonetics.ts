export interface PhoneticProfile {
  weight: number;
  bounce: number;
  impulse: number;
  sustain: number;
}

export function analyzePhonetics(reading: string): PhoneticProfile {
  const voiced = (reading.match(/[がぎぐげござじずぜぞだぢづでどばびぶべぼガギグゲゴザジズゼゾダヂヅデドバビブベボ]/g) ?? []).length;
  const plosive = (reading.match(/[ぱぴぷぺぽパピプペポ]/g) ?? []).length;
  const stops = (reading.match(/[っッ]/g) ?? []).length;
  const long = (reading.match(/ー/g) ?? []).length;
  return {
    weight: Math.min(0.16, voiced * 0.035),
    bounce: Math.min(0.18, plosive * 0.05),
    impulse: Math.min(0.16, stops * 0.07),
    sustain: Math.min(0.12, long * 0.04),
  };
}
