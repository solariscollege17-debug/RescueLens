import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { ObservationSchema } from './core.js';

const SourceKindSchema = z.enum(['public-report-demo', 'gemini-image-analysis', 'human-entered']);
const IncidentRecordSchema = z.object({
  title: z.string().min(1).max(160),
  incident_date: z.string().date(),
  region: z.string().min(1).max(240),
  source_kind: SourceKindSchema,
  scene_summary: z.string().max(600),
  observations: ObservationSchema.shape.observations,
  limitations: ObservationSchema.shape.limitations,
});

export function getSupabaseConfig(urlValue, keyValue) {
  const url = z.string().url().parse(urlValue?.trim());
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') throw new Error('Supabase URL must use HTTPS, except on localhost.');
  const publishableKey = z.string().min(12).parse(keyValue?.trim());
  if (publishableKey.startsWith('sb_secret_') || publishableKey.startsWith('eyJ')) throw new Error('Use a Supabase publishable key, never a secret/service-role key.');
  return { url, publishableKey };
}

export function createSupabaseClient(urlValue, keyValue) {
  const { url, publishableKey } = getSupabaseConfig(urlValue, keyValue);
  return createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export function toIncidentRecord(data, sourceKind) {
  const source = SourceKindSchema.parse(sourceKind);
  const validated = ObservationSchema.parse(data);
  return IncidentRecordSchema.parse({
    title: 'Budhi Gandaki flash flood',
    incident_date: '2026-10-11',
    region: 'Chumnubri–Arughat river corridor, Gorkha, Nepal',
    source_kind: source,
    scene_summary: validated.scene_summary,
    observations: validated.observations,
    limitations: validated.limitations,
  });
}

export async function saveIncident(client, data, sourceKind) {
  const record = toIncidentRecord(data, sourceKind);
  const { data: saved, error } = await client.from('incidents').insert(record).select('id, created_at').single();
  if (error) throw new Error(`Could not save incident: ${error.message}`);
  return saved;
}

export async function listRecentIncidents(client, { limit = 20 } = {}) {
  const safeLimit = z.number().int().min(1).max(50).parse(limit);
  const { data, error } = await client.from('incidents').select('id,title,incident_date,region,source_kind,created_at').order('created_at', { ascending: false }).limit(safeLimit);
  if (error) throw new Error(`Could not load incidents: ${error.message}`);
  return data ?? [];
}
