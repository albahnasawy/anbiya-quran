# Quran Foundation Connected Apps & Quran App Store Submission Package

This document prepares **Prophets in the Quran (الأنبياء في القرآن)** for registration in the [Quran Foundation Developer Console](https://dev-console.quran.foundation/projects) and submission to the **Quran App Store (`Quran.com/apps`)** under the [Connected Apps Guide (v1.1)](https://api-docs.quran.foundation/docs/connected-apps/).

---

## 1. Technical Setup Checklist (Developer Console → Vercel / Host)

1. Open [Quran Foundation Developer Console](https://dev-console.quran.foundation/projects) and click **Create App**.
2. Choose App Type: **Backend/server app** (confidential client with OAuth 2.0 Client Credentials).
   - New Backend/server apps automatically receive default **Production Content read scopes** (`content.quran.read`, `content.tafsirs.read`, `content.translations.read`, etc.) with no approval wait.
3. Copy your Production `client_id` and one-time `client_secret` and configure them as **server-side environment variables** (never expose `QF_CLIENT_SECRET` to the browser):
   ```bash
   QF_ENV=production
   QF_CLIENT_ID=<your_production_client_id>
   QF_CLIENT_SECRET=<your_production_client_secret>
   QF_CONTENT_SCOPE_MODE=granular
   ```
   *(See `.env.example` in the repository root.)*
4. Deploy and verify live OAuth2 connectivity by visiting:
   - `GET https://<YOUR_DOMAIN>/api/quran/health`
   - Expected response:
     ```json
     {
       "ok": true,
       "configured": true,
       "env": "production",
       "scopeMode": "granular",
       "provider": "quran-foundation",
       "verifiedChapter": "Al-Fatihah"
     }
     ```
5. All Quran Foundation Content API calls are proxied strictly on the backend:
   - `GET /api/quran/tafsir` → `GET https://apis.quran.foundation/content/api/v4/tafsirs/{id}/by_ayah/{verseKey}` (`scope: content.tafsirs.read`)
   - `GET /api/quran/translation` → `GET https://apis.quran.foundation/content/api/v4/verses/by_key/{verseKey}?translations={id}` (`scope: content.translations.read`)
   - `GET /api/quran/health` → `GET https://apis.quran.foundation/content/api/v4/chapters/1` (`scope: content.quran.read`)
   - Tokens are cached in memory with a 60-second expiry margin and automatically retried once on HTTP `401`.

---

## 2. Six-Section Connected Apps Submission Copy (Ready to Paste)

> Replace `https://<YOUR_DOMAIN>` with your live production domain (e.g., `https://anbiya-quran.vercel.app` or your custom domain) and `<YOUR_SUPPORT_EMAIL>` with your monitored support email.

### Section 1: App Details (Configured in App Settings)
- **App Name:** `Prophets in the Quran`
- **Owner:** `Ahmed Al-Bahnasawy — Right Advisor Studio`
- **Homepage URL:** `https://<YOUR_DOMAIN>`
- **Privacy Policy URL:** `https://<YOUR_DOMAIN>/en/privacy` (Arabic: `https://<YOUR_DOMAIN>/ar/privacy`)
- **Terms of Service URL:** `https://<YOUR_DOMAIN>/en/terms` (Arabic: `https://<YOUR_DOMAIN>/ar/terms`)
- **Production Credentials Ready:** Yes (`QF_CLIENT_ID` & `QF_CLIENT_SECRET` configured server-side; verified via `/api/quran/health`)

---

### Section 2: Public Listing
- **English Listing Title** *(≤ 40 chars — 21 chars)*:
  `Prophets in the Quran`
- **Tagline** *(≤ 60 chars — 54 chars)*:
  `Chronological Quranic narratives of the 25 Prophets.`
- **Description** *(≤ 160 chars — 153 chars)*:
  `Explore the 25 Prophets in the Quran in chronological order with authentic Madinah Mushaf script, prophetic lineages, divine legislations, audio & tafsir.`
- **App Icon URL** *(512 × 512 px square PNG, verified)*:
  `https://<YOUR_DOMAIN>/icons/icon-512.png`
- **Icon Alt Text:**
  `Emerald and gold octagonal Islamic geometric emblem containing Arabic calligraphy for Prophets in the Quran.`
- **Official Destinations:**
  - Web App (PWA): `https://<YOUR_DOMAIN>`
- **Support Contact:**
  `<YOUR_SUPPORT_EMAIL>`
- **Primary Category:**
  `Study tools`
- **Secondary Categories** *(up to 2)*:
  `Quran Reader`, `Reflections`

---

### Section 3: Content and Rights (For Reviewers — Not Publicly Displayed)
- **Quranic Text & Script:**
  - Verbatim Uthmani and QPC Hafs Quranic text (`text_uthmani` & `text_qpc_hafs`) sourced from Quran Foundation / Quran.com API v4.
  - Rendered using the official King Fahd Complex Madinah Mushaf Unicode font (`UthmanicHafs1Ver18.woff2`) provided by Quran Foundation, bundled locally for offline PWA reading with explicit credit in the footer and Terms page ("Quran data and fonts provided by Quran Foundation").
- **Tafsir & Translations:**
  - Fetched on demand via backend OAuth2 proxy from Quran Foundation Content API v4:
    - Tafsir Ibn Kathir (Arabic, ID `14`)
    - Tafsir Al-Muyassar (Arabic, ID `16`)
    - Tafsir Ibn Kathir Abridged (English, ID `169`)
    - Named Translations: Sahih International (`20`), Fateh Muhammad Jalandhari (`234`), Kementerian Agama RI (`33`), Diyanet İşleri (`77`), Muhammad Hamidullah (`31`).
- **Audio Recitations:**
  - Verse-by-verse recitation streams from EveryAyah (Mishary Alafasy, Al-Husary, Abdul Basit, Al-Minshawi).
- **Additional Scholarly References:**
  - Inter-prophetic lineage references explicitly distinguish between *"Stated in the Verses"* and *"From Tafsir Ibn Kathir"* with exact citations.
  - *Ulu al-Azm* scholarly consensus cited from Dar al-Ifta al-Misriyya.
- **In-Product Attribution:**
  - Visible in the site footer on every page, inside the Tafsir drawer, under every on-demand translation block, and on `/ar/terms` & `/en/terms`.

---

### Section 4: Integration
- **Production APIs Used:**
  - Quran Foundation Content API v4 (`https://apis.quran.foundation/content/api/v4`) via backend OAuth2 Client Credentials (`x-auth-token` + `x-client-id`).
  - Quran Foundation Font Assets (`UthmanicHafs1Ver18.woff2`, bundled locally with attribution per Font Caching & App Bundling guidelines).
- **Scopes Used:**
  - `content.quran.read`, `content.tafsirs.read`, `content.translations.read`
- **Quran ID / User Sign-In:**
  - Currently **Not Enabled** (applying for **Verified App** status first; all reading progress, bookmarks, and reflection notes are stored locally on the user's device with zero tracking).
  - *Future roadmap:* Optional Quran ID (OAuth2 + PKCE) integration for cross-app bookmark and reading progress sync toward **Vision-Aligned / Transformational App** status.
- **AI Features or AI-Generated Content:**
  - **No live AI features.** All Quranic verses, Tafsir editions, and translations are rendered verbatim from Quran Foundation APIs. Chronological grouping and editorial summaries are human-reviewed static scholarly index metadata, clearly separated from verbatim Quranic verses.

---

### Section 5: Business and Operations
- **Commercial Model:**
  - 100% Free, non-commercial educational reference (waqf / public benefit). Zero ads, zero subscriptions, zero in-app purchases, zero user tracking or data resale.
- **Technical Contact:**
  `Ahmed Al-Bahnasawy <YOUR_SUPPORT_EMAIL>`
- **Security / Incident Contact:**
  `<YOUR_SUPPORT_EMAIL>`
- **Maintenance & Content Update Process:**
  - Backend proxy caches Content API responses with 24-hour revalidation (`s-maxage=86400`), ensuring Quran Foundation corrections propagate automatically.
  - Bundled `text_qpc_hafs` corpus can be re-synced on demand via `node scripts/enrich-qpc-hafs.mjs && node scripts/verify-corpus.mjs` and refreshed in new releases within 7 days of any correction notice.
  - Service Worker (`public/sw.js`) uses versioned cache invalidation for prompt PWA updates.
- **Branding Declaration:**
  - Independent application; does not claim Quran Foundation ownership or endorsement and follows all Quran Foundation branding and attribution guidelines.

---

### Section 6: Note to Reviewers (Optional Context)
> **Prophets in the Quran (الأنبياء في القرآن)** is a calm, ad-free, multilingual (Arabic, English, Urdu, Indonesian, Turkish, French) offline-ready PWA organizing all 25 Prophets mentioned in the Noble Quran chronologically across 162 narrative stages, 511 passages, inter-prophetic lineage maps, and divine legislations.
>
> - Live health check verifying Quran Foundation OAuth2 Content API integration: `https://<YOUR_DOMAIN>/api/quran/health`
> - Authentic Madinah Mushaf typography via `UthmanicHafs1Ver18` + `text_qpc_hafs` with native Mushaf ayah-end rosettes.
> - Zero user accounts, zero tracking cookies, full JSON export/import for local study data.
