# FoodHealth Scanner — Screen-by-Screen Design Specification

**Design System:** Minimal, bold, health-focused. Rounded corners, generous whitespace, color-coded feedback.
**Version:** 2.0 — Grok-powered AI analysis, two-tier results, most-scanned products on landing

**Color Palette:**

| Token | Hex | Usage |
|---|---|---|
| `--green` | `#22C55E` | Good (rating 4–5) |
| `--yellow` | `#EAB308` | Moderate (rating 2.5–3.5) |
| `--red` | `#EF4444` | Poor (rating 0–2) |
| `--bg` | `#FAFAFA` | Light background |
| `--bg-dark` | `#0F0F0F` | Dark background |
| `--surface` | `#FFFFFF` | Cards (light) |
| `--surface-dark` | `#1A1A1A` | Cards (dark) |
| `--text-primary` | `#171717` | Light mode text |
| `--text-secondary` | `#737373` | Subtle text |
| `--accent` | `#3B82F6` | Buttons, links |
| `--grok-accent` | `#6B3FA0` | Purple accent for AI-powered badge |

---

## Screen 1: Home / Landing

**Route:** `/`
**Purpose:** The main hub — two large action buttons (Scan / Upload) + trending products section.

```
┌─────────────────────────────────────────┐
│  ●  ○  ────────────── [  ⚙️  ] [📖]   │  ← Settings + History icons top-right
│                                         │
│           🥗 FoodHealth                  │  ← App logo / wordmark (24px bold)
│           AI Food Analyzer              │  ← Tagline (14px, secondary)
│                                         │
│  ┌──────────────────────────────────┐  │
│  │                                  │  │
│  │      📷  Scan with Camera       │  │  ← Primary CTA (large pill, accent bg)
│  │                                  │  │     Icon + label, full-width
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │                                  │  │
│  │     🖼️  Upload from Gallery     │  │  ← Secondary CTA (outlined style)
│  │                                  │  │     Icon + label, full-width
│  └──────────────────────────────────┘  │
│                                         │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│  │      🤖  Powered by Grok AI     │  │  ← Subtle badge (centered, small text)
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
│                                         │
│  ─────────────────────────────────────  │  ← Section divider
│                                         │
│  🔥  Most Scanned                      │  ← Section header (bold, 18px)
│                                         │
│  ┌────┐ ┌────┐ ┌────┐                  │
│  │    │ │    │ │    │                   │
│  │ 🥣 │ │ 🍪 │ │ 🥤 │                  │  ← Product thumbnail circles (60px)
│  │    │ │    │ │    │                   │
│  │Oats│ │Cook│ │Milk│                   │  ← Product name (12px)
│  │★★★★│ │★★☆│ │★★★│                   │  ← Rating stars (small, 10px)
│  │ 12x│ │ 8x │ │ 5x │                  │  ← Scan count badge
│  └────┘ └────┘ └────┘                  │
│  ┌────┐ ┌────┐ ┌────┐                  │
│  │    │ │    │ │    │                   │
│  │ 🍞 │ │ 🧀 │ │ 🥫 │                  │  ← Row 2 (if ≥4 products)
│  │Brea│ │Chee│ │Soup│                   │
│  │★★★│ │★★★│ │★★☆│                   │
│  │ 4x │ │ 3x │ │ 2x │                  │
│  └────┘ └────┘ └────┘                  │
│                                         │
│  (if < 2 scanned)                       │
│  ┌──────────────────────────────────┐  │
│  │   Scan your first product to    │  │  ← Empty state for Most Scanned
│  │   see it appear here!           │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**Components:**
- `AppHeader` — Logo + Settings/History icon buttons top-right
- `ScanButton` — Large full-width pill with camera icon, gradient accent background, onPress → navigate to `/camera`
- `UploadButton` — Large full-width outlined button with gallery icon, onPress → open expo-image-picker directly, then navigate to loading/result
- `GrokBadge` — Small centered text "🤖 Powered by Grok AI" in purple/italic
- `MostScannedSection` — Horizontal scrollable row (or 3×2 grid) of product circles
- `MostScannedCard` — Circular thumbnail, name, star rating, scan count badge
- `EmptyScannedState` — Centered message for first-time users

**States:**
| State | Behavior |
|---|---|
| **Initial (no history)** | Empty state in Most Scanned: "Scan your first product to see it appear here!" |
| **Has scans** | Show up to 6 most-scanned products in 2 rows of 3 |
| **Scan count tie** | Sort by most recent scan timestamp |

---

## Screen 2: Camera Capture

**Route:** `/camera`
**Purpose:** Live camera with a frame guide for photographing ingredient lists.

```
┌─────────────────────────────────────────┐
│  ←  Back                       Skip 📷 │  ← Header: back, "Skip to upload"
│                                         │
│  ┌───────────────────────────────────┐  │
│  │                                   │  │
│  │        [Camera Viewfinder]        │  │  ← Full-screen camera preview
│  │                                   │  │
│  │     ┌─────────────────────┐       │  │
│  │     │   Frame the full    │       │  │  ← Rounded rectangle guide overlay
│  │     │  ingredient list    │       │  │     (solid white border, 2px)
│  │     │   within this box   │       │  │
│  │     └─────────────────────┘       │  │
│  │                                   │  │
│  │      📷  Tap to Capture           │  │  ← Hint text below guide
│  │                                   │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  ○  ○  ○  [●]  ○  ○  ○         │  │  ← Capture button (large circle, center)
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  🖼️  or choose from gallery    │  │  ← Text link to gallery picker
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**Components:**
- `CameraView` — Expo Camera, 4:3 crop for ingredient list
- `IngredientFrameOverlay` — Rounded rectangle guide positioned in upper 60% of frame
- `CaptureButton` — Large solid white circle with inner ring animation
- `GalleryLink` — "or choose from gallery" text link
- `FlashToggle` — Small icon top-left corner

