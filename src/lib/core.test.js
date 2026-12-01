import { describe, expect, it } from 'vitest';
import { observationsToCSV, observationsToGeoJSON, prioritise, validateImage } from './core.js';

describe('image validation', () => {
  it('accepts allowed image files under 5MB', () => expect(validateImage({ type: 'image/webp', size: 1000 })).toEqual({ ok: true }));
  it('rejects non-image formats', () => expect(validateImage({ type: 'application/pdf', size: 1000 }).ok).toBe(false));
  it('rejects oversized images', () => expect(validateImage({ type: 'image/png', size: 6 * 1024 * 1024 }).ok).toBe(false));
});

describe('response data', () => {
  const observations = [
    { category: 'building', description: 'Possible damaged building', confidence: 0.8, urgency: 'moderate' },
    { category: 'person', description: 'Possible person near water', confidence: 0.7, urgency: 'critical' },
  ];
  it('sorts highest urgency first without mutating inputs', () => {
    expect(prioritise(observations)[0].urgency).toBe('critical');
    expect(observations[0].urgency).toBe('moderate');
  });
  it('exports GeoJSON with explicit approximate location caveat', () => {
    const geo = observationsToGeoJSON(observations, { lat: 28.22, lng: 84.84 });
    expect(geo.features[0].geometry.coordinates).toEqual([84.84, 28.22]);
    expect(geo.features[0].properties.location_accuracy).toMatch(/not image georeferenced/);
  });
  it('quotes CSV values safely', () => {
    const csv = observationsToCSV([{ ...observations[0], description: 'water, "debris"' }]);
    expect(csv).toContain('"water, ""debris"""');
  });
});
