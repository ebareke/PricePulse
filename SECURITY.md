# Security

## Model

PricePulse is offline-first and collects nothing, which removes whole classes
of risk (no server to breach, no credentials to phish, no data in transit).
What remains, and how it is handled:

| Asset | Protection |
|---|---|
| Local database (SQLite) | OS encryption at rest (iOS Data Protection / Android File-Based Encryption); app access optionally gated by biometric lock (`expo-local-authentication`) |
| Settings | iOS Keychain / Android Keystore via `expo-secure-store` |
| Backup exports | AES-256-CBC with a PBKDF2-SHA256-derived key (10 000 iterations) and HMAC-SHA256 in encrypt-then-MAC order; random salt and IV from the OS CSPRNG (`expo-crypto`). A wrong passphrase or tampered file is rejected by the MAC before any decryption (`src/services/envelope.ts`, unit-tested) |
| Receipt photos | Processed in memory by on-device ML Kit; not retained by the app |
| Biometrics | Verified by the operating system; the app never sees biometric data |

Known limitations (documented, not hidden):

- The SQLite file itself is not application-layer encrypted (SQLCipher is on
  the roadmap); it relies on OS file encryption and device credentials.
- Backup security is exactly as strong as the user's passphrase; there is no
  recovery mechanism by design.

## Reporting a vulnerability

Email **eb.bioinfo@pm.me** with a description and reproduction steps. Please
do not open public issues for exploitable problems before a fix is available.
You can expect an acknowledgement within a few days; this is a personal
project, so fixes are best-effort but security reports get priority.
