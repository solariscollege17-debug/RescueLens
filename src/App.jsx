import React, { useMemo, useState } from 'react';
import IncidentMap from './components/IncidentMap.jsx';
import { analyzeImage, demoObservation } from './lib/gemini.js';
import { createSupabaseClient, listRecentIncidents, saveIncident } from './lib/supabase.js';
import { observationsToCSV, observationsToGeoJSON, prioritise, validateImage } from './lib/core.js';

const sources = [
  { title: 'U.S. Embassy Nepal — Natural Disaster Alert (11 Oct 2026)', href: 'https://np.usembassy.gov/natural-disaster-alert/' },
  { title: 'Reuters — Flood response and bridge disruption (11 Oct 2026)', href: 'https://www.reuters.com/business/environment/nepal-urges-villagers-evacuate-after-flood-triggered-by-landslide-2026-10-11/' },
  { title: 'WMO — Compound flood risks in Nepal (12 Oct 2026)', href: 'https://wmo.int/media/news/nepal-floods-are-call-action-on-compound-risks' },
];
const icon = { radar: '◎', pin: '⌖', pulse: '⌁', shield: '⬡' };
function downloadFile(filename, type, contents) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
}
function urgencyClass(value) { return `urgency-${value}`; }

export default function App() {
  const [data, setData] = useState(demoObservation);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [impactFilter, setImpactFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [places, setPlaces] = useState([]);
  const [placesBusy, setPlacesBusy] = useState(false);
  const [mapKey, setMapKey] = useState('');
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabasePublishableKey, setSupabasePublishableKey] = useState('');
  const [savedIncidents, setSavedIncidents] = useState([]);
  const [supabaseBusy, setSupabaseBusy] = useState(false);
  const [sourceKind, setSourceKind] = useState('public-report-demo');
  const ordered = useMemo(() => prioritise(data.observations), [data.observations]);
  const visible = selectedTab === 'all' ? ordered : ordered.filter((item) => item.urgency === selectedTab);

  function chooseFile(file) {
    setMessage(''); if (!file) return;
    const validation = validateImage(file);
    if (!validation.ok) { setMessage(validation.error); return; }
    if (preview) URL.revokeObjectURL(preview);
    setSelectedFile(file); setPreview(URL.createObjectURL(file));
    setMessage('Image selected. Run Gemini analysis to replace the sourced incident context with visual observations.');
  }
  async function runAnalysis() {
    if (!selectedFile) { setMessage('Select an image first.'); return; }
    setBusy(true); setMessage('Analyzing image with Gemini…');
    try {
      const result = await analyzeImage(selectedFile, geminiKey); setData(result); setSourceKind('gemini-image-analysis'); setSelectedTab('all');
      setMessage(`Analysis complete: ${result.observations.length} observations. AI observations require human verification.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Analysis failed.'); }
    finally { setBusy(false); }
  }
  function getClient() {
    return createSupabaseClient(supabaseUrl, supabasePublishableKey);
  }
  async function loadSavedIncidents() {
    setSupabaseBusy(true); setMessage('Loading saved incident records…');
    try { const result = await listRecentIncidents(getClient()); setSavedIncidents(result); setMessage(`Loaded ${result.length} saved record(s).`); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load saved records.'); }
    finally { setSupabaseBusy(false); }
  }
  async function saveCurrentIncident() {
    setSupabaseBusy(true); setMessage('Saving incident metadata to Supabase…');
    try {
      await saveIncident(getClient(), data, sourceKind);
      const result = await listRecentIncidents(getClient()); setSavedIncidents(result);
      setMessage('Incident record saved. No image file was uploaded.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save incident. Check project URL, publishable key, SQL schema, and RLS policies.'); }
    finally { setSupabaseBusy(false); }
  }
  async function findPlaces() {
    if (!mapKey.trim()) { setMessage('Add a Google Maps browser key in the Nearby tab.'); return; }
    setPlacesBusy(true); setMessage('Searching for nearby hospitals and shelters…');
    try {
      const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': mapKey.trim(), 'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.primaryType' },
        body: JSON.stringify({ includedTypes: ['hospital', 'shelter'], maxResultCount: 8, locationRestriction: { circle: { center: { latitude: 28.29, longitude: 84.81 }, radius: 25000 } } }),
      });
      if (!response.ok) throw new Error('Places API request failed. Check key, billing, API enablement, and referrer restrictions.');
      const body = await response.json();
      const found = (body.places || []).map((place, index) => ({ id: place.id || `nearby-${index}`, coordinates: [place.location.longitude, place.location.latitude], title: place.displayName?.text || 'Facility', detail: `Google Places result • ${place.primaryType || 'nearby place'}` }));
      setPlaces(found); setMessage(`${found.length} nearby search result(s). Confirm services and status locally.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Nearby search failed.'); }
    finally { setPlacesBusy(false); }
  }
  function resetDemo() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(''); setSelectedFile(null); setData(demoObservation); setSourceKind('public-report-demo'); setPlaces([]); setSelectedTab('all'); setMessage('Demo incident restored. Observations are sourced context, not computer-vision detections.');
  }

  return <div className="app-shell">
    <header className="topbar"><a href="#main" className="brand" aria-label="RescueLens home"><span className="brand-symbol">{icon.radar}</span><span>rescue<span className="brand-light">lens</span></span><span className="brand-beta">FIELD INTEL</span></a><nav className="top-nav" aria-label="Main navigation"><a className="active" href="#overview">Overview</a><a href="#incident">Incident map</a><a href="#analysis">Analysis</a></nav><div className="top-status"><span className="status-dot"/> HISTORICAL DEMO <span className="top-date">11 OCT 2026</span></div><a className="mobile-menu" href="#analysis" aria-label="Go to analysis">☰</a></header>
    <main id="main">
      <section className="incident-strip" id="overview"><div className="incident-icon">{icon.pulse}</div><div className="incident-meta"><span className="eyebrow">INCIDENT BRIEF <i>•</i> GANDAKI PROVINCE</span><h1>Budhi Gandaki <span>flash flood</span></h1><p>Chumnubri → Arughat river corridor · Gorkha District, Nepal</p></div><div className="incident-facts"><div><small>EVENT DATE</small><strong>11 <em>OCT</em> 2026</strong></div><div><small>HAZARD</small><strong><b className="hazard-dot"/>Flash flood</strong></div><div><small>STATUS</small><strong><span className="status-pill">HISTORICAL</span></strong></div></div><a className="source-pill" href={sources[0].href} target="_blank" rel="noreferrer">SOURCE REPORT <span>↗</span></a></section>
      <div className="safety-banner" role="note"><span>!</span><p><strong>Decision-support demo, not a live warning or dispatch tool.</strong> Reports are historical; routes, road access and facility status are not verified. Do not use for real-world emergency response.</p><button onClick={() => setMessage('Use Nepali emergency authorities and official DHM/NDRRMA notices for real-time direction.')} aria-label="More safety information">i</button></div>
      <section className="mission-strip" aria-label="What RescueLens does"><div><span className="mission-step">01</span><strong>Collect evidence</strong><small>Public reports + optional scene image</small></div><span className="mission-arrow">→</span><div><span className="mission-step">02</span><strong>Review the map & priorities</strong><small>See context, uncertainty, and access gaps</small></div><span className="mission-arrow">→</span><div><span className="mission-step">03</span><strong>Save or export an incident brief</strong><small>Share structured findings for human review</small></div></section>
      <section className="metrics-row" aria-label="Reported incident overview"><article className="metric-card"><div className="metric-title">COMMUNITY WATCH <span>◉</span></div><strong>River corridor</strong><small>Gorkha → Dhading districts</small></article><article className="metric-card"><div className="metric-title">INFRASTRUCTURE <span>⌁</span></div><strong>3 bridges reported lost</strong><small>Early embassy report · 11 Oct 2026</small></article><article className="metric-card"><div className="metric-title">PRIORITY SIGNAL <span>↗</span></div><strong>Downstream watch</strong><small>Based on dated reports, not a forecast</small></article><article className="metric-card metric-source"><div className="metric-title">SOURCE WINDOW <span>↗</span></div><strong>11–12 Oct 2026</strong><small>Embassy · Reuters · WMO</small></article></section>
      <section className="workspace" id="incident"><div className="main-column"><div className="section-head"><div><span className="section-kicker">STEP 1 · SEE THE INCIDENT</span><h2>Incident map</h2></div><div className="map-actions"><select aria-label="Filter map impact layer" className="layer-select" value={impactFilter} onChange={(event)=>setImpactFilter(event.target.value)}><option value="all">All layers</option><option value="reports">Reports only</option><option value="facilities">Facilities</option></select><button className="quiet-button" onClick={resetDemo}>{icon.radar} Reset demo</button><button className="quiet-button" onClick={() => downloadFile('rescuelens-observations.geojson', 'application/geo+json', JSON.stringify(observationsToGeoJSON(data.observations, { lat: 28.29, lng: 84.81 }), null, 2))}>↧ Export GeoJSON</button></div></div><IncidentMap places={places} filter={impactFilter}/><div className="map-caption"><span>Map markers indicate incident-area context, not image-derived positions.</span><span>Basemap © OpenStreetMap</span></div><div className="route-note"><span className="route-icon">↗</span><div><strong>Route caution</strong><p>Major bridges were reported damaged. This prototype does not calculate or validate safe routes; do not follow map routing for response.</p></div><span className="not-live">NO ROUTE VALIDATION</span></div></div>
      <aside className="side-column" id="analysis"><div className="panel-head"><div><span className="section-kicker">STEP 2 · REVIEW PRIORITIES</span><h2>Response queue <span>{ordered.length.toString().padStart(2, '0')}</span></h2></div><button className="dots-button" aria-label="More response queue options">···</button></div><div className="filter-row" role="group" aria-label="Filter response priorities">{['all','critical','high','moderate'].map((label) => <button key={label} onClick={() => setSelectedTab(label)} className={selectedTab === label ? 'selected' : ''}>{label === 'all' ? 'All' : label[0].toUpperCase()+label.slice(1)} <span>{label === 'all' ? ordered.length : ordered.filter((x)=>x.urgency===label).length}</span></button>)}</div><div className="priority-list">{visible.map((item,index)=><article className="priority-item" key={`${item.category}-${index}`}><span className={`priority-marker ${urgencyClass(item.urgency)}`}>{String(index+1).padStart(2,'0')}</span><div className="priority-content"><div className="priority-top"><strong>{item.category}</strong><span className={`urgency-label ${urgencyClass(item.urgency)}`}>{item.urgency}</span></div><p>{item.description}</p><div className="confidence"><span>Source confidence</span><div><i style={{width:`${Math.round(item.confidence*100)}%`}}/></div><b>{Math.round(item.confidence*100)}%</b></div></div></article>)}</div><div className="prioritization-note"><span>{icon.shield}</span><p>Priorities summarize reports or model observations; confidence is not a verified risk probability.</p></div><button className="full-button" onClick={()=>{setSelectedTab(selectedTab==='critical'?'high':'critical');setMessage(selectedTab==='critical'?'Scenario: critical item excluded; review the next-highest report. This is illustrative, not an operational plan.':'Scenario: prioritize critical reports first. This ranking is illustrative and does not dispatch resources.')}}>Run response what-if <span>→</span></button></aside></section>
      <section className="lower-grid"><article className="tool-panel upload-panel"><div className="panel-head"><div><span className="section-kicker">STEP 3 · ADD EVIDENCE</span><h2>Review an image <span className="api-chip">GEMINI</span></h2></div><span className="beta-label">EXPERIMENTAL</span></div><p className="panel-description">Use a photo or drone still to add visual evidence to the incident brief. Gemini reports visible objects and uncertainty; it cannot locate them on this map unless image georeferencing data is supplied. Not an event-verified image unless you confirm its provenance. Gemini uses your key directly in this browser session; use an API key restricted by HTTP referrer and quota.</p><label className="key-field">Gemini API key<input type="password" value={geminiKey} onChange={(event)=>setGeminiKey(event.target.value)} autoComplete="off" placeholder="Paste locally; held in memory only"/><small>Never use a service-account credential or commit this key to source.</small></label><label className="upload-zone" htmlFor="incident-image"><input id="incident-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>chooseFile(event.target.files?.[0])}/>{preview?<img className="image-preview" src={preview} alt="Selected image preview"/>:<span className="upload-glyph">↑</span>}<strong>{selectedFile?selectedFile.name:'Choose a disaster-scene image'}</strong><small>JPEG · PNG · WebP · max 5 MB · processed via Gemini API</small></label><div className="analysis-actions"><button className="primary-button" onClick={runAnalysis} disabled={!selectedFile||busy}>{busy?'Analyzing…':'Analyze image'} <span>↗</span></button><button className="quiet-button" onClick={()=>downloadFile('rescuelens-observations.csv','text/csv;charset=utf-8',observationsToCSV(data.observations))}>↧ CSV</button></div><p className="privacy-line">Image sent to Gemini for analysis; this demo does not save it. Do not upload identifiable or sensitive imagery.</p></article>
      <article className="tool-panel places-panel"><div className="panel-head"><div><span className="section-kicker">GOOGLE PLACES (NEW)</span><h2>Nearby facilities</h2></div><span className="api-chip muted-chip">OPTIONAL</span></div><p className="panel-description">Search around the incident corridor for hospitals and shelters. Verify all results before relying on them.</p><label className="key-field">Google Maps browser key<input type="password" value={mapKey} onChange={(event)=>setMapKey(event.target.value)} autoComplete="off" placeholder="Paste locally; never commit it"/><small>Held in page memory only. Restrict your key by HTTP referrer and API.</small></label><button className="secondary-button" onClick={findPlaces} disabled={placesBusy}>{placesBusy?'Searching…':'Search nearby places'} <span>↗</span></button>{places.length>0&&<ul className="places-list">{places.map((place)=><li key={place.id}>{place.title}<small>{place.detail}</small></li>)}</ul>}</article><article className="tool-panel storage-panel"><div className="panel-head"><div><span className="section-kicker">SUPABASE DATABASE</span><h2>Saved incident records</h2></div><span className="api-chip muted-chip">OPTIONAL</span></div><p className="panel-description">Persist a shareable incident summary and its observations. This stores metadata only—uploaded images are not saved.</p><label className="key-field">Project URL<input type="url" value={supabaseUrl} onChange={(event)=>setSupabaseUrl(event.target.value)} placeholder="https://your-project.supabase.co" autoComplete="url"/></label><label className="key-field">Publishable key<input type="password" value={supabasePublishableKey} onChange={(event)=>setSupabasePublishableKey(event.target.value)} placeholder="sb_publishable_…" autoComplete="off"/><small>Never enter a service-role/secret key. Data access is governed by database RLS.</small></label><div className="storage-actions"><button className="secondary-button" onClick={loadSavedIncidents} disabled={supabaseBusy}>{supabaseBusy?'Loading…':'Load saved records'}</button><button className="primary-button" onClick={saveCurrentIncident} disabled={supabaseBusy}>{supabaseBusy?'Saving…':'Save this incident'}</button></div>{savedIncidents.length>0&&<ul className="places-list">{savedIncidents.map((record)=><li key={record.id}>{record.title}<small>{record.incident_date} · {record.source_kind} · {new Date(record.created_at).toLocaleString()}</small></li>)}</ul>}<a className="schema-link" href="/supabase/schema.sql" target="_blank" rel="noreferrer">Open SQL schema and RLS policies ↗</a></article></section>
      <section className="sources-panel"><div><span className="section-kicker">SOURCE & DATA INTEGRITY</span><h2>What we know—and what we don’t</h2></div><div className="sources-copy"><p>Initial reports described a flood and bridge disruptions along the Budhi Gandaki corridor. Details differed between early reports; this dashboard avoids a single disputed casualty or bridge count. Incident markers are illustrative; this demo does not contain verified event drone imagery, ground-truth detections, or georeferencing.</p><div className="source-links">{sources.map((source)=><a key={source.title} href={source.href} target="_blank" rel="noreferrer">{source.title}<span>↗</span></a>)}</div></div></section>
      <footer className="footer"><a href="#main" className="brand footer-brand"><span className="brand-symbol">{icon.radar}</span><span>rescue<span className="brand-light">lens</span></span></a><span>PromptWars × TechSpark · Human-reviewed decision-support concept</span><span>v1.0.0 <b>·</b> DEMO DATA</span></footer>
    </main>{message&&<div className="toast" role="status"><span>{message}</span><button onClick={()=>setMessage('')} aria-label="Dismiss notification">×</button></div>}
  </div>;
}
