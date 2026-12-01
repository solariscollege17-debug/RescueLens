import { z } from 'zod';

const raw = import.meta.env;
export const runtimeConfig = {
  geminiModel: raw.VITE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
};

export const ObservationSchema = z.object({
  scene_summary: z.string().max(600),
  observations: z.array(z.object({
    category: z.enum(['person', 'vehicle', 'building', 'bridge', 'road', 'debris', 'water', 'other']),
    description: z.string().max(240),
    confidence: z.number().min(0).max(1),
    urgency: z.enum(['critical', 'high', 'moderate', 'low']),
  })).max(18),
  limitations: z.array(z.string().max(200)).max(6),
});

export function validateImage(file) {
  const validTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!file || !validTypes.has(file.type)) {
    return { ok: false, error: 'Choose a JPEG, PNG, or WebP image.' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image must be 5 MB or smaller.' };
  }
  return { ok: true };
}

export function prioritise(items) {
  const rank = { critical: 0, high: 1, moderate: 2, low: 3 };
  return [...items].sort((a, b) => rank[a.urgency] - rank[b.urgency] || b.confidence - a.confidence);
}

export function observationsToGeoJSON(items, fallbackCoordinates) {
  return {
    type: 'FeatureCollection',
    features: items.map((item, index) => ({
      type: 'Feature',
      properties: {
        id: `obs-${index + 1}`,
        category: item.category,
        description: item.description,
        confidence: item.confidence,
        urgency: item.urgency,
        location_accuracy: 'incident-area estimate; not image georeferenced',
      },
      geometry: { type: 'Point', coordinates: [fallbackCoordinates.lng, fallbackCoordinates.lat] },
    })),
  };
}

export function observationsToCSV(items) {
  const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const rows = [['category', 'description', 'confidence', 'urgency', 'location_accuracy']];
  for (const item of items) rows.push([item.category, item.description, item.confidence, item.urgency, 'incident-area estimate; not image georeferenced']);
  return rows.map((row) => row.map(quote).join(',')).join('\r\n');
}
