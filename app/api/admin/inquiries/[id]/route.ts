import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { loadSiteDataForUpdate, saveSiteData } from '@/lib/loadData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  try {
    const { id } = await params;
    const updates = await req.json();
    const data = await loadSiteDataForUpdate();
    const inquiries = data.inquiries || [];
    
    const index = inquiries.findIndex((i: any) => i.id === id);
    if (index === -1) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }
    
    // Update only allowed fields
    const allowedFields = ['status', 'notes', 'totalPrice'];
    const filteredUpdates: any = {};
    
    for (const field of allowedFields) {
      if (field in updates) {
        filteredUpdates[field] = updates[field];
      }
    }
    
    inquiries[index] = { ...inquiries[index], ...filteredUpdates };
    const q = inquiries[index];

    // Accepting a request also enters the stay in the calendar, so the website shows it as taken
    let { bookings = [], rev = 0 } = data;
    if (updates.addBooking && !bookings.some((b: any) => b.inquiryId === id)) {
      bookings = [...bookings, {
        id: `booking_${Date.now()}`, inquiryId: id, guestName: q.guestName, guestEmail: q.guestEmail, guestPhone: q.guestPhone || '',
        apartment: q.apartmentId, checkIn: q.checkIn, checkOut: q.checkOut, guests: q.guests, status: 'confirmed',
        source: 'Direct', totalPrice: q.totalPrice || 0, notes: q.message || '',
      }];
      rev += 1;
    }
    await saveSiteData({ ...data, inquiries, bookings, rev });
    return NextResponse.json({ success: true, inquiries, bookings, rev });
  } catch (error) {
    console.error('[INQUIRY PATCH ERROR]', error);
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }
}

/** Removes a request for good. The guest entry goes too when nothing else refers to it. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const data = await loadSiteDataForUpdate();
    const gone = (data.inquiries || []).find((i: any) => i.id === id);
    const inquiries = (data.inquiries || []).filter((i: any) => i.id !== id);
    const guests = (data.guests || []).filter((g: any) =>
      g.id !== gone?.guestId || g.notes || inquiries.some((i: any) => i.guestId === g.id));
    await saveSiteData({ ...data, inquiries, guests });
    return NextResponse.json({ success: true, inquiries, guests });
  } catch (e: any) {
    console.error('[INQUIRY DELETE ERROR]', e?.message);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
