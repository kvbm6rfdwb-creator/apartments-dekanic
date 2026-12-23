import 'server-only';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { revalidateTag } from 'next/cache';

export const SITE_DATA_TAG = 'site-data';
const BLOB_PATH = 'dekanic/apartments.json';
const localPath = () => path.join(process.cwd(), 'data', 'apartments.json');

async function readBlob(token: string): Promise<any> {
  const { head } = await import('@vercel/blob');
  const blob = await head(BLOB_PATH, { token });
  // The upload time in the query string avoids a stale CDN copy after a save
  const res = await fetch(`${blob.url}?v=${blob.uploadedAt.getTime()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Blob read failed with status ${res.status}`);
  return res.json();
}

/** For display. Falls back to the bundled file so the site always renders. */
export async function loadSiteData(): Promise<any> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) {
    try {
      return await readBlob(token);
    } catch (e) {
      console.warn('[loadSiteData] Blob read failed, using the bundled file:', (e as Error)?.message);
    }
  }
  return JSON.parse(await readFile(localPath(), 'utf-8'));
}

/**
 * For every read that is followed by a write. It never falls back: saving the
 * bundled seed over production would erase the owner's content and guests.
 */
export async function loadSiteDataForUpdate(): Promise<any> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return JSON.parse(await readFile(localPath(), 'utf-8'));
  try {
    return await readBlob(token);
  } catch (e: any) {
    // First ever save: nothing is stored yet, so the seed is the right base
    if (e?.name === 'BlobNotFoundError' || e?.constructor?.name === 'BlobNotFoundError') {
      return JSON.parse(await readFile(localPath(), 'utf-8'));
    }
    throw e;
  }
}

export async function saveSiteData(data: any): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) {
    const { put } = await import('@vercel/blob');
    await put(BLOB_PATH, json, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      token,
    });
  } else {
    await writeFile(localPath(), json, 'utf-8');
  }
  revalidateTag(SITE_DATA_TAG);
}