**Flow:**
1. User taps capture → image captured
2. Image compressed via `expo-image-manipulator` (1200px max, 80% quality)
3. Navigate to loading screen `/analyzing` with the image

---

## Screen 3: Analyzing (Loading)

**Route:** `/analyzing`
**Purpose:** Show progress while Grok processes the image.

```
┌─────────────────────────────────────────┐
│                                         │
│                                         │
│           🔬  Analyzing...              │  ← Pulsing icon
│                                         │
│     ┌──────────────────────────┐        │
│     │                          │        │
│     │   [Image Preview]        │        │  ← Small preview of submitted photo
│     │   (thumbnail)            │        │     (rounded, 120px)
│     │                          │        │
│     └──────────────────────────┘        │
│                                         │
│     Scanning ingredients with Grok AI   │  ← Status text (with animated dots)
│                                         │
│     ━━━━━━○━━━━━━━━━━━━━━━━━━           │  ← Indeterminate progress bar
│                                         │
│     This usually takes 3-5 seconds      │  ← Hint text
│                                         │
│  [  Cancel  ]                           │  ← Cancel button (returns to home)
│                                         │
└─────────────────────────────────────────┘
```

---

## Screen 4: Result — Basic Rating & Info

**Route:** `/result/:id`
**Purpose:** The default result view — quick, scannable, no overload. Tap "More Info" for the deep dive.

