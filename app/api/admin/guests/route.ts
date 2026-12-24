import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { loadSiteData, loadSiteDataForUpdate, saveSiteData } from '@/lib/loadData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  try {
    const data = await loadSiteData();
    const guests = data.guests || [];
    return NextResponse.json(guests);
  } catch (error) {
    console.error('[GUESTS GET ERROR]', error);
    return NextResponse.json({ error: 'Failed to load guests' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  try {
    const guestData = await req.json();
    const data = await loadSiteDataForUpdate();
    const guests = data.guests || [];
    
    // Check if updating existing guest
    if (guestData.id) {
      const index = guests.findIndex((g: any) => g.id === guestData.id);
      if (index !== -1) {
        guests[index] = { ...guests[index], ...guestData };
      } else {
        return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
      }
    } else {
      // Create new guest
      const newGuest = {
        id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: guestData.name || '',
        email: guestData.email || '',
        phone: guestData.phone || '',
        country: guestData.country || '',
        tags: guestData.tags || [],
        notes: guestData.notes || '',
        createdAt: new Date().toISOString(),
        source: guestData.source || 'Direct'
      };
      guests.push(newGuest);
    }
    
    // Save updated data
    const updatedData = { ...data, guests };
    await saveSiteData(updatedData);
    
    return NextResponse.json({ success: true, guests });
  } catch (error) {
    console.error('[GUESTS POST ERROR]', error);
    return NextResponse.json({ error: 'Failed to save guest' }, { status: 500 });
  }
}

/** Removes a guest and their requests, for example when they ask for it (GDPR). */
export async function DELETE(req: Request) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    const data = await loadSiteDataForUpdate();
    const guests = (data.guests || []).filter((g: any) => g.id !== id);
    const inquiries = (data.inquiries || []).filter((i: any) => i.guestId !== id);
    await saveSiteData({ ...data, guests, inquiries });
    return NextResponse.json({ success: true, guests, inquiries });
  } catch (e: any) {
    console.error('[GUEST DELETE ERROR]', e?.message);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
