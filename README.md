# RescueLens — Budhi Gandaki flood incident demo

A static decision-support demo inspired by initial public reports about the 11 October 2026 Budhi Gandaki flood in Nepal. It is **not a live alert, verified operational map, dispatch system, or substitute for local authorities**.

## Run locally

```sh
npm ci
npm test
npm run build
npm run dev
```

For optional Gemini image analysis, enter a restricted Gemini API key in the page at runtime. It is held in memory, sent directly from the browser to Google Gemini, and is never saved by this application. Browser-delivered API keys are visible to site visitors: use an appropriately referrer-restricted key with quota limits, and do not enable the feature for public deployment with an unrestricted key. The app does not require an API key for its demo scenario.

Optional Places search requires an appropriately restricted Google Maps Platform browser key with Places API (New) enabled and billing configured. No Maps key is required for the OpenStreetMap-based incident map.

## Deploy to Firebase Hosting

```sh
npm run build
firebase login
firebase use --add
firebase deploy --only hosting
```

The Firebase Hosting configuration adds a restrictive content-security policy and basic security headers. Review any necessary CSP changes if adding more external services. Never commit `.env.local`, service-account credentials, or API keys.

## Data integrity

Incident facts link to dated Embassy, Reuters, and WMO reporting. Sources contain preliminary reports with differing counts. Markers are illustrative incident-area context, **not** georeferenced detections. The prototype has no verified event drone imagery, ground-truth detections, current road closures, or safe-route validation. Nearby Places search results are not proof that a service is open or available.

## Security and tests

- Image upload allowlist: JPEG, PNG, WebP; 5 MB maximum.
- Gemini output is bounded and Zod-validated before rendering.
- No HTML is rendered from model output.
- API keys are runtime-entered, never stored by the app, and never embedded in built source.
- CSV cells are escaped and exports explicitly label approximate point locations.
- Run `npm test`, `npm run build`, `npm audit --audit-level=high`, and `python -m pytest scripts/security-smoke-tests.py -q` before submission.
