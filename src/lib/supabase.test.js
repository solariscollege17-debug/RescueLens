import { describe, expect, it } from 'vitest';
import { getSupabaseConfig, toIncidentRecord } from './supabase.js';

describe('Supabase setup validation', () => {
  it('accepts project URL and publishable key', () => {
    expect(getSupabaseConfig('https://demo.supabase.co', 'sb_publishable_demo')).toEqual({
      url: 'https://demo.supabase.co',
      publishableKey: 'sb_publishable_demo',
    });
  });
  it('rejects malformed URLs and missing keys', () => {
    expect(() => getSupabaseConfig('not-a-url', 'key')).toThrow();
    expect(() => getSupabaseConfig('https://demo.supabase.co', '')).toThrow();
  });
});

describe('incident record serialization', () => {
  it('stores an explicit source type and only report metadata (never image bytes)', () => {
    const row = toIncidentRecord({
      scene_summary: 'Demo incident context.',
      observations: [{ category: 'bridge', description: 'Reported bridge damage', confidence: 0.8, urgency: 'high' }],
      limitations: ['Historical only'],
    }, 'public-report-demo');
    expect(row).toMatchObject({
      title: 'Budhi Gandaki flash flood',
      incident_date: '2026-10-11',
      region: 'Chumnubri–Arughat river corridor, Gorkha, Nepal',
      source_kind: 'public-report-demo',
    });
    expect(row.observations).toHaveLength(1);
    expect(JSON.stringify(row)).not.toContain('base64');
    expect(JSON.stringify(row)).not.toContain('image_bytes');
  });
  it('rejects invalid source kinds and malformed observation payloads', () => {
    const base = { scene_summary: 'context', observations: [], limitations: [] };
    expect(() => toIncidentRecord(base, 'not-allowed')).toThrow();
    expect(() => toIncidentRecord({ ...base, observations: 'bad' }, 'gemini-image-analysis')).toThrow();
  });
});
