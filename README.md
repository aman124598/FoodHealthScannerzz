# FoodHealth Scanner

Expo SDK 57 mobile app for Android and iOS. Photograph a packaged food ingredient list or select an image from your library. Google Gemini 3.5 Flash-Lite processes the photo. Ratings and nutrient values are AI estimates. Verify the actual package for allergens and nutritional information.

## Run locally

Use Node 24 or newer. From the project directory run

    npm ci
    npm start

Open the project in a compatible Expo Go client or development build. In Settings, open Google AI Studio, create a personal Gemini API key, paste it into the key field and tap Save API Key. Go back and scan a clear, well-lit label. The first real scan checks whether the key has access and quota.

Native keys are kept in Expo SecureStore. Older SQLite keys migrate on first use. In Settings, use Replace key or Remove saved key. Removing a key leaves scan history intact. Clear history separately to remove reports, local matches and saved scan photos.

## Privacy and dependency maintenance

On web, use HTTPS or localhost. Session storage is the default. Remember on this browser persists a key in local storage. Scripts running on the same origin can read either store. Use a dedicated origin for this app and keep keys off shared devices. For a publicly distributed service with a shared provider key, put Gemini calls behind an authenticated server. Never bundle the key in the app. Revoke exposed keys in Google AI Studio.

Scan history and photos use app-local storage and are not encrypted by SecureStore. Android automatic backup is disabled in the app configuration. Never rely on a backup to restore your scan library.

Keep the compat folder alongside package.json and package-lock.json in Git and EAS. The two local packages adapt patched upstream dependencies to the APIs used by SDK 57. Metro needs a synchronous image reader that accepts file paths and bytes. The router's query parser needs a callable CommonJS decoder. Revisit the overrides when upgrading Expo. After dependency updates, run npm ci, npm audit and the checks below.

## Installable Android APK

Run these commands from the folder containing eas.json using your Expo account.

    eas login
    eas build --platform android --profile preview

The preview profile builds a standalone APK for internal distribution. On the first build, follow the EAS prompts to link the project and choose Android signing credentials. If updating an existing installed app, keep its original signing key. The production profile targets the Play Store and produces an Android App Bundle.

Install the APK from your EAS build page. Enter your personal Gemini key in the app's Settings. Browser keys and scan history are separate from Android storage. Camera access is optional when using the system photo picker. If Android blocks camera access, use Open settings in the scanner and return to the app.

The Android launcher artwork, monochrome icon, splash mark and SVG source live in assets/foodhealth. Native photo processing limits the longest edge to 1600 pixels and retries large JPEGs at 1280 pixels. A failed local save can be retried on the same screen without sending the photo to Gemini again.

## Checks

    npx tsc --noEmit
    npx eslint src --quiet
    node scripts/check-scan.cjs
    npm run check:android
    npm run check:security
    npx expo export --platform ios --platform android

The scan tests use mock Gemini responses and in-memory SQLite. The Android checks simulate permission denial, recovery, camera and gallery capture, image resizing, barcode lookup and retry after a storage failure. They do not exercise real hardware. For web, run npm run web. Use localhost or HTTPS and serve the isolation headers from metro.config.js. Each analysis request has a 90-second timeout. Cancel stops the client request. Retrying a failed analysis sends the photo again.


## Web routing

Keep web.output set to single in app.json. This avoids server-side rendering of the SQLite worker during development on Windows. When hosting the web export, serve index.html for application routes such as /settings while preserving static files, worker scripts and WebAssembly assets. Restart Expo after changing app.json.

Browser keys belong to the exact origin (including port) and profile. The default lasts for the tab session. To keep a key after closing the tab, enable Remember on this browser before saving on a private device. A saved key is not validated until the first scan.

## Local product matching and units

The scanner indexes the processed JPEG and any readable EAN or UPC locally. Exact photo matches reopen the saved result without sending the image. A different photo with the same barcode offers the saved result or a new Gemini analysis. Capture the barcode with the label when possible. If a code is missing or unreadable, a different photo needs a fresh scan. Check package changes, dates and allergens before relying on an old report.

Existing saved photos are indexed gradually on the home screen. Deleting a report removes its lookup entry. Clearing history also removes all matches. Records stay on this device and browser origin. This does not train Gemini.

Food energy is displayed as Calories (kcal), with kJ retained in nutrition facts. If only kJ is available, the app divides by 4.184 and labels the conversion. Printed serving bases are kept separate. Macros use grams. Unambiguous mass conversions preserve printed daily percentages. Salt and sodium are separate. AI transcription can still be incorrect.
