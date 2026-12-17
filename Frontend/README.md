# Fyvora — University Student Freelancing & Essentials Platform

A clean, modular Next.js (App Router + `src/`) + Tailwind CSS frontend application designed for **university students across any campus** using Fyvora's custom palette:

- **Pinky:** `#fbe3e8`
- **Blue Greeny:** `#5cbdb9`
- **Teeny Greeny:** `#ebf6f5`
- **Deep Green:** `#2f7572`

## Quick Start

1. Open a terminal inside the `Frontend` directory (`cd Frontend`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Folder Structure

- `public/images/` — Organized into `categories/`, `banners/`, and `previews/`
- `src/app/` — App Router routes (`/`, `/shop`, `/store/[id]`, `/custom-template/[id]`, `/product/[id]`, `/login`, `/account`, `/preview/[id]`)
- `src/components/` — Modular UI components (`layout/`, `home/`, `store/`, `account/`, `modals/`, `preview/`, `common/`, `loaders/`)
- `src/context/` — Global App Router state (`FyvoraContext.jsx`) for cart, auth, modals, and route helpers
- `src/data/` — Static catalogs, filters, freelancers, reviews, and preview data
- `src/hooks/` — Reusable UI behavior hooks (`useScrolled`, `useEscapeKey`, `useOutsideDismiss`, `useDraggableCart`)
- `src/lib/` — Client storage utilities
- `src/utils/` — Freelancer domain mapping and profile formatting helpers