```
┌─────────────────────────────────────────┐
│  ←  Result                    [📤 Share]│  ← Header with back + share
│                                         │
│  ┌──────────────────────────────────┐  │
│  │                                  │  │
│  │     [Product Photo Thumbnail]    │  │  ← 140px rounded image
│  │                                  │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │    ★★★★☆   4.0 / 5             │  │  ← BIG rating (40px stars, colored)
│  │         🟢 Good                 │  │  ← Label: Excellent / Good / Fair / Poor
│  │                                  │  │     (colored pill badge)
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  Organic rolled oats with a      │  │  ← 2-line AI summary
│  │  touch of sea salt.              │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  ✅  Key Positives               │  │  ← Section
│  │  • High in fiber (10g/100g)     │  │
│  │  • No artificial additives      │  │  ← Max 3 items, green bullets
│  │  • Low in sugar (2.1g)          │  │
│  │                                  │  │
│  │  ⚠️  Key Concerns               │  │
│  │  • Contains added salt          │  │  ← Max 3 items, yellow/red bullets
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  [🟢 NutriScore A] [🟢 NOVA 1]  │  │  ← Badges row
│  └──────────────────────────────────┘  │
│                                         │
│  ─────────────────────────────────────  │  ← Dotted divider
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  📖  More Info                   │  │  ← CTA button (semi-transparent)
│  │  See full ingredient analysis,  │  │     Navigates to `/result/:id/detail`
│  │  nutrition table, and scoring   │  │
│  │  breakdown.                      │  │
│  │                                  │  │
│  │  ┌──────────────────────────┐   │  │
│  │  │  →  Show Full Analysis  │   │  │
│  │  └──────────────────────────┘   │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**Components:**
- `RatingHero` — Large star rating with color-coded label pill
- `SummaryText` — 2-line AI-generated summary
- `KeyPositives` — Green-bulleted list (max 3)
- `KeyConcerns` — Yellow/red-bulleted list (max 3)
- `BadgeRow` — NutriScore + NOVA pills
- `MoreInfoButton` — Semi-transparent card leading to detail screen

**States:**
| State | Behavior |
|---|---|
| **Loading** | (Already handled on `/analyzing` screen) |
| **Success** | Show all sections as above |
| **Grok error** | "Could not analyze this image. [Try Again] [Manual Entry]" |
| **Low confidence** | Banner: "Grok has low confidence in this analysis. Ingredients may be unclear." |

---

## Screen 5: Result — More Info (Full Detail)

**Route:** `/result/:id/detail`
**Purpose:** The full deep-dive for users who want every detail.

```
┌─────────────────────────────────────────┐
│  ←  Full Analysis              [📤]    │  ← Header
│                                         │
│  (sticky summary bar — optional)        │
│  ┌──────────────────────────────────┐  │
│  │  ★★★★☆  4.0  🟢 Good           │  │  ← Mini rating bar (stickied on scroll)
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  Score Breakdown                 │  │
│  │                                  │  │
│  │  NutriScore         A  ━━━━━━●━ │  │  ← Progress bars for each factor
│  │  Processing (NOVA) 1  ━━━━━━●━ │  │     (same as PRD v1)
│  │  Sugar           2.1g ━━●━━━━━━━ │  │
│  │  Additives         0  ━━━━━━━━● │  │
│  │  Fat Quality    Good  ━━━━━━●━ │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  All Ingredients                 │  │  ← Section header
│  │                                  │  │
│  │  🟢 Whole Grain Oats            │  │  ← Color-coded list
│  │     Rich in soluble fiber...    │  │     (each with explanation line)
│  │  🟡 Sea Salt                    │  │
│  │     Adds sodium, but amount     │  │
│  │     is minimal per serving.     │  │
│  │  🟢 Calcium Carbonate           │  │
│  │     Added for calcium           │  │
│  │     fortification.              │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  Estimated Nutrition (per 100g) │  │  ← Section
│  │  ┌──────────┬─────────┐        │  │
│  │  │ Energy   │ 1,670kJ │        │  │  ← Two-column layout
│  │  │ Protein  │ 12.5g   │        │  │
│  │  │ Carbs    │ 66.3g   │        │  │
│  │  │ Fat      │ 6.2g    │        │  │
│  │  │ Fiber    │ 10.1g   │        │  │
│  │  │ Sodium   │ 0.03g   │        │  │
│  │  └──────────┴─────────┘        │  │
│  │  ⚠️  AI-estimated values      │  │  ← Disclaimer
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  Comparison                      │  │
│  │  ┌──────────────────────────┐   │  │
│  │  │  + Compare with another │   │  │  ← Button (navigates to compare)
│  │  └──────────────────────────┘   │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │  📖  How We Calculate Ratings  ▸ │  │  ← Methodology link
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

