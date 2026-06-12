# Changelog

All notable changes to PricePulse are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] — 2026-06-12

First complete version.

### Added

- Receipt scanning with on-device OCR (Google ML Kit) and a review screen;
  graceful fallback to manual entry when the native module is unavailable.
- Receipt parser for North-American and European formats: ~80 retail banners
  across 12 countries; GST/PST, TPS/TVQ, TAX, VAT, MwSt, IVA, BTW and TVA tax
  lines; dot and comma decimals; €/£/$ symbols; `2 @ 1,99` and `2 x 1,99`
  quantity lines; weight lines; day-first/month-first dates selected from the
  device region; discount and deposit lines excluded.
- Manual price entry with fuzzy product matching (bigram Dice similarity) and
  multilingual category auto-suggestion (14 categories).
- Per-product price history charts and latest price per store.
- Personal inflation dashboard: chained, spend-weighted, matched-pairs index.
- Cheapest-store recommendation with a 120-day freshness window.
- 30-day price forecast (ordinary least squares) with confidence hedging.
- Offline-first SQLite storage; zero network calls.
- Encrypted backups: AES-256-CBC + HMAC-SHA256 (encrypt-then-MAC), PBKDF2
  passphrase derivation; export via the system share sheet, import with
  passphrase verification.
- Optional biometric app lock (Face ID / fingerprint / device credential).
- UI in French (default), English, German and Spanish; localized iOS
  permission strings in all four languages.
- Configurable display currency (auto / CAD / USD / EUR / GBP / CHF).
- 65 unit tests covering the receipt parser, inflation math, matching,
  forecasting, backup crypto and i18n catalogs.

### Not included (by design)

- No monetization of any kind (personal, non-commercial project).
- No referral system or SMS verification (would require a backend,
  contradicting the no-cloud design).
