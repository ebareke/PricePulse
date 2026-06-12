# Contributing

PricePulse is a personal project, but issues and pull requests are welcome.

## Ground rules

- The privacy architecture is non-negotiable: **no network calls, no
  analytics, no accounts, no data collection**. PRs introducing any of these
  will be declined regardless of technical quality.
- The app stays free and non-commercial.

## Getting started

```bash
git clone https://github.com/ebareke/PricePulse.git
cd PricePulse
npm install
npm run typecheck && npm test
npx expo start
```

## Where contributions help most

- **Receipt samples** (anonymized!) from banners or countries that parse
  poorly — open an issue with the OCR text (remove any personal data printed
  on the receipt) and what was mis-detected.
- **Parser rules** for new regions: see `KNOWN_STORES`, `NON_ITEM_KEYWORDS`
  and `TOTAL_KEYWORDS` in `src/domain/receiptParser.ts` — every addition
  should come with a test in `__tests__/receiptParser.test.ts`.
- **Translations**: UI catalogs live in `src/i18n/`. New languages are typed
  `typeof fr`, so the compiler tells you exactly which keys are missing.
  Please also add the matching iOS permission strings in `locales/<lang>.json`
  and register them in `app.json`.

## Pull-request checklist

- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes; new behavior comes with tests (domain logic lives in
      `src/domain/` precisely so it is testable without a device).
- [ ] No new network access, permissions, or data collection.
- [ ] User-facing strings added to **all four** i18n catalogs.

## Commit style

Short imperative subject lines ("Add Dutch UI catalog", "Fix weight-line
parsing for lb units"). Reference issues where relevant.
