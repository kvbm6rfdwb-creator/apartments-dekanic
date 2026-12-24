"use client";
import React from 'react';
import ReactDOM from 'react-dom';

export function MapPicker({ lat, lng, onChange }: { lat: number; lng: number; onChange: (lat: number, lng: number) => void }) {
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const latRef = React.useRef(lat);
  const lngRef = React.useRef(lng);

  // Update iframe when lat/lng props change externally (e.g. from address autocomplete)
  React.useEffect(() => {
    if (latRef.current !== lat || lngRef.current !== lng) {
      latRef.current = lat;
      lngRef.current = lng;
      iframeRef.current?.contentWindow?.postMessage({ type: 'setMarker', lat, lng }, '*');
    }
  }, [lat, lng]);

  // Listen for clicks from iframe
  React.useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'mapClick') {
        latRef.current = e.data.lat;
        lngRef.current = e.data.lng;
        onChange(Math.round(e.data.lat * 1000000) / 1000000, Math.round(e.data.lng * 1000000) / 1000000);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onChange]);

  const html = `<!DOCTYPE html><html><head>
<meta charset="utf-8"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
<style>html,body,#map{margin:0;padding:0;height:100%;width:100%;cursor:crosshair;}</style>
</head><body><div id="map"></div><script>
var lat=${lat},lng=${lng};
var map=L.map('map').setView([lat,lng],16);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OSM'}).addTo(map);
var marker=L.marker([lat,lng],{draggable:true}).addTo(map);
marker.on('dragend',function(e){var p=e.target.getLatLng();parent.postMessage({type:'mapClick',lat:p.lat,lng:p.lng},'*');});
map.on('click',function(e){marker.setLatLng(e.latlng);parent.postMessage({type:'mapClick',lat:e.latlng.lat,lng:e.latlng.lng},'*');});
window.addEventListener('message',function(e){if(e.data&&e.data.type==='setMarker'){map.setView([e.data.lat,e.data.lng],16);marker.setLatLng([e.data.lat,e.data.lng]);}});
<\/script></body></html>`;

  return (
    <div style={{ borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid #e7e5e4', height: 280 }}>
      <iframe
        ref={iframeRef}
        srcDoc={html}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        title="Karta: dodirnite točno mjesto kuće"
      />
    </div>
  );
}

export function AddressAutocomplete({ value, onChange }: {
  value: string;
  onChange: (address: string, lat: number, lng: number) => void;
}) {
  const [query, setQuery] = React.useState(value);
  const [results, setResults] = React.useState<any[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const timerRef = React.useRef<any>(null);

  React.useEffect(() => { setQuery(value); }, [value]);

  const search = (q: string) => {
    setQuery(q);
    clearTimeout(timerRef.current);
    if (q.length < 3) { setResults([]); setOpen(false); return; }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=8&addressdetails=1&namedetails=1`,
          { headers: { 'Accept-Language': 'hr' } }
        );
        const data = await res.json();
        setResults(data);
        if (data.length > 0 && inputRef.current) {
          setRect(inputRef.current.getBoundingClientRect());
          setOpen(true);
        } else {
          setOpen(false);
        }
      } catch {}
      setLoading(false);
    }, 400);
  };

  const pick = (item: any) => {
    // Extract house number from what user typed
    const houseNum = query.match(/\d+[a-zA-Z]?/)?.[0] || '';
    const road = item.address?.road || item.display_name.split(',')[0];
    const city = item.address?.city_district || item.address?.city || item.address?.town || item.address?.village || '';
    const postcode = item.address?.postcode || '';
    const country = item.address?.country || '';
    const streetWithNum = houseNum ? `${road} ${houseNum}` : road;
    const addr = [streetWithNum, city, postcode, country].filter(Boolean).join(', ');
    setQuery(addr);
    setOpen(false);
    setResults([]);
    onChange(addr, parseFloat(item.lat), parseFloat(item.lon));
  };

  const dropdown = open && results.length > 0 && rect ? (
    <div
      style={{
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 99999,
        backgroundColor: 'white',
        border: '1px solid #e7e5e4',
        borderRadius: '0.75rem',
        boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
        overflow: 'visible',
      }}
    >
      {results.map((item, i) => (
        <button
          key={i}
          type="button"
          onMouseDown={() => pick(item)}
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            padding: '10px 16px',
            fontSize: '0.875rem',
            color: '#44403c',
            borderBottom: i < results.length - 1 ? '1px solid #f5f5f4' : 'none',
            background: 'none',
            cursor: 'pointer',
          }}
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#fdf8f0')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <span style={{ fontWeight: 600 }}>
            {[item.address?.road || item.display_name.split(',')[0], query.match(/\d+[a-zA-Z]?/)?.[0]].filter(Boolean).join(' ')}
          </span>
          <span style={{ color: '#a8a29e', fontSize: '0.75rem', marginLeft: 4 }}>
            {[item.address?.city_district || item.address?.city || item.address?.town, item.address?.postcode, item.address?.country].filter(Boolean).join(', ')}
          </span>
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div style={{ position: 'relative' }}>
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={e => search(e.target.value)}
        onFocus={() => {
          if (results.length > 0 && inputRef.current) {
            setRect(inputRef.current.getBoundingClientRect());
            setOpen(true);
          }
        }}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        aria-label="Adresa" placeholder="Počnite pisati adresu"
        className="field"
      />
      {loading && (
        <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}>
          <div className="w-4 h-4 border-2 border-sand-400 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {typeof document !== 'undefined' && ReactDOM.createPortal(dropdown, document.body)}
    </div>
  );
}
