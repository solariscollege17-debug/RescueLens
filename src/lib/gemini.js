import { GoogleGenAI } from '@google/genai';
import { ObservationSchema, runtimeConfig } from './core.js';

const demoObservation = {
  scene_summary: 'Demo observations for judging flow only. No image has been analyzed.',
  observations: [
    { category: 'bridge', description: 'Reported bridge losses are listed in the incident brief; not detected from an image.', confidence: 0.99, urgency: 'critical' },
    { category: 'building', description: 'Historical reports describe riverside homes affected downstream; location is approximate.', confidence: 0.76, urgency: 'high' },
    { category: 'road', description: 'Access may be disrupted near the river crossing; current passability is unverified.', confidence: 0.64, urgency: 'high' },
  ],
  limitations: ['Demo data is sourced from dated public reports, not live feeds.', 'No current route has been verified safe for flood response.', 'Point locations are incident-area estimates, not image georeferencing.'],
};

const responseSchema = {
  type: 'OBJECT',
  properties: {
    scene_summary: { type: 'STRING' },
    observations: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      category: { type: 'STRING', enum: ['person', 'vehicle', 'building', 'bridge', 'road', 'debris', 'water', 'other'] },
      description: { type: 'STRING' }, confidence: { type: 'NUMBER' },
      urgency: { type: 'STRING', enum: ['critical', 'high', 'moderate', 'low'] },
    }, required: ['category', 'description', 'confidence', 'urgency'] } },
    limitations: { type: 'ARRAY', items: { type: 'STRING' } },
  }, required: ['scene_summary', 'observations', 'limitations'],
};

export async function analyzeImage(file, apiKey) {
  if (!apiKey?.trim()) throw new Error('Gemini is not configured. Paste your key into the temporary key field.');
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
  const base64 = String(dataUrl).split(',')[1];
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const result = await ai.models.generateContent({
    model: runtimeConfig.geminiModel,
    contents: [{ role: 'user', parts: [
      { inlineData: { mimeType: file.type, data: base64 } },
      { text: 'Analyze this disaster-response image conservatively. Return observations only for visible evidence. Do not invent coordinates, casualties, identities, or facts not visible. Confidence is visual confidence, not geolocation accuracy. A visible object may not establish that a person is in danger. Provide short limitations.' },
    ] }],
    config: { responseMimeType: 'application/json', responseSchema, maxOutputTokens: 900 },
  });
  const parsed = ObservationSchema.safeParse(JSON.parse(result.text || '{}'));
  if (!parsed.success) throw new Error('Gemini returned data that failed validation. Try another image.');
  return parsed.data;
}

export { demoObservation };
