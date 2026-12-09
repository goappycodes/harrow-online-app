/**
 * A map with pins (web build): OpenStreetMap drawn by Leaflet in an iframe, as on the Hub website's business page.
 * Same props as pin-map.tsx (the phones' version); the iframe and the app talk by postMessage.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { useTheme } from '@/theme/theme';

export type MapMarker = { id: string; lat: number; lng: number; title: string; hot?: boolean; color?: string; glyph?: IconName };
export type Bounds = { n: number; s: number; e: number; w: number };

export const HARROW = { lat: 51.594, lng: -0.345 };

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet';

const page = (ch: string, c: { lat: number; lng: number }, zoom: number, still: boolean, red: string) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="${LEAFLET}.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<style>html,body,#m{margin:0;height:100%;font-family:Open Sans,sans-serif}
.gp{display:flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);box-sizing:border-box}
.gp svg{width:60%;height:60%;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.leaflet-bottom.leaflet-right .leaflet-control-zoom{margin-bottom:84px}
.me{width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(26,115,232,.2);box-sizing:border-box}</style></head><body><div id="m"></div>
<script src="${LEAFLET}.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script>
const CH=${JSON.stringify(ch)}, still=${still};
const m=L.map('m',{zoomControl:false,dragging:!still,scrollWheelZoom:!still,doubleClickZoom:!still,touchZoom:!still,boxZoom:!still,keyboard:!still}).setView([${c.lat},${c.lng}],${zoom});
if(!still) L.control.zoom({position:'bottomright'}).addTo(m);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'}).addTo(m);
const layer=L.layerGroup().addTo(m), post=(o)=>parent.postMessage(Object.assign({ch:CH},o),'*');
const bounds=()=>{const b=m.getBounds();post({t:'bounds',b:{n:b.getNorth(),s:b.getSouth(),e:b.getEast(),w:b.getWest()}})};
m.on('moveend',bounds); m.on('click',()=>post({t:'select',id:null}));
addEventListener('message',(e)=>{const d=e.data; if(!d||d.ch!==CH) return;
  if(d.t==='focus'){m.fitBounds([[d.b.s,d.b.w],[d.b.n,d.b.e]],{padding:[40,40]});return}
  if(d.t!=='markers') return; layer.clearLayers();
  if(d.me) L.marker([d.me.lat,d.me.lng],{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[16,16]}),interactive:false,zIndexOffset:-100}).addTo(layer);
  for(const k of d.markers){const on=k.id===d.selected;
    const mk=k.svg?L.marker([k.lat,k.lng],{zIndexOffset:on?1000:0,icon:L.divIcon({className:'',iconSize:on?[36,36]:[28,28],html:'<div class="gp" style="width:100%;height:100%;background:'+k.color+(d.selected&&!on?';opacity:.8':'')+'"><svg viewBox="0 0 24 24">'+k.svg+'</svg></div>'})})
      :L.circleMarker([k.lat,k.lng],{radius:on?10:7,color:'#fff',weight:2,fillColor:k.color||(on||k.hot?${JSON.stringify(red)}:'#1F4E8C'),fillOpacity:1});
    mk.bindTooltip(k.title).on('click',(ev)=>{L.DomEvent.stopPropagation(ev);post({t:'select',id:k.id})}).addTo(layer)}});
post({t:'ready'}); bounds();
</script></body></html>`;

export function PinMap({ markers, selected, onSelect, onBounds, center, still, focus, me, zoom, style }: {
  markers: MapMarker[];
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  onBounds?: (b: Bounds) => void;
  center?: { lat: number; lng: number } | null;
  still?: boolean;
  focus?: Bounds | null;
  me?: { lat: number; lng: number } | null;
  zoom?: 'street' | 'area';
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const ch = useId();
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [html] = useState(() => page(ch, center ?? HARROW, center ? (zoom === 'area' ? 14 : 16) : 12, !!still, t.red));
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data as { ch?: string; t?: string; id?: string | null; b?: Bounds };
      if (!d || d.ch !== ch) return;
      if (d.t === 'ready') setReady(true);
      else if (d.t === 'select') onSelect?.(d.id ?? null);
      else if (d.t === 'bounds' && d.b) onBounds?.(d.b);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [ch, onSelect, onBounds]);
  useEffect(() => {
    const withSvg = markers.map((m) => (m.glyph ? { ...m, svg: ICONS[m.glyph] ?? '' } : m));
    if (ready) frame.current?.contentWindow?.postMessage({ ch, t: 'markers', markers: withSvg, selected: selected ?? null, me: me ?? null }, '*');
  }, [ready, ch, markers, selected, me]);
  useEffect(() => {
    if (ready && focus) frame.current?.contentWindow?.postMessage({ ch, t: 'focus', b: focus }, '*');
  }, [ready, ch, focus]);
  return (
    <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: t.soft }, style]}>
      <iframe ref={frame} srcDoc={html} title="Map" style={{ border: 0, width: '100%', height: '100%', pointerEvents: still ? 'none' : 'auto' }} />
    </View>
  );
}
