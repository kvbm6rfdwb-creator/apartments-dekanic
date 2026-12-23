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
    
    // Save updated data
    const updatedData = { ...data, inquiries };
    await saveSiteData(updatedData);
    
    return NextResponse.json({ success: true, inquiry: inquiries[index] });
  } catch (error) {
    console.error('[INQUIRY PATCH ERROR]', error);
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }
}
