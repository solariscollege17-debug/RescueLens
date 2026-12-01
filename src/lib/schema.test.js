import { describe, expect, it } from 'vitest';
import { ObservationSchema } from './core.js';

describe('Gemini observation schema', () => {
  it('accepts bounded, typed observations', () => {
    expect(ObservationSchema.safeParse({
      scene_summary: 'A riverbank scene.',
      observations: [{ category: 'bridge', description: 'Possible damaged bridge', confidence: 0.72, urgency: 'high' }],
      limitations: ['Image location is approximate.'],
    }).success).toBe(true);
  });
  it('rejects unsupported categories and confidence above one', () => {
    expect(ObservationSchema.safeParse({
      scene_summary: 'x', observations: [{ category: 'fatality', description: 'x', confidence: 1.2, urgency: 'high' }], limitations: [],
    }).success).toBe(false);
  });
});