---

## Screen 6: History

**Route:** `/history`
**Purpose:** Previously analyzed products, grouped by date.

```
┌─────────────────────────────────────────┐
│  Scan History                   🗑️     │  ← Header with clear all
│                                         │
│  Today                                 │  ← Date group header
│  ┌────────────────────────────────────┐ │
│  │  [img]  Organic Oats        ★★★★☆│ │  ← History card
│  │         2:30 PM  │  Grok AI       │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │  [img]  Chocolate Milk     ★★☆☆☆│ │
│  │         11:15 AM │ Grok AI       │ │
│  └────────────────────────────────────┘ │
│                                         │
│  Yesterday                              │
│  ┌────────────────────────────────────┐ │
│  │  [img]  Potato Chips       ★☆☆☆☆│ │
│  │         8:00 PM  │ Grok AI       │ │
│  └────────────────────────────────────┘ │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │     No more scans to show       │  │  ← Footer when list done
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**Empty State:**
```
┌─────────────────────────────────────────┐
│                                         │
│        📷                              │
│                                         │
│    No scans yet                        │
│                                         │
│    Scan your first product to see       │
│    it appear here.                      │
│                                         │
│    ┌──────────────────────────┐        │
│    │  📷  Scan a Product     │        │
│    └──────────────────────────┘        │
│                                         │
└─────────────────────────────────────────┘
```

---

## Screen 7: Compare (Phase 2)

**Route:** `/compare?ids=...`
**Purpose:** Side-by-side comparison of two analyzed products.

```
┌─────────────────────────────────────────────┐
│  ←  Compare                     + Add       │
│                                             │
│  ┌──────────────┐  ┌──────────────┐        │
│  │              │  │              │        │
│  │ [Product A]  │  │ [Product B]  │        │  ← Product images
│  │              │  │              │        │
│  │ ★★★★☆ 4.5   │  │ ★★☆☆☆ 2.0   │        │  ← Ratings
│  │ NutriScore A │  │ NutriScore D │        │  ← Badges
│  └──────────────┘  └──────────────┘        │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │  Factor           A       B   Winner│   │  ← Comparison table
│  ├─────────────────────────────────────┤   │
│  │  Rating        4.5     2.0    🏆 A │   │
│  │  NutriScore       A       D    🏆 A │   │
│  │  NOVA              1       4    🏆 A │   │
│  │  Sugar/100g    2.1g   35.0g   🏆 A │   │
│  │  Additives         0       5    🏆 A │   │
│  │  Fiber/100g   10.1g    0.5g   🏆 A │   │
│  │  Overall      ★★★★☆   ★★☆☆☆  🏆 A │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

---

## Screen 8: Settings

**Route:** `/settings`
**Purpose:** App preferences, about, and methodology.

