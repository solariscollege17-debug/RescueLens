import 'leaflet/dist/leaflet.css';
import React, { useEffect, useMemo, useRef, useState } from 'react';

const colors = { earthquake:'#d85c52', flood:'#4186cc', wildfire:'#e6933c', volcano:'#9b66bd', storm:'#538d6a', other:'#84909e' };
export default function IncidentMap({ points=[], center=[20,0], selectedId, onSelect=()=>{} }) {
 const host=useRef(null), mapRef=useRef(null), leafletRef=useRef(null);
 const [ready,setReady]=useState(false),[mapError,setMapError]=useState(false);
 const data=useMemo(()=>points,[points]);
 useEffect(()=>{if(!host.current||mapRef.current)return;let cancelled=false;import('leaflet').then(mod=>{if(cancelled||!host.current)return;const L=mod.default;leafletRef.current=L;const map=L.map(host.current,{zoomControl:false,scrollWheelZoom:true}).setView(center,center[0]===20&&center[1]===0?2:5);L.control.zoom({position:'bottomright'}).addTo(map);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:18}).addTo(map);mapRef.current=map;setReady(true);}).catch(()=>!cancelled&&setMapError(true));return()=>{cancelled=true;mapRef.current?.remove();mapRef.current=null;setReady(false);};},[]);
 useEffect(()=>{if(ready&&mapRef.current)mapRef.current.setView(center,center[0]===20&&center[1]===0?2:5);},[center,ready]);
 useEffect(()=>{const map=mapRef.current,L=leafletRef.current;if(!ready||!map||!L)return;const group=L.layerGroup().addTo(map);data.forEach(event=>{const type=(event.type||event.kind||'other').toLowerCase();const color=colors[type]||colors.other;const marker=L.circleMarker([event.lat,event.lng],{radius:event.id===selectedId?9:6,color,fillColor:color,fillOpacity:.8,weight:2}).addTo(group);const popup=document.createElement('div');const title=document.createElement('strong');title.textContent=event.title||'Natural event';const details=document.createElement('div');details.textContent=`${event.source||'Public feed'} · ${event.place||''}`;popup.append(title,details);marker.bindPopup(popup);marker.on('click',()=>onSelect(event));});return()=>group.remove();},[data,ready,selectedId,onSelect]);
 return <div className="map-frame"><div ref={host} className="map-canvas" role="application" aria-label="Interactive world map with public natural hazard events"/>{mapError&&<div className="map-error"><strong>Map tiles unavailable</strong></div>}</div>;
}
