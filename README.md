# INFINITE — Facility Assessment Report Generator

Built for the Medelite Technical Case Study.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and enter CCN `686123` to test against the Kendall Lakes sample.

## Deploying to Vercel

1. Push this repo to GitHub
2. Import the repo at [vercel.com](https://vercel.com)
3. Deploy — no environment variables needed

## Architecture

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| CMS API | data.cms.gov DKAN REST API (direct browser fetch) |
| PDF export | jsPDF + jspdf-autotable |
| Word export | docx (v8) |
| Hosting | Vercel (with serverless CORS proxy in `/api/`) |

## CMS API datasets used

| Data | Dataset ID |
|---|---|
| Provider info, star ratings, beds | `4pq5-n9py` (NH Provider Information) |
| Claims-based quality measures | Discovered dynamically via CMS catalog search |

The app fetches the DKAN distribution UUID from the dataset metadata, then queries using the CMS SQL API (GET-based, no CORS preflight required).

## Engineering assumptions

- **Field name mapping**: CMS field names are tried with multiple casing variants (e.g., `Provider Name`, `provider_name`, `PROVNAME`) for robustness across dataset versions.
- **Quality measures (bonus)**: The 12 hospitalization/ED metrics are fetched from whichever claims-based dataset the CMS catalog returns for `keyword=nursing home`. If the dataset structure differs from what the measure-name mapper expects, those cells show `N/A` and the MVP fields are unaffected.
- **CORS**: Direct browser calls are used in both dev and production. The `/api/cms-proxy.js` Vercel function exists as a fallback; to switch to it, replace the `fetch` base URL in `src/api/cms.js` from `https://data.cms.gov/...` to `/api/cms-proxy?path=...`.
- **Branding**: `INFINITE` is hardcoded and never replaced by the facility name, per the case study requirement.

## Features

- [x] Dynamic CCN lookup via CMS Provider Data Catalog API
- [x] Facility name override field
- [x] Manual operational inputs (EMR, census, patient type, Medelite history, medical coverage)
- [x] One-click polished PDF download
- [x] Clickable Medicare Care Compare hyperlink in PDF
- [x] All 12 hospitalization/ED metrics (bonus)
- [x] Word (.docx) export (bonus)
- [x] Correct INFINITE branding guardrail