```
┌─────────────────────────────────────────┐
│  Settings                       ←       │
│                                         │
│  Appearance                             │
│  ┌──────────────────────────────────┐  │
│  │  🌙  Dark Mode           ⚪───○  │  │  ← Toggle
│  └──────────────────────────────────┘  │
│                                         │
│  Analysis                               │
│  ┌──────────────────────────────────┐  │
│  │  🤖  AI Model: Grok 3 Beta     ▸ │  │  ← Info row
│  └──────────────────────────────────┘  │
│                                         │
│  Data                                   │
│  ┌──────────────────────────────────┐  │
│  │  💾  Clear scan history        ▸  │  │  ← Destructive action
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  📦  Cache size: 2.3 MB         │  │  ← Info row
│  └──────────────────────────────────┘  │
│                                         │
│  About                                  │
│  ┌──────────────────────────────────┐  │
│  │  📖  How rating works          ▸  │  │  ← Methodology modal
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  🤖  xAI Grok API              ▸  │  │  ← Link to xAI
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  ℹ️  Version 2.0.0              │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

---

## Screen 9: Methodology Modal

**Route:** Modal overlay
**Purpose:** Explain how Grok AI rates products.

```
┌──────────────────────────────────────────┐
│  ┌────────────────────────────────────┐  │
│  │  📖  How We Calculate Ratings     │  │
│  │                                    │  │
│  │  Each product is analyzed by       │  │
│  │  Grok AI (xAI) which examines:    │  │
│  │                                    │  │
│  │  • Ingredient list from your photo │  │
│  │  • Nutritional profile            │  │
│  │  • Processing level               │  │
│  │  • Additives and preservatives    │  │
│  │  • Overall health impact          │  │
│  │                                    │  │
│  │  Rating scale:                    │  │
│  │  ★★★★★  Excellent (4.5–5)        │  │
│  │  ★★★★☆  Good     (3.5–4)         │  │
│  │  ★★★☆☆  Fair     (2–3)           │  │
│  │  ★★☆☆☆  Poor     (0–1.5)         │  │
│  │                                    │  │
│  │  Powered by Grok 3 Beta via        │  │
│  │  xAI API. All analysis is done     │  │
│  │  in real-time on each scan.        │  │
│  │                                    │  │
│  │  [  Got it  ]                     │  │  ← Dismiss button
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

---

## Navigation Map

```
                    ┌──────────────┐
                    │    Home      │ (Scan / Upload buttons + Most Scanned)
                    └──┬───────┬───┘
                       │       │
               ┌───────┘       └───────┐
               ▼                       ▼
        ┌──────────┐           ┌──────────┐
        │  Camera  │           │(Upload)  │──→ opens ImagePicker directly
        └────┬─────┘           └──────────┘
             │ capture photo
             ▼
        ┌──────────┐
        │Analyzing │ (loading screen)
        └────┬─────┘
             │ Grok returns
             ▼
        ┌──────────┐
        │  Result  │ (Basic: rating + summary)
        └────┬─────┘
             │ tap "More Info"
             ▼
        ┌──────────┐
        │  Detail  │ (Full ingredient breakdown)
        └──────────┘

    Bottom bar (future): Home | History
```

---

## Shared Components (Design System)

### RatingStars
- 5 star icons, filled/half-filled/empty based on score
- Color: `--green` for ≥3.5, `--yellow` for 2–3.4, `--red` for <2
- Sizes: `lg` (40px on Result), `sm` (12px on Most Scanned cards)

### GrokBage
- Small pill with 🤖 icon + "Grok AI"
- Purple tint (`--grok-accent`), 14px, shown on result screens

### ActionCard (Scan/Upload buttons)
- Full-width, 56px height, rounded-2xl (16px)
- Primary: gradient background (`--accent` → darker), white text
- Secondary: white bg, `--accent` border + text

### MostScannedCard
- 72×72px circle with product thumbnail (or placeholder icon)
- Below: product name (12px, truncate after 8 chars)
- Below: star rating (10px)
- Badge: pill with scan count ("12x")
- Taps → navigate to cached result for that product

### IngredientItem
- Row: colored dot (12px) + ingredient name (16px) + explanation (12px, secondary)
- Dot: `--green` / `--yellow` / `--red`

### ScoreBar
- Horizontal track (full width) with filled segment
- Empty portion in light gray
- Dot at the current value position
- Color fills in green/yellow/red based on the factor score

### SectionCard
- White rounded card with 12px padding, 8px bottom margin
- Shadow: subtle (light mode) or border (dark mode)

### NutriScoreBadge
- Pill shape with letter A–E
- Background color: A=green, B=light-green, C=yellow, D=orange, E=red

### NOVABadge
- Pill shape with number 1–4
- Label: "1 - Unprocessed" / "2 - Processed ingredients" / "3 - Processed" / "4 - Ultra-processed"
- Color gradient from green (1) to red (4)
