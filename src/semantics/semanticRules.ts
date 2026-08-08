import { clampUnit, emptySemanticProfile, type SemanticProfile } from "./semanticProfile";

type SemanticDelta = Partial<SemanticProfile>;
interface SemanticRule { words: string[]; effect: SemanticDelta }

export const semanticRules: SemanticRule[] = [
  { words: ["heavy", "weight", "massive", "dense", "burden", "stone", "iron"], effect: { heaviness: .65, stability: .25 } },
  { words: ["light", "lightweight", "weightless", "feather"], effect: { heaviness: -.55, floatiness: .55 } },
  { words: ["fast", "quick", "rapid", "rush", "run", "speed"], effect: { energy: .65 } },
  { words: ["slow", "calm", "quiet", "rest", "sleep", "peace"], effect: { energy: -.45, stability: .5 } },
  { words: ["jump", "bounce", "spring", "hop", "leap"], effect: { bounce: .7, energy: .2 } },
  { words: ["slip", "slide", "smooth", "ice", "polish"], effect: { slipperiness: .7 } },
  { words: ["stick", "attach", "connect", "join", "bind", "glue", "love"], effect: { attraction: .6 } },
  { words: ["fire", "flame", "burn", "hot", "heat", "sun"], effect: { heat: .75, energy: .25 } },
  { words: ["ice", "cold", "freeze", "frozen", "snow", "winter"], effect: { heat: -.75, slipperiness: .35 } },
  { words: ["float", "fly", "air", "sky", "cloud", "bird", "wing"], effect: { floatiness: .7 } },
  { words: ["explode", "burst", "blast", "violent", "chaos", "storm"], effect: { energy: .9, stability: -.4 } },
  { words: ["solid", "stable", "firm", "ground", "earth", "mountain"], effect: { stability: .7, heaviness: .25 } },
  { words: ["water", "river", "sea", "flow", "liquid", "wave"], effect: { slipperiness: .35, stability: -.15 } },
  { words: ["soft", "gentle", "tender", "fluffy"], effect: { bounce: .2, heaviness: -.2 } },
  { words: ["hard", "strong", "power", "force", "impact"], effect: { heaviness: .3, energy: .35 } },
  { words: ["fall", "drop", "sink", "down"], effect: { heaviness: .35 } },
  { words: ["rise", "up", "lift", "balloon"], effect: { floatiness: .45 } },
  { words: ["spin", "turn", "rotate", "dance"], effect: { energy: .35, stability: -.35 } },
  { words: ["stop", "still", "silent", "steady"], effect: { stability: .55, energy: -.35 } },
  { words: ["rubber", "elastic", "ball"], effect: { bounce: .55 } },
  { words: ["oil", "grease", "soap"], effect: { slipperiness: .65 } },
  { words: ["magnet", "attract", "pull", "gather"], effect: { attraction: .75 } },
  { words: ["repel", "push", "separate"], effect: { attraction: -.6 } },
  { words: ["cool", "chill", "moon", "night"], effect: { heat: -.35, energy: -.15 } },
  { words: ["bright", "spark", "lightning", "electric"], effect: { energy: .5, heat: .2 } },
  { words: ["dark", "shadow", "deep"], effect: { heaviness: .25, energy: -.15 } },
  { words: ["wind", "breeze", "breath"], effect: { floatiness: .4, stability: -.2 } },
  { words: ["alive", "life", "animal", "move"], effect: { energy: .3 } },
  { words: ["dead", "death", "grave"], effect: { energy: -.45, heaviness: .25 } },
  { words: ["laugh", "joy", "happy", "play"], effect: { bounce: .3, energy: .25 } },
  { words: ["sad", "sorrow", "cry"], effect: { heaviness: .2, energy: -.25 } },
];

export function profileFromGlosses(glosses: string[]): SemanticProfile {
  const text = ` ${glosses.join(" ").toLowerCase().replace(/[^a-z]+/g, " ")} `;
  const result = emptySemanticProfile();
  for (const rule of semanticRules) {
    if (!rule.words.some((word) => text.includes(` ${word} `))) continue;
    for (const [key, value] of Object.entries(rule.effect) as [keyof SemanticProfile, number][]) {
      result[key] = clampUnit(result[key] + value);
    }
  }
  return result;
}
