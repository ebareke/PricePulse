# Using and building PricePulse

## Using the app

### Adding purchases

- **Scan a receipt** (Ajouter → Scanner une facture): photograph the receipt
  or pick an existing photo. The app reads it with on-device OCR, detects the
  store, the date and the line items, and shows everything on a review screen
  where you can fix names and prices, accept or reject the suggested matches
  to your existing products, and remove lines before saving.
- **Manual entry** (Ajouter → Saisie manuelle): type the product, pick a
  category (auto-suggested from the name), enter the store, unit price,
  quantity and date. If a similar product already exists, the app proposes it
  so your price history stays on one product instead of splitting.

### Reading the dashboard

- **Spending this month** with the change vs. last month.
- **My personal inflation**: an index (base 100) computed only from products
  you bought in consecutive months, weighted by what you spent — so a new
  expensive purchase doesn't count as "inflation". It needs purchases in at
  least two months to appear.
- **Top categories** and **recent purchases**.

### Products

Each product page shows the full price history chart, the **best store**
(cheapest recent price among stores you visited in the last 120 days), the
latest price per store, a **30-day forecast** (needs at least 3 purchases;
flagged as "uncertain" when prices are erratic), and the purchase log.

### Settings

- **Language**: system / Français / English / Deutsch / Español.
- **Currency**: auto (device region) / CAD / USD / EUR / GBP / CHF.
- **Biometric lock**: require Face ID / fingerprint at launch.
- **Encrypted backup**: export all data as an AES-256 encrypted file protected
  by a passphrase you choose (minimum 8 characters — there is no recovery if
  you forget it). Import replaces all current data after passphrase
  verification.

## Building from source

Requires Node 20+.

```bash
npm install
npm run typecheck && npm test
npx expo start          # development server
```

- **Expo Go** (fastest): install Expo Go on your phone, scan the QR code.
  Everything works except receipt scanning (ML Kit is a native module).
- **Development build** (full features, including OCR):

  ```bash
  npm install -g eas-cli
  eas login
  eas build --profile development --platform android   # or ios
  ```

  Builds run on Expo's servers; you install the result from a link, then
  connect it to `npx expo start` like Expo Go.

## Deploying to the stores

```bash
eas build --profile production --platform all
eas submit --platform ios        # after setting ascAppId in eas.json
eas submit --platform android    # after one manual AAB upload in Play Console
```

Store metadata, privacy-label answers and listing copy are in
[docs/STORE-LISTING.md](docs/STORE-LISTING.md). The privacy policy required by
both stores is published at <https://ebareke.github.io/PricePulse/>.

Pre-submission checklist:

- [ ] Apple Developer / Play Console accounts active.
- [ ] `ascAppId` set in `eas.json` (iOS).
- [ ] App Privacy (Apple): **Data Not Collected**. Data safety (Google): no
      collection, no sharing.
- [ ] Replace placeholder icons in `assets/` with final artwork.
- [ ] French listing first, then EN (and DE/ES when targeting those markets).
