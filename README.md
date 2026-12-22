# Sealed Santa

A Secret Santa website where nobody can peek, not even the organizer.

The organizer writes the guest list and creates a room. Everyone joins with the
link, a QR code or the 8-character room code, locks their name with a PIN, and
opens a wax-sealed envelope to see who they're shopping for.

## Features

- **Rooms**: share a link, a QR code or a room code like `K7QM-9XPT`. Guests can
  be added before or after the draw.
- **A fair, unpredictable draw**: the server shuffles with Node's cryptographic
  random generator (`crypto.randomInt`, the same source used for passwords) and
  samples uniformly from every valid assignment.
- **No repeats**: a redraw never repeats the previous pairs when another option
  exists, and a new room with the same people avoids the last rooms' pairs too
  (remembered only as keyed hashes, never as names).
- **Keep-apart rules**: couples or housemates who shouldn't draw each other, or
  "one big circle" mode.
- **Late changes**: add or remove someone after the draw and only one envelope
  changes, or redraw everyone.
- **Dates**: gift swap, end date and an optional automatic draw, with countdowns
  and an "Add to calendar" file.
- **Wishlists** only your Secret Santa can read, and a **gift tracker** (bought,
  wrapped, handed over) your giftee sees without your name.
- **Anonymous Santa mail** between each Santa and their giftee.
- **The big reveal**: guess your Santa, then see every pair, who guessed right,
  and check in your browser that the draw was never changed.

## How the draw stays honest

When the draw is sealed, the server publishes a fingerprint: the SHA-256 of the
pairs plus a secret salt. The salt is only revealed at the end, so the pairs
can't be worked out early, and anyone can recompute the fingerprint afterwards
to prove nothing was swapped. The organizer never sees the pairs; their link
only manages the room.

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Motion, Upstash Redis,
Zod, Vitest.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Redis settings, rooms are kept in memory.

```bash
npm test        # draw engine tests
npm run lint
npm run build
```

## Deploy on Vercel

1. Import the repository in Vercel.
2. Add **Upstash for Redis** from the Vercel Marketplace and connect it to the
   project (this sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`).
3. Add `SANTA_SECRET` (a long random string) for Production and Preview.
4. Push to `main` to deploy.

See `.env.example` for every setting.
