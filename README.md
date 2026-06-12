# PricePulse

**Your prices, your inflation. 100 % offline. / Vos prix, votre inflation. 100 % hors ligne.**

PricePulse is a privacy-first, offline-first mobile app to record, scan (OCR),
analyze, and compare the grocery prices *you* actually pay, store by store and
over time — including a personal inflation index computed from your own
basket. A personal, non-commercial project by [Eric Bareke](https://github.com/ebareke):
no servers, no accounts, no ads, no tracking, no in-app purchases. Everything
stays on your phone.

Built with **Expo SDK 56 / React Native / TypeScript**. UI in **French
(default), English, German, and Spanish**. Receipt parsing tuned for **North
America and Europe** (~80 retail banners across 12 countries; GST/PST, TPS/TVQ,
TAX, VAT, MwSt, IVA, BTW, TVA; €/£/$; day-first and month-first dates).

## Features

- 🧾 **Receipt scanning** — on-device OCR (Google ML Kit); images never leave
  the device. Falls back to manual entry where the native module is absent.
- ⌨️ **Manual price entry** — with fuzzy product matching and automatic
  category suggestions in 6 languages.
- 📈 **Price history** — per-product charts and latest price per store.
- 🧮 **Personal inflation index** — chained, spend-weighted, matched-pairs
  index (the same principle as official CPIs, scaled to your basket).
- 🏪 **Cheapest-store recommendation** — among the stores you actually visit,
  with a freshness window so stale sale prices can't win forever.
- 🔮 **30-day price forecast** — least-squares trend with confidence hedging.
- 🔐 **Security** — optional biometric lock; AES-256 encrypted, passphrase-
  protected backup export/import (encrypt-then-MAC).
- 🌐 **Offline-first** — SQLite on-device; zero network calls.
- ⚖️ **Privacy by architecture** — nothing to collect, nothing to leak.
  Compliant with Quebec Law 25, PIPEDA (Canada) and GDPR (EU).
  Policy: <https://ebareke.github.io/PricePulse/>

## Quick start

Requires Node 20+.

```bash
git clone https://github.com/ebareke/PricePulse.git
cd PricePulse
npm install
npx expo start        # scan the QR with Expo Go (everything works except OCR)
```

```bash
npm run typecheck     # tsc --noEmit
npm test              # 65 jest unit tests
```

See [USAGE.md](USAGE.md) for the full user and build guide (including
development builds with OCR and store deployment via EAS).

## Project layout

```
src/
  domain/        Pure business logic (fully unit-tested, no RN imports)
    receiptParser.ts   OCR text → line items (NA + EU receipt formats)
    matching.ts        Fuzzy product matching (bigram Dice similarity)
    inflation.ts       Chained spend-weighted personal CPI
    prediction.ts      OLS price forecast
    recommendation.ts  Cheapest-store logic
    categories.ts      Category keys + multilingual keyword suggestion
    currency.ts        CAD/USD/EUR/GBP/CHF formatting, fr/en/de/es locales
  db/            SQLite schema, migrations, repositories
  services/      OCR (ML Kit), encrypted backup, settings (SecureStore)
    envelope.ts        Pure backup crypto (unit-tested)
  i18n/          fr (default) · en · de · es
  screens/       Dashboard, Add (scan+manual), Review, Products, Detail,
                 Settings, Lock
  components/    SVG price chart, UI primitives
__tests__/       65 unit tests (parser, inflation, matching, prediction,
                 crypto, i18n)
docs/            Privacy policy (source + published page), store listing copy
```

## Documentation

| File | Contents |
|---|---|
| [USAGE.md](USAGE.md) | Using the app, building it, deploying to the stores |
| [docs/PRIVACY-POLICY.md](docs/PRIVACY-POLICY.md) | Privacy policy (FR/EN) — published at <https://ebareke.github.io/PricePulse/> |
| [docs/STORE-LISTING.md](docs/STORE-LISTING.md) | App Store / Play Store listing copy and privacy-label answers |
| [CHANGELOG.md](CHANGELOG.md) | Release history |
| [ROADMAP.md](ROADMAP.md) | Planned and considered features |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [SECURITY.md](SECURITY.md) | Security model and how to report issues |

## License

[MIT](LICENSE) © 2026 Eric Bareke. PricePulse is a personal, non-commercial
project; the app is free, with no monetization of any kind.
