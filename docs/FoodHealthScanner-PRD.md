# Product Requirements Document: FoodHealth Scanner

**Version:** 2.0
**Platform:** iOS & Android (React Native / Expo)
**Stack Philosophy:** Free-tier AI (Grok), free hosting, zero subscription costs

---

## 1. Executive Summary

FoodHealth Scanner lets users **photograph or upload** any food product's ingredient list and receive an AI-powered **health rating out of 5** with a plain-language explanation. It uses **Grok (xAI)** to analyze ingredient images in real time — no manual data entry, no database lookups. The app also shows **most-scanned products** on the landing page and offers a two-tier result: a quick **Basic Rating & Info** summary, plus an expandable **More Info** section for users who want the full breakdown.

---

## 2. Goals

| Goal | Description |
|---|---|
| **Instant AI rating** | Photo → rating in <5 seconds via Grok |
| **Two input modes** | Live camera scan OR upload from gallery |
| **Two-tier results** | Basic summary by default; deep-dive on demand |
| **Community-driven** | Most-scanned products shown on landing page |
| **Zero infra cost** | Grok free tier + local-only storage |

---

## 3. Target Audience

- Health-conscious shoppers aged 18–45
- People with dietary restrictions (allergens, low-sugar, low-sodium)
- Parents checking kids' snacks
- No technical skills required

---

## 4. User Stories

| ID | Story | Priority |
|---|---|---|
| US1 | As a user, I want to **photograph an ingredient list** and get a health rating out of 5 | P0 |
| US2 | As a user, I want to **upload a photo from my gallery** if I already have one | P0 |
| US3 | As a user, I want to see a **simple rating & summary first** without information overload | P0 |
| US4 | As a user, I want to tap **"More Info"** to see the detailed breakdown | P1 |
| US5 | As a user, I want to see **popular products** that others have scanned on the home page | P1 |
| US6 | As a user, I want to see why the rating was given in plain language | P1 |
| US7 | As a user, I want to view my **scan history** (local only) | P2 |
| US8 | As a user, I want **dark mode** | P2 |
| US9 | As a user, I want to **compare two products** side-by-side | P2 |

---

## 5. Functional Requirements

### FR1: Ingredient Photo Capture
- **Two entry points** on the home screen:
  - **"Scan with Camera"** — Opens live camera with a frame guide for ingredient list
  - **"Upload from Gallery"** — Opens device photo picker (Expo ImagePicker)
- Support cropping/rotation before submission

### FR2: AI Analysis via Grok
- Captured/selected image is sent to **xAI Grok API** for analysis
- Prompt engineering: Instruct Grok to extract ingredients from the image and return a structured response:

```json
{
  "product_name": "Detected product name or 'Unknown'",
  "rating": 4.0,
  "rating_label": "Good",
  "summary": "This product is mostly whole-grain oats with minimal additives...",
  "nutri_score": "A",
  "nova_level": 1,
  "key_concerns": [],
  "key_positives": ["High fiber", "Low sugar", "No artificial additives"],
  "ingredients": [
    { "name": "Whole Grain Oats", "concern": "good", "explanation": "Rich in beta-glucan fiber..." },
    { "name": "Sea Salt", "concern": "moderate", "explanation": "Adds sodium but amount is minimal..." }
  ],
  "nutrition_estimate": {
    "energy_kj": 1670,
    "protein_g": 12.5,
    "carbs_g": 66.3,
    "fat_g": 6.2,
    "fiber_g": 10.1,
    "sodium_g": 0.03
  }
}
```

- Response cached locally to avoid re-analyzing the same product
- Grok free tier (xAI): rate-limited but sufficient for personal use

### FR3: Two-Tier Result Display

**Basic Rating & Info** (default view):
- Rating out of 5 with star visualization
- Color-coded label: Excellent (4.5–5) / Good (3.5–4) / Fair (2–3) / Poor (0–1.5)
- One-line summary of what the product is
- Key positives and key concerns (max 3 each)
- NutriScore + NOVA badges

**More Info** (expandable/tappable):
- Full ingredient-by-ingredient analysis with color coding
- Estimated nutrition table
- Score breakdown by factor
- Product name (if detected)
- Share button for results

### FR4: Most Scanned Products (Landing Page)
- Section on home screen below the action buttons
- Shows products sorted by local scan frequency (count stored in AsyncStorage)
- Each item: product thumbnail (from first scan), name, average rating, scan count badge
- Max 6 items shown
- Tapping navigates to that product's result (from cache)

### FR5: Scan History
- Persisted locally with `AsyncStorage` or `expo-sqlite`
- Each entry: timestamp, image URI (optional, stored locally), Grok response, rating
- Last 100 scans stored
- Grouped by date ("Today", "Yesterday", "June 15, 2026")

### FR6: Product Search (Future)
- Text-based search across previously scanned products
- No external API search (Grok-only data)

---

## 6. Non-Functional Requirements

| Requirement | Target |
|---|---|
| Camera open to result | <5s (includes Grok API round-trip) |
| Gallery upload to result | <5s |
| Grok API timeout | 10s max; show graceful error if exceeded |
| Offline support | View history + cached results only |
| App size | <40 MB |
| Image size limit | 4 MB before upload (compressed client-side) |

---

## 7. Tech Stack (Free Tier)

