# Pretty Theory

A burgundy-and-cream beauty companion built with Expo and React Native. The same app code is intended to run on iOS, Android, and the web.

## Current MVP
- Home dashboard and beauty categories
- Pretty Scan questionnaire (educational profile, not photo-based AI diagnosis)
- Starter AM/PM routine checklist
- Beauty library with category filters and search
- Makeup undertone learning screen
- Product-type guide and saved items
- Local profile preview

## Run locally
Requirements: Node.js 22.13+ and npm.

```bash
npm install
npx expo start
```

Use the Expo QR code for a device preview, or press `w` in the terminal to open the web version.

## What's not connected yet
This is a prototype, not a published App Store or Google Play app. It does not yet include account sign-in, cloud sync, subscriptions, retailer integrations, or real AI/photo analysis. The scan questionnaire uses user-provided answers only. Future photo analysis needs a secure backend, clear consent, and non-diagnostic language.

Product cards currently describe product categories rather than verified product listings. Do not treat them as professional or medical recommendations.
