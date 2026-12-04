# Kinetix — Gym, Nutrition & Weight-Loss PWA

**Kinetix** is a simple, fast, cloud-synced Progressive Web App (PWA) for everyday weight loss, Indian & global meal tracking, and commercial gym training. Built with React 19, TypeScript, Tailwind CSS v4, and Firebase Firestore, it requires **no Google sign-in or account creation** and deploys cleanly as a static site on **Cloudflare Pages**.

---

## Table of Contents

- [Core Features](#core-features)
- [App Navigation & Views](#app-navigation--views)
- [Design System & Theme](#design-system--theme)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Cloud Sync Architecture (No Login Required)](#cloud-sync-architecture-no-login-required)
- [Getting Started Locally](#getting-started-locally)
- [Testing & Verification](#testing--verification)
- [Deploying to Cloudflare Pages](#deploying-to-cloudflare-pages)
- [PWA & Offline Support](#pwa--offline-support)

---

## Core Features

- **4-Tab Simplified Experience**: Calm, uncluttered layout organized into **Today**, **Food**, **Workouts**, and **Weight**, with responsive desktop navigation and a thumb-zone 4-tab mobile bottom bar.
- **Current Weight & Goal Tracking**:
  - Update your **Current Weight** directly from the **Today** screen, inside the **Your Weight & Daily Goals** dialog, or on the **Weight** tab.
  - Built-in **Mifflin-St Jeor BMR & TDEE calculator** that recommends daily calories and macros based on current weight, goal weight, age, height, sex, activity level, and weekly loss pace.
  - Interactive SVG weight trend chart (`30D` / `90D` / `ALL`) with target goal reference line, `kg` / `lbs` unit toggle, collapsible optional measurements (body fat %, waist cm, notes), and weigh-in history.
- **Comprehensive Indian & Global Food Library (154 Foods)**:
  - **132 Indian staples & meals** across South Indian (*plain dosa, masala dosa, ghee roast, rava dosa, set dosa, ragi dosa, pesarattu, idli, uttapam, pongal, upma, sambar, chutneys*), North Indian (*dal tadka, rajma, chole, paneer bhurji, palak paneer, soya chunks*), **Sprouts & Veg** (*moong sprouts, chana sprouts, mixed sprout chaat, matki usal*), **Chicken, Fish & Egg** (*home-style chicken curry, tandoori chicken, egg bhurji, fish curry, boiled eggs*), **Rice & Roti** (*steamed rice, brown rice, curd rice, sambar rice, biryani, phulka, jowar/bajra/ragi roti, parathas*), and **Snacks & Drinks** (*makhana, roasted chana, buttermilk/chaas, masala chai, lassi*).
  - **22 global fitness staples** (oats, Greek yogurt, whey protein, grilled chicken breast, salmon, sweet potato, etc.).
  - Multi-word search, wrapped category filters, serving size multipliers (`0.5x`, `1x`, `1.5x`, `2x`), and custom food logging.
- **7 Structured Diet Plans (3 Indian + 4 Global)**:
  - Includes Indian High-Protein Cut, South Indian Lean Cut, and Vegetarian Sprouts & Paneer plans alongside High-Protein, Mediterranean, Low-Carb, and Plant-Based plans.
  - One-tap **Use This Plan** (optionally syncs daily calorie and macro targets), one-tap **Log Meal**, and a collapsible **Weekly Grocery List** synced to the cloud.
- **Gym Workouts, Warmups & Embedded YouTube Videos**:
  - **10 equipment-based gym routines** (7 main sessions + 3 gym warmups) spanning **53 exercises** across beginner, intermediate, and advanced levels (barbell, squat rack, dumbbells, cables, machines, Assault Bike, Concept2 Rower, sleds).
  - **29 verified, privacy-enhanced YouTube videos** (`youtube-nocookie.com`) embedded directly in the app — watch routine guides on workout cards, preview individual exercise form videos, or toggle **Watch Form Video** inside the live guided **Workout Player** without leaving the app.
  - **Guided Workout Player** with optional pre-lift warmup toggle, work/rest countdown timer, per-set weight & rep logging, live lifted volume tracking, and automatic calorie burn syncing to your daily summary.
  - **2 Weekly 7-Day Gym Plans** (*Advanced Shred* and *Machines & Dumbbells*) with day-by-day completion checkboxes.
- **Zero-Login Cloud Sync**: Automatically persists all meals, water, weights, completed workouts, workout plan progress, and grocery checklists to Firebase Firestore via a high-entropy device **Sync Key** (`kinetix_*`), transferable across phone and laptop.

---

## App Navigation & Views

| Tab | Purpose | Key Actions |
| --- | --- | --- |
| **Today** | Daily dashboard & quick actions | 7-day date selector, Calorie Ring (Eaten / Burned / Goal) + macros + `+250ml`/`+500ml` water buttons, Today's Gym Workout card (`Start Workout` & `Watch Video`), inline **Current Weight** updater, Today's Meals summary, Dark/Light theme toggle, and `Edit Goals`. |
| **Food** | Unified food logger & diet plans | Switch between **Log Food** (search 154 Indian & global foods, filter chips, serving multiplier, custom food entry, today's log + water) and **Diet Plans** (7 plans, 1-tap activate, 1-tap log meal, collapsible grocery checklist). |
| **Workouts** | Gym routines, warmups & schedule | Switch between **Workouts** (difficulty filter, inline `Watch Video`, expandable exercise list with per-exercise `Form` videos, `Start`), **Warmups**, and **Weekly Plan** (7-day checklist), plus collapsible Completed Sessions log. |
| **Weight** | Body weight progress & history | `kg` / `lbs` switch, Current Weight / Goal Weight / Total Change summary, quick **Log Current Weight** form (with collapsible body fat, waist, and note fields), interactive SVG trend chart, and weigh-in history with delete. |

---

## Design System & Theme

Kinetix uses the **Carbon & Volt Steel** performance palette defined in `src/index.css`:

| Token | Hex | Role |
| --- | --- | --- |
| `carbon-950` | `#111317` | Dark mode primary canvas |
| `carbon-850` | `#1A1E24` | Dark mode elevated cards |
| `carbon-700` | `#2C323B` | Dark mode borders & dividers |
| `volt-400` | `#C6F63B` | Dark mode primary accent & active highlights |
| `volt-800` | `#3F6212` | Light mode high-contrast accent |
| `steel-500` / `steel-400` | `#2D9CDB` / `#38BDF8` | Hydration, timers & goal trend reference |
| `gold-400` | `#F2C94C` | Fat macro & upward delta indicator |

- **Typography**: `Bricolage Grotesque` (display headings), `DM Sans` (body UI), and `JetBrains Mono` with `tabular-nums` (calories, weights, timers, and macros).
- **Hidden Scrollbars**: Scrollbars are hidden globally across all viewports (`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`) while preserving smooth scrolling.
- **Dark & Light Modes**: Persisted in `localStorage` via `useTheme` (`dark` by default) and toggleable from the header, footer, or Goals modal.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react` icons
- **Database & Cloud Sync**: Firebase Firestore (`firebase` v13 client SDK) with strict schema-validated security rules (`firestore.rules`)
- **PWA**: `vite-plugin-pwa` with Workbox precaching and runtime Google Fonts caching
- **Testing**: Node's built-in test runner (`node:test`) executed via `tsx` + TypeScript strict checking (`tsc --noEmit`)

---

## Project Structure

```text
.
├── index.html                        # App entry HTML, fonts, PWA meta tags
├── vite.config.ts                    # Vite + Tailwind v4 + VitePWA manifest & Workbox config
├── firebase-blueprint.json           # Firestore entity & collection schema definitions
├── firestore.rules                   # Firestore security & payload validation rules
├── firestore.rules.test.ts           # Firestore security rules test suite
├── public/                           # PWA icons (SVG, 192px, 512px, maskable, apple-touch-icon)
└── src/
    ├── main.tsx                      # React root & ErrorBoundary mount
    ├── App.tsx                       # 4-tab shell (Today, Food, Workouts, Weight) & modals
    ├── index.css                     # Carbon & Volt Steel palette + global hidden scrollbars
    ├── firebase.ts                   # Firebase app & Firestore database initialization
    ├── types/
    │   └── fitness.ts                # Core TypeScript domain models
    ├── data/
    │   ├── indianFoods.ts            # 132 Indian foods & 3 Indian diet plans
    │   └── seedData.ts               # Combined 154-food catalog, 7 diet plans, 10 gym routines, 2 weekly plans
    ├── hooks/
    │   ├── useFitnessStore.ts        # Real-time Firestore state sync & CRUD actions
    │   ├── useTheme.ts               # Dark/light mode state & persistence
    │   ├── usePWAInstall.ts          # Native install prompt & iOS install guidance
    │   └── useOnlineStatus.ts        # Online/offline connectivity listener
    ├── utils/
    │   ├── fitnessMath.ts            # BMR, TDEE, BMI, weight analytics, daily summaries, validators
    │   ├── fitnessMath.test.ts       # Unit tests for fitness & nutrition calculations
    │   ├── foodSearch.ts             # Multi-word search & category filter logic
    │   ├── foodSearch.test.ts        # Unit tests for Indian/global food search & catalog integrity
    │   ├── youtube.ts                # 29 verified YouTube workout/exercise video mappings & safe embed helpers
    │   ├── youtube.test.ts           # Unit tests verifying embed URL safety & 100% routine/exercise coverage
    │   └── firestoreSanitizers.ts    # Profile Sync Key validation & Firestore document sanitizers
    └── components/
        ├── OverviewView.tsx          # Today dashboard (calories, water, workout hero, quick weight, meals)
        ├── FoodView.tsx              # Unified Log Food + Diet Plans view
        ├── WorkoutsView.tsx          # Workouts, Warmups, Weekly Plan & YouTube video previews
        ├── WorkoutPlayerModal.tsx    # Guided gym session player with timer, set logger & form videos
        ├── WeightView.tsx            # Current weight logger, SVG trend chart & history
        ├── GoalsModal.tsx            # Current/goal weight, TDEE calculator, theme & Sync Key manager
        ├── YouTubeEmbed.tsx          # Privacy-enhanced 16:9 YouTube player with fallback link
        ├── PWAInstallButton.tsx      # Install App button for supported browsers & iOS
        ├── OfflineIndicator.tsx      # Subtle offline status banner
        ├── SafeImage.tsx             # Resilient image component with graceful fallback
        └── ErrorBoundary.tsx         # Top-level React error boundary
```

---

## Cloud Sync Architecture (No Login Required)

Kinetix does not require Google Sign-In or email registration:

1. On first launch, `useFitnessStore` generates a high-entropy **Sync Key** (e.g. `kinetix_<random-token>`) and stores it in `localStorage`.
2. All user records live in Firestore under `/profiles/{profileId}` and its subcollections:
   - `/profiles/{profileId}` — profile settings, targets, active diet & workout plans
   - `/profiles/{profileId}/meals/{mealId}` — logged meals and macros
   - `/profiles/{profileId}/waterLogs/{logId}` — hydration entries
   - `/profiles/{profileId}/weights/{weightId}` — weigh-ins and optional body composition
   - `/profiles/{profileId}/workouts/{workoutId}` — completed gym sessions and lifted volume
   - `/profiles/{profileId}/planDays/{planDayId}` — completed weekly workout plan days
   - `/profiles/{profileId}/groceryChecks/{groceryId}` — checked grocery items
3. To sync your data to another phone or laptop, open **Edit Goals → Sync data to another phone or laptop**, copy your **Sync Key**, and paste it on the second device.
4. `firestore.rules` enforces strict document field validation, value bounds, and blocks public collection listing on `/profiles`.

---

## Getting Started Locally

### Prerequisites
- Node.js 20+ (or Bun)
- A configured `firebase-applet-config.json` in the project root pointing to your Firebase project and Firestore database

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build optimized static production bundle + PWA service worker into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run strict TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Remove build output (`dist/`) |

---

## Testing & Verification

Run the pure-logic unit test suite covering nutrition/weight math, Indian & global food search, and YouTube embed URL validation:

```bash
find src -name '*.test.ts' -print0 | xargs -0 -r npx tsx --test
```

Run TypeScript type-checking and a production build check:

```bash
npm run lint && npm run build
```

---

## Deploying to Cloudflare Pages

Because Kinetix is a 100% static client-side SPA communicating directly with Firebase Firestore and embedding privacy-enhanced YouTube players, no backend server is required:

1. Push your repository to GitHub or GitLab.
2. In the **Cloudflare Dashboard**, go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node.js version**: `20` (via `NODE_VERSION=20` environment variable if needed)
4. Deploy. Ensure your Firebase project's Firestore rules are deployed (`firestore.rules`) and `firebase-applet-config.json` points to your Firestore database.

---

## PWA & Offline Support

- Configured via `vite-plugin-pwa` with `registerType: 'autoUpdate'` and `display: 'standalone'`.
- Precaches app shell assets (`js`, `css`, `html`, `svg`, `png`, `jpg`, fonts) and caches Google Fonts via a `CacheFirst` Workbox strategy.
- Displays a subtle **OfflineIndicator** when connectivity drops and provides an in-app **Install** button (`PWAInstallButton`) when the browser fires `beforeinstallprompt` (plus iOS Add-to-Home-Screen guidance).
