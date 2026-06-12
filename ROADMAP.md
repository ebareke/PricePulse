# Roadmap

PricePulse is a personal, non-commercial project; this roadmap is indicative,
not a commitment. Items move as real-world usage (and real receipts) dictate.

## Near term

- **Receipt-parser tuning against real receipts** — the thresholds were set
  analytically and need field calibration: fuzzy-match threshold
  (`MATCH_THRESHOLD`, `src/domain/matching.ts`), store-recommendation
  freshness window (`RECENCY_WINDOW_DAYS`, `src/domain/recommendation.ts`),
  forecast confidence cutoff (`R2_CONFIDENT`,
  `src/screens/ProductDetailScreen.tsx`).
- **Final app icon and splash artwork** (current assets are placeholders).
- **First store release** (Canada/Québec), via EAS.

## Considered

- **More UI languages** — Italian and Dutch (receipt *parsing* already
  understands both; only the catalogs are missing, and they are typed
  `typeof fr` so adding one is copy-translate-register).
- **CSV export** alongside the encrypted backup, for spreadsheet analysis.
- **Barcode scanning** to identify products unambiguously and merge price
  histories more reliably than fuzzy name matching.
- **Dark mode** (the theme is already token-based in `src/theme.ts`).
- **SQLCipher at-rest database encryption** (today: OS-level file encryption
  plus encrypted exports; SQLCipher would add an app-level layer).
- **Home-screen widgets** (monthly spend / inflation at a glance).
- **Shopping-list mode** with per-store basket totals from known prices.
- **Receipt photo archiving** (optional, opt-in — currently photos are
  discarded after OCR by design).

## Explicitly out of scope

- Any form of monetization, ads, or tracking.
- Any mandatory cloud service or account. A backend would only ever be
  considered for *optional, end-to-end-encrypted* multi-device sync, and even
  then the offline-first local database remains the source of truth.
