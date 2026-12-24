"use client";
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';

const ENDPOINT = 'https://api.cloudinary.com/v1_1/dcypczobx/image/upload';
const UPLOAD_PRESET = 'dekanic_unsigned';
const MAX_BYTES = 9.5 * 1024 * 1024; // Cloudinary free plan limit
const MAX_SIDE = 4000;

/** Photos straight from a camera are too large to upload, so they are made smaller first. */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= MAX_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (let quality = 0.9; quality >= 0.5; quality -= 0.1) {
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error('prevelika');
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('to nije fotografija');
  const form = new FormData();
  form.append('file', await shrink(file));
  form.append('upload_preset', UPLOAD_PRESET);
  const res = await fetch(ENDPOINT, { method: 'POST', body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.secure_url) throw new Error(data?.error?.message || 'prijenos nije uspio');
  return data.secure_url;
}

/** Small versions for lists, so the page stays quick on a phone. */
export const thumb = (src: string, width = 500) =>
  src.includes('res.cloudinary.com') ? src.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : src.startsWith('/') ? `/_next/image?url=${encodeURIComponent(src)}&w=${width > 400 ? 640 : 384}&q=75` : src;

/** A button that opens the phone's photo library. */
export function UploadButton({ label, multiple, onDone, className = 'btn-dark w-full' }: { label: string; multiple?: boolean; onDone: (urls: string[]) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [left, setLeft] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const pick = async (files: FileList | null) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setErrors([]); setLeft(list.length);
    const urls: string[] = [];
    for (const file of list) {
      try { urls.push(await uploadImage(file)); } catch (e) { setErrors(x => [...x, `${file.name}: ${(e as Error).message}`]); }
      setLeft(n => n - 1);
    }
    if (urls.length) onDone(urls);
  };
  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={e => { pick(e.target.files); e.target.value = ''; }} />
      <button type="button" className={className} disabled={left > 0} onClick={() => input.current?.click()}>
        {left > 0 ? <><Loader2 className="animate-spin" aria-hidden="true" />Prenosim, još {left}…</> : <><ImagePlus aria-hidden="true" />{label}</>}
      </button>
      {errors.length > 0 && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-red-900">Nije preneseno: {errors.join('; ')}</p>}
    </div>
  );
}

interface Props { photos: string[]; onChange: (photos: string[]) => void; [key: string]: unknown }
export default function PhotoUploader({ photos, onChange }: Props) {
  const drag = useRef<number | null>(null);
  const latest = useRef(photos); // photos may be moved while an upload is running
  latest.current = photos;
  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  const button = 'grid h-11 place-items-center rounded-xl bg-karst-100 hover:bg-karst-200 disabled:opacity-30';
  return (
    <div className="space-y-5">
      <UploadButton label="Dodaj fotografije" multiple onDone={urls => onChange([...latest.current, ...urls])} />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {photos.map((src, i) => (
          <li key={src} draggable onDragStart={() => { drag.current = i; }} onDragOver={e => e.preventDefault()} onDrop={() => { if (drag.current !== null) move(drag.current, i); drag.current = null; }}
            className="rounded-2xl border border-karst-300 bg-white p-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-karst-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(src)} alt={`Fotografija ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-white px-3 py-1 text-base font-semibold">Naslovna</span>}
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              <button type="button" className={button} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Fotografija ${i + 1}: pomakni naprijed`}><ArrowLeft size={20} aria-hidden="true" /></button>
              <button type="button" className={button} disabled={i === photos.length - 1} onClick={() => move(i, i + 1)} aria-label={`Fotografija ${i + 1}: pomakni natrag`}><ArrowRight size={20} aria-hidden="true" /></button>
              <button type="button" className={button} disabled={i === 0} onClick={() => move(i, 0)} aria-label={`Fotografija ${i + 1}: postavi kao naslovnu`}><Star size={20} aria-hidden="true" /></button>
              <button type="button" className={`${button} text-red-700`} onClick={() => onChange(photos.filter((_, n) => n !== i))} aria-label={`Fotografija ${i + 1}: ukloni`}><Trash2 size={20} aria-hidden="true" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