| Layer | Technology | Cost |
|---|---|---|
| **Framework** | React Native + Expo (managed workflow) | Free |
| **Camera** | `expo-camera` | Free |
| **Image Picker** | `expo-image-picker` | Free |
| **AI Analysis** | **xAI Grok API** (grok-3-beta, free tier) | Free tier (~60 req/min, 1M tokens/mo) |
| **Local Storage** | `expo-sqlite` or `AsyncStorage` | Free |
| **Image Compression** | `expo-image-manipulator` | Free |
| **Icons / UI** | `@expo/vector-icons` (MaterialIcons) | Free |
| **Navigation** | `expo-router` (file-based routing) | Free |
| **State** | React Context + `useReducer` | Free |
| **CI/CD** | EAS Build (free tier: 30 builds/month) | Free |
| **App Store** | Apple Developer ($99/yr) | $99/yr |
| **Play Store** | Google Play ($25 one-time) | $25 once |

**Total recurring infra: $0/yr** (Grok free tier, no backend servers)

### Grok API Details
- **Endpoint:** `POST https://api.x.ai/v1/chat/completions`
- **Model:** `grok-3-beta` (available on free tier)
- **Free tier limits:** 60 requests/minute, 1M input tokens/month — sufficient for hundreds of scans
- **Auth:** API key from [console.x.ai](https://console.x.ai) (free signup, no credit card required for trial)

---

## 8. Data Flow

```
[User opens app]
       │
       ▼
┌──────────────────────┐
│  Landing Page         │
│  ┌────────────────┐  │
│  │ 📷 Scan Camera │  │  ← Two action buttons
│  │ 🖼️ Upload     │  │
│  └────────────────┘  │
│                      │
│  Most Scanned:       │  ← Local popularity list
│  ┌──── ──── ────┐   │
│  │ Oats ★★★★    │   │
│  │ Chips ★★     │   │
│  └──────────────┘   │
└──────────┬───────────┘
           │ take / select photo
           ▼
┌──────────────────────┐
│  Image Preprocessing │──── Compress to <4MB, resize to 1200px max
│  (expo-image-        │
│   manipulator)       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  Grok API (xAI)      │──── POST /v1/chat/completions
│                      │──── model: grok-3-beta
│  Prompt: "Analyze    │──── Returns structured JSON with
│  this food ingredient│     rating, ingredients, nutrition
│  image..."           │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  Basic Rating View   │──── ★★★★☆ 4.0/5 + summary + badges
│  (default result)     │
└──────────┬───────────┘
           │ tap "More Info"
           ▼
┌──────────────────────┐
│  Full Detail View     │──── Ingredients, nutrition, breakdown
│  (expandable)        │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  Local Storage       │──── Save to history + update scan count
└──────────────────────┘
```

---

## 9. Screen Map

| Screen | Route | Purpose |
|---|---|---|
| Home / Landing | `/` | Scan/Upload buttons + Most Scanned Products |
| Camera | `/camera` | Live viewfinder to photograph ingredients |
| Result (Basic) | `/result/:id` | Rating, summary, badges, key points |
| Result (Detail) | `/result/:id/detail` | Full ingredient analysis (More Info) |
| History | `/history` | Previously scanned products |
| Compare | `/compare` | Side-by-side (P2) |
| Settings | `/settings` | Dark mode, about, methodology |

---

## 10. MVP Scope (Phase 1)

**In scope for v1.0:**
- Camera scan of ingredient list → Grok analysis → rating
- Gallery upload → Grok analysis → rating
- Basic Rating view (stars, summary, badges, key positives/concerns)
- More Info expandable view (ingredient list, nutrition, breakdown)
- Most Scanned Products on landing page (local frequency)
- Scan history (local, grouped by date)
- Dark mode
- Settings screen

**Deliberately out of scope for v1.0:**
- User accounts / auth / cloud sync
- Barcode scanning (added in v1.1)
- Compare mode (P2)
- Dietary preference profiles (P3)
- Product search by name (once history grows)

---

## 11. Grok Prompt Design

```
You are a food health analyst. Analyze the ingredient list in this image.

Return ONLY valid JSON with this exact structure:
{
  "product_name": "Best guess at product name",
  "rating": <0.5-5.0>,
  "rating_label": "Excellent" | "Good" | "Fair" | "Poor",
  "summary": "1-2 sentence plain-language analysis",
  "nutri_score": "A" | "B" | "C" | "D" | "E" | null,
  "nova_level": 1 | 2 | 3 | 4 | null,
  "key_positives": ["string", ...],
  "key_concerns": ["string", ...],
  "ingredients": [
    {
      "name": "ingredient name",
      "concern": "good" | "moderate" | "high",
      "explanation": "why this matters in plain language"
    }
  ],
  "nutrition_estimate": {
    "energy_kj": number,
    "protein_g": number,
    "carbs_g": number,
    "fat_g": number,
    "fiber_g": number,
    "sodium_g": number
  }
}

Rating guidelines:
- 4.5-5.0: Whole foods, minimal processing, excellent nutrient profile
- 3.5-4.0: Mostly healthy with minor concerns
- 2.0-3.0: Processed with several concerns (added sugars, unhealthy fats)
- 0.5-1.5: Ultra-processed, many additives, poor nutritional value
```

---

## 12. Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Grok API free tier rate limit hit | Low | Cache results; show "Try again in a moment"; queue requests |
| Grok API returns malformed JSON | Medium | Retry with stricter prompt; fallback to "Could not analyze" message |
| Image OCR quality poor | Medium | Guide overlay + user can retake photo; manual ingredient text entry fallback |
| Grok API changes pricing | Low | Note in docs; add alternative model support (Gemini free tier as backup) |
| Apple App Store fee ($99/yr) | Certain | Acceptable; only paid cost |
| Offline usage | Medium | Only cached results available; clear offline indicator |

---

## 13. Success Metrics

- **Scan success rate** > 90% (Grok returns valid rating)
- **Time-to-rating** < 5 seconds for camera → result
- **Most Scanned Products** engagement > 30% of users tap at least one
- **More Info** tap rate > 40% (users want deeper detail)
- **Retention** > 30% open app again within 7 days
- **App size** < 40 MB
