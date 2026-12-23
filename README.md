# Apartments Dekanić — Website

A luxury vacation rental website for Apartments Dekanić, Baška, Island Krk, Croatia.
Built with Next.js 15, Tailwind CSS, and deployed free on Vercel.

---

## 🚀 Quick Start (20 minutes to live)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Open this folder in Terminal
```bash
cd dekanic-site
npm install
npm run dev
```
Open http://localhost:3000 — your site is running locally.

### Step 3 — Set up email (pick one)

**Option A: Resend (recommended — free 3,000 emails/month)**
1. Go to https://resend.com → Sign up (free)
2. Create an API key
3. Create a file called `.env.local` in this folder:
```
RESEND_API_KEY=re_your_key_here
```

**Option B: Formspree (simplest — free 50/month)**
1. Go to https://formspree.io → Create new form
2. Copy your form ID
3. Create `.env.local`:
```
FORMSPREE_ID=your_form_id
```

### Step 4 — Push to GitHub
1. Create account at https://github.com
2. Create a new repository called `dekanic-apartments`
3. Run in Terminal:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dekanic-apartments.git
git push -u origin main
```

### Step 5 — Deploy to Vercel (free)
1. Go to https://vercel.com → Sign up with GitHub
2. Click "Add New Project" → Import your GitHub repo
3. In "Environment Variables" → add RESEND_API_KEY (or FORMSPREE_ID)
4. Click Deploy → Done! ✅

Your site is live at: https://dekanic-apartments.vercel.app

---

## 📝 How to Edit Your Content

### Change apartment names, descriptions, guests, rooms
Edit: `data/apartments.json`

Fields you'll fill in:
- `name` — apartment name (currently "Apartment 1" etc.)
- `tagline` — short subtitle under the name
- `description` — full description text
- `maxGuests` — max number of guests (e.g. 4)
- `bedrooms` — number of bedrooms (e.g. 2)
- `bathrooms` — number of bathrooms (e.g. 1)
- `sizeSqm` — size in square meters (e.g. 55)
- `features.balcony` — true or false
- `features.seaView` — true or false
- `features.parking` — true or false
- `amenities` — list of amenity keys (e.g. ["wifi","ac","kitchen","tv"])

Available amenity keys: wifi, ac, kitchen, tv, washer, dishwasher, coffee, bbq, pool, parking, petFriendly, beachTowels, beachAccess, terrace, seaView

### Add your photos
Use the admin panel: Apartments → Photos, and Site → Hero. Photos are uploaded to Cloudinary
and resized for each screen automatically. The first photo of an apartment is its cover.

An apartment appears in full on the homepage once it has at least one photo and a number of
guests or bedrooms. Until then it is listed with "Photos and details on request".
Setup texts such as "Your tagline here" and the stock photos are never shown to visitors.

### Guest reviews
Google reviews load automatically when `GOOGLE_PLACES_API_KEY` is set. Reviews from Airbnb,
Booking.com and direct guests are added in the admin panel. Only add real ones.

---

## 🗂 Project Structure

```
app/[locale]/            Public pages, one version per language
app/admin/               Admin panel
app/api/                 Booking requests, calendar, weather, reviews, admin
components/              Page sections, gallery and booking request form
lib/loadData.ts          Reads and saves the content (Vercel Blob, or data/ locally)
lib/publicData.ts        The ONLY fields visitors may receive. Guests stay private.
lib/auth.ts              Signed admin session
lib/booking.ts           Booking validation shared by form and server
messages/                Interface text in 10 languages
data/apartments.json     Starting content for local development
```

Check a change with `npm run typecheck` and `npm run build`.

---

## 📨 How a Booking Request Works

1. The guest picks dates. Booked nights come from the Airbnb and Booking.com calendar links
   saved in the admin panel, refreshed about every 30 minutes.
2. The server checks the dates again, then emails the request and records it in the CRM tab.
3. The guest sees a confirmation only if the email was accepted. Otherwise the form offers to
   send the same request by WhatsApp or email.

It is a request, not an instant booking. If a calendar cannot be read, the guest and the email
both say that the dates still need checking.

---

## 🌐 Adding a Custom Domain (optional, ~€10/year)

1. Buy a domain at Namecheap, Cloudflare, or GoDaddy
2. In Vercel: Settings → Domains → Add domain
3. Follow Vercel's DNS instructions (takes ~5 minutes)
4. When the domain works, set `NEXT_PUBLIC_SITE_URL` to it in Vercel and redeploy

---

## 💬 Support

Contact the developer or refer to:
- Next.js docs: https://nextjs.org/docs
- Vercel docs: https://vercel.com/docs
- Tailwind CSS: https://tailwindcss.com/docs

---

## 🔐 Admin Panel

Access your admin panel at: `http://localhost:3000/admin`

When deployed: `https://your-site.vercel.app/admin`

### Setup
Add these to `.env.local`, and to the Environment Variables in Vercel:
```
ADMIN_PASSWORD=choose_a_long_password
ADMIN_SESSION_SECRET=any_long_random_string
```
Changing either one signs everyone out. Never commit real keys: this repository is public.

### What you can manage in the admin panel
- **Property info** — name, address, phone, email, WhatsApp
- **Map location** — GPS coordinates
- **Booking rules** — minimum stay nights, instant vs manual approval
- **Per apartment:**
  - Name, tagline, description
  - Guests, bedrooms, bathrooms, size
  - Features (sea view, balcony, parking)
  - Amenities (Wi-Fi, AC, kitchen, etc.) — click to toggle
  - Photos — list your image paths
  - iCal sync URLs — Airbnb + Booking.com calendar sync
