<p align="center">
  <img src="assets/foodhealth/icon.png" width="80" alt="FoodHealth Scanner logo">
</p>

<h1 align="center">FoodHealth Scanner</h1>

<p align="center">
  Photograph a food label, compare nutrition per serving and per 100 g, and reopen saved reports offline.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#android-apk">Android APK</a> ·
  <a href="#privacy-and-storage">Privacy</a> ·
  <a href="#development">Development</a>
</p>

| 1 · Start a scan | 2 · Check the label | 3 · Compare nutrients |
| :---: | :---: | :---: |
| ![Home screen with camera and photo library options](docs/screenshots/home.png) | ![Photo preview of a sample almond granola label](docs/screenshots/preview.png) | ![Report showing 190 kcal, 6 g protein, 24 g carbs and 8 g fat per serving](docs/screenshots/report.png) |

*Screenshots from the Expo web app at phone width. The granola label is an example and the Gemini response was simulated.*

## Reading a report

FoodHealth uses Google Gemini 3.5 Flash-Lite to read the nutrition panel and ingredient list. Reports include the nutrients visible in the photo, ingredient notes, allergen information and an AI-generated rating.

In the example above, a **40 g serving** contains **190 kcal**. Tap **Per 100 g** to see **475 kcal** and compare the granola with another product on the same basis.

- **Energy** appears in Calories (kcal). The report keeps printed kJ values and marks conversions when only kJ is available. It calculates kcal by dividing kJ by 4.184.
- **Protein, carbohydrates and fat** appear in grams. The bar shows their proportions by weight. Salt and sodium remain separate entries.
- **Serving sizes** follow the printed label. Include the column headings and units in the photo so the app can distinguish each serving basis.

> **Check the package before relying on a report**, especially for allergens. AI can misread ingredients, numbers and units.

## Quick start

Use Node.js 24 or newer. From the repository root, run

```sh
npm ci
npm start
```

Open the project in a compatible Expo Go client or development build. For a browser session, use `npm run web` on localhost.

1. Create a personal Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Open **Settings**, paste the key and tap **Save API Key**. The first new analysis checks access and quota.
3. Tap **Scan a label** to use the camera or **Choose a photo** to upload an image. The photo picker works without camera permission.
4. For the best result, capture the full ingredients list, nutrition panel and barcode in sharp focus. On the camera preview, tap **Analyze photo**.

## Repeat scans

FoodHealth indexes the processed photo and any readable EAN or UPC on your device. The library grows as you scan. This does not train Gemini.

| What the scanner finds | What happens | Gemini request |
| --- | --- | --- |
| Identical processed photo | Opens the saved report | No |
| Different photo with a matching barcode | Offers the saved report or a fresh analysis | Only if you choose a fresh analysis |
| New photo without a matching barcode | Analyzes the label online | Yes |

If the recipe or packaging has changed, choose a fresh analysis. Older saved photos are indexed gradually on the home screen. Deleting a report removes its match.

## Android APK

With [EAS CLI](https://docs.expo.dev/build/setup/) installed, run these commands from the directory containing [eas.json](eas.json).

```sh
eas login
eas build --platform android --profile preview
```

Follow the prompts to link the Expo project and configure signing credentials. Keep the original signing key when updating an installed app.

- **Preview** produces a standalone APK. Download it from the EAS build page, install it and save your personal Gemini key in **Settings**.
- **Production** produces an Android App Bundle for Google Play. Use `--profile production` for that build.

## Privacy and storage

New analyses send the selected photo to Google Gemini. Your history stays on the device or browser where you scanned it. Browser data does not transfer to an installed APK.

| Data | Where it lives | How to remove it |
| --- | --- | --- |
| Android and iOS API key | Expo SecureStore. Older SQLite keys migrate on first use. | **Settings → Remove saved key** |
| Browser API key | Tab session by default. **Remember on this browser** uses local storage. | **Settings → Remove saved key** |
| Reports, photos and matches | Local app storage, outside SecureStore. Android automatic backup is disabled. | **Clear history** |

Removing a key leaves history intact. Scripts on the same web origin can read browser keys. Use a dedicated origin and avoid saving keys on shared devices. Revoke exposed keys in Google AI Studio. If deploying with a shared provider key, put requests behind an authenticated backend and keep the key out of the app bundle.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| Key missing after reopening the browser | Use the same browser profile, host and port. On a private device, enable **Remember on this browser** before saving. |
| Camera access denied on Android | Tap **Open settings** in the scanner to restore permission, or select a photo from the gallery. |
| Analysis times out | Requests time out after 90 seconds. Check connectivity and retry. Retrying analysis sends the photo again. |
| Report could not be saved | Retry the local save on the same screen to avoid another Gemini request. |

## Development

Built with Expo SDK 57, React Native, TypeScript, Expo Router and SQLite.

```sh
npx tsc --noEmit
npx eslint src --quiet
npm run check:scan
npm run check:android
npm run check:security
npm audit
npx expo export --platform ios --platform android
```

Scan tests use simulated Gemini responses and in-memory SQLite. Android checks simulate permission recovery, camera and gallery input, resizing, barcode lookup and save retries. They do not exercise device hardware.

### Web hosting

Serve over HTTPS or localhost. Keep `web.output` set to `single` in [app.json](app.json) to avoid server rendering the SQLite worker on Windows. Restart Expo after configuration changes. Route app paths such as `/settings` to `index.html`, while serving static files, worker scripts and WebAssembly assets directly.

Use the same isolation headers as [metro.config.js](metro.config.js) for SQLite.

```http
Cross-Origin-Embedder-Policy: credentialless
Cross-Origin-Opener-Policy: same-origin
```

### Dependency updates

Keep [compat](compat/) alongside the package manifest and lockfile in Git and EAS builds. Its adapters provide Metro’s synchronous image reader and Expo Router’s CommonJS query decoder. Revisit the overrides when upgrading Expo, then run `npm ci` and the checks above.
