"use client";
import { useEffect, useRef, useState } from 'react';

// Public browser token. Restrict it to the site's own domains in the Mapbox account.
const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
  'pk.eyJ1Ijoiam9uaHkyMjU0IiwiYSI6ImNtb3dzcTE5eDA0dHQycHI1NHFlMHh3dWIifQ.VK5P8tp6rfGqHaHLXCEd3Q';
const CDN = 'https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl';

let library: Promise<any> | null = null;
function loadMapbox(): Promise<any> {
  library ??= new Promise((resolve, reject) => {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${CDN}.css` });
    const js = Object.assign(document.createElement('script'), { src: `${CDN}.js`, async: true });
    js.onload = () => resolve((window as any).mapboxgl);
    js.onerror = () => { library = null; reject(new Error('Mapbox did not load')); };
    document.head.append(css, js);
  });
  return library;
}

interface Props { lat: number; lng: number; name: string; address: string; label: string; mapsUrl: string; openLabel: string }

/** Loads only when the visitor scrolls near it. Falls back to a plain link. */
export default function PropertyMap({ lat, lng, name, address, label, mapsUrl, openLabel }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    let map: any, cancelled = false;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const mapboxgl = await loadMapbox();
        if (cancelled || !box.current) return;
        mapboxgl.accessToken = TOKEN;
        map = new mapboxgl.Map({
          container: box.current, style: 'mapbox://styles/mapbox/satellite-streets-v12',
          center: [lng, lat], zoom: 14.5, scrollZoom: false, cooperativeGestures: true, attributionControl: false,
        });
        map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
        const popup = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = name;
        popup.append(title, document.createElement('br'), address);
        new mapboxgl.Marker({ color: '#ff9d47' }).setLngLat([lng, lat])
          .setPopup(new mapboxgl.Popup({ offset: 32 }).setDOMContent(popup)).addTo(map);
        map.on('load', () => setReady(true));
      } catch (e) {
        console.warn('[map]', (e as Error).message);
      }
    }, { rootMargin: '400px' });
    observer.observe(box.current);
    return () => { cancelled = true; observer.disconnect(); map?.remove(); };
  }, [lat, lng, name, address]);

  return (
    <div className="relative h-80 bg-adria-100 sm:h-[30rem] lg:h-[36rem]">
      {!ready && (
        <>
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-2xl font-semibold">{address}</div>
          {/* A still map for browsers that cannot draw the interactive one */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/pin-l+ff9d47(${lng},${lat})/${lng},${lat},14.5/800x640@2x?access_token=${TOKEN}`}
            alt={`${label}: ${address}`} loading="lazy" decoding="async"
            onError={e => { e.currentTarget.style.display = 'none'; }}
            className="absolute inset-0 h-full w-full object-cover text-transparent"
          />
        </>
      )}
      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-light absolute left-4 top-4 z-10 shadow-lg sm:left-6 sm:top-6">{openLabel}</a>
      <div ref={box} role="region" aria-label={label} aria-hidden={!ready}
        className={`!absolute inset-0 transition-opacity duration-500 ${ready ? '' : 'pointer-events-none opacity-0'}`} />
    </div>
  );
}
