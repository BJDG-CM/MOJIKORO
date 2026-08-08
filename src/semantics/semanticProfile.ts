export interface SemanticProfile {
  heaviness: number;
  energy: number;
  bounce: number;
  slipperiness: number;
  attraction: number;
  heat: number;
  floatiness: number;
  stability: number;
}

export const emptySemanticProfile = (): SemanticProfile => ({
  heaviness: 0,
  energy: 0,
  bounce: 0,
  slipperiness: 0,
  attraction: 0,
  heat: 0,
  floatiness: 0,
  stability: 0,
});

export const clampUnit = (value: number): number => Math.max(-1, Math.min(1, value));
