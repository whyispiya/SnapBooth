# SnapBooth

A Korean photobooth-inspired web app built with Next.js, Tailwind CSS, and Supabase.

## Requirements

- Node.js 20.9+
- npm
- A Supabase project

## 1. Install dependencies

```bash
npm install
```

## 2. Configure Supabase

1. Create a project in the Supabase Dashboard.
2. Open **Project Settings → API** (or the project's Connect panel).
3. Copy the Project URL and publishable key.
4. Copy `.env.example` to `.env.local`.
5. Fill in the values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The publishable key is intended for use in a browser when Row Level Security is correctly configured. Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_` variable or commit it to Git.

## 3. Create the private photo bucket

In Supabase Dashboard → SQL Editor, run the SQL in `supabase/storage-setup.sql`.

The bucket is private. The policies only allow authenticated users to access files inside their own user-ID folder. Authentication is a later milestone, so uploads are intentionally not exposed from the homepage yet.

## 4. Start the app

```bash
npm run dev
```

Open http://localhost:3000.

## Current foundation

- `/` — responsive SnapBooth homepage
- `/booth` — photo booth and strip editor
- `/gallery` — gallery placeholder
- `lib/supabase/client.ts` — browser Supabase client
- `lib/supabase/storage.ts` — private photo-strip upload helper
- `supabase/storage-setup.sql` — private bucket and Row Level Security policies

## Next milestones

1. Camera permission + live preview
2. Countdown + sequential capture + retake
3. Photo-strip composition with Canvas
4. Filters, stickers, text, and frame editor
5. Authentication + Supabase photo uploads + gallery
6. QR sharing and polish

## Photo booth and strip editor

`/` and `/booth` both render `components/booth/PhotoBooth.tsx`. On a secure origin (HTTPS, or `localhost`), enable the camera and press **Take Photos**. The camera moves to a centred capture screen, then the strip editor opens.

- **Frame:** themes, background and border colours, layout, frame style, frame size, spacing, padding, corners, caption.
- **Decorate:** stickers, shapes and text that can be dragged, resized, rotated and deleted.
- **Photos:** reorder, hide, retake, filter and adjust individual photos.
- **Download:** a PNG drawn by the same renderer as the preview (`editor/render.ts`).
- **Live video:** MP4 when the browser supports recording it, otherwise WebM. It is the original recording, without edits or retakes, and not an Apple Live Photo.

Everything happens in the browser. Nothing is uploaded, and edits are lost if the page is reloaded.

| File in `components/booth/` | What it does |
| --- | --- |
| `PhotoBooth.tsx` | Camera, countdown, recording, capture mode |
| `presets.ts` | Themes, colours, fonts, stickers, defaults |
| `editor/StripEditor.tsx` | Editor state and actions |
| `editor/StripPreview.tsx` | Live preview and drag, resize, rotate |
| `editor/layout.ts`, `editor/render.ts` | Strip geometry and drawing |
| `editor/filters.ts` | Photo adjustments (works in Safari) |
