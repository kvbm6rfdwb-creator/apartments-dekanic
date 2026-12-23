import 'server-only';
import type { BookingInput } from './booking';
import { fmtEur, type PriceBreakdown } from './pricing';

const esc = (v: unknown) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function compose(b: BookingInput, aptName: string, price: PriceBreakdown | null, availabilityNote: string) {
  const hidden = price?.feesHost.filter(f => !f.showGuest) || [];
  const rows: [string, string][] = [
    ['Apartment', aptName],
    ['Guest name', b.name],
    ['Email', b.email],
    ['Phone', b.phone || '—'],
    ['Guests', String(b.guests)],
    ['Check-in', b.checkIn],
    ['Check-out', b.checkOut],
    ...(price ? [
      ['Nights', String(price.nights)],
      ['Total for the guest', fmtEur(price.totalGuest)],
      ...(hidden.length ? [['Included in that price', hidden.map(f => `${f.name} ${fmtEur(f.amount)}`).join(', ')]] : []),
    ] as [string, string][] : []),
    ['Availability', availabilityNote],
    ['Language', b.locale],
    ['Message', b.message || '—'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2a2d">
      <div style="background:#0b363e;padding:24px 28px">
        <h1 style="color:#fff;margin:0;font-size:20px;font-weight:600">New reservation request</h1>
        <p style="color:#f3c987;margin:6px 0 0;font-size:14px">${esc(aptName)}, ${esc(b.checkIn)} to ${esc(b.checkOut)}</p>
      </div>
      <div style="background:#f6f7f5;padding:20px 28px;border:1px solid #d9dedb;border-top:none">
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          ${rows.map(([k, v]) => `<tr><td style="padding:9px 8px;border-bottom:1px solid #d9dedb;color:#4a5759;width:150px;vertical-align:top">${esc(k)}</td><td style="padding:9px 8px;border-bottom:1px solid #d9dedb;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
        </table>
        <p style="margin:18px 0 0;font-size:13px;color:#4a5759">Reply to this email to answer ${esc(b.name)} at ${esc(b.email)}.</p>
      </div>
    </div>`;
  return { text, html };
}

/** Tries each configured provider. Returns true only if one accepted the message. */
export async function sendBookingEmail(
  b: BookingInput, aptName: string, property: any, price: PriceBreakdown | null, availabilityNote: string,
): Promise<boolean> {
  const { text, html } = compose(b, aptName, price, availabilityNote);
  const subject = `Booking request: ${aptName}, ${b.checkIn} to ${b.checkOut}`;
  const host = property?.notificationEmail || property?.email || 'dekanic.lucija@gmail.com';
  const recipients = [host, property?.secondaryEmail].filter(Boolean);

  const post = async (label: string, url: string, body: unknown, headers: Record<string, string> = {}) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) console.error(`[BOOKING] ${label} refused the message: ${res.status}`);
      return res.ok;
    } catch (e) {
      console.error(`[BOOKING] ${label} could not be reached:`, (e as Error).message);
      return false;
    }
  };

  let sent = false;
  const { RESEND_API_KEY, RESEND_FROM, RESEND_OWNER_EMAIL, FORMSPREE_ID, WEB3FORMS_KEY } = process.env;

  if (RESEND_API_KEY) {
    sent = await post('Resend', 'https://api.resend.com/emails', {
      from: RESEND_FROM || 'Apartments Dekanić <onboarding@resend.dev>',
      // Resend's shared test sender delivers only to the account owner's own address
      to: RESEND_FROM ? recipients : [RESEND_OWNER_EMAIL || 'dekanic.karlo@gmail.com'],
      reply_to: b.email, subject, html, text,
    }, { Authorization: `Bearer ${RESEND_API_KEY}` });
  }
  if (FORMSPREE_ID && !sent) {
    sent = await post('Formspree', `https://formspree.io/f/${FORMSPREE_ID}`, {
      name: b.name, email: b.email, phone: b.phone, guests: b.guests, checkIn: b.checkIn, checkOut: b.checkOut,
      message: b.message, apartment: aptName, availability: availabilityNote, _replyto: b.email, _subject: subject,
    });
  }
  // Always used when configured: it reaches the inbox the owner registered there
  if (WEB3FORMS_KEY) {
    const ok = await post('Web3Forms', 'https://api.web3forms.com/submit', {
      access_key: WEB3FORMS_KEY, subject, from_name: b.name, name: b.name, email: b.email, replyto: b.email, message: text, botcheck: '',
    });
    sent = sent || ok;
  }
  return sent;
}
