# Pretty Theory monetization launch checklist

This file describes what is built and what must be connected before money can be collected. No payment credentials, private keys, or affiliate URLs belong in the app source.

## Monetization model
1. Keep core beauty guides, basic questionnaire, and starter routine free.
2. Monetize free users with clearly labeled ads (for example, Google AdMob) after the app is approved and the ad SDK/ad unit IDs are configured.
3. Add affiliate product recommendations only after joining retailer/affiliate programs and receiving approved tracking URLs. Clearly disclose commissions next to each link, for example: "We may earn a commission if you buy through this link."
4. Offer Pretty Theory Plus as an optional subscription. The app currently displays a proposed $4.99/month price as a concept only; it does not charge users.
5. Consider clearly labeled brand sponsorships after the app has real users and an audience.

## Free-user revenue (ads + affiliate)
The app now contains clearly marked ad/sponsor placement areas and an affiliate disclosure in the product guide. These are layout placeholders only: they do not serve ads, contain tracking URLs, or generate revenue yet. To activate ads, create an AdMob account, register the iOS and Android apps, create ad units, configure the official React Native Google Mobile Ads SDK with its Expo config plugin, and build a development/production app. Never use test ad IDs in production or click your own live ads. To activate affiliate revenue, join a program such as an eligible retailer network, obtain approval, add real tracked product URLs, and keep the commission disclosure visible beside each link.

## Subscription setup
RevenueCat supports subscription management for Expo/React Native across iOS, Android, and web. Its Expo guide requires a development build for real native purchases; Expo Go can only preview/mock purchase flows. Web billing is configured separately and uses Stripe through RevenueCat Billing.

Before enabling checkout:
- Create a RevenueCat project.
- Configure Apple App Store, Google Play, and RevenueCat Billing/web products.
- Create a plus entitlement and attach monthly/annual products.
- Create an offering/paywall.
- Add platform public SDK keys through environment/build configuration.
- Implement purchase, restore, entitlement checks, account identity, and cancellation/customer-center flows.
- Test sandbox purchases, refunds, renewals, cross-platform access, and failed payments.

Do not ship a fake subscribe button or unlock Premium based on a local toggle. Access must be verified by the billing provider.

Reference: https://www.revenuecat.com/docs/getting-started/installation/expo

## Accounts and saved data
The current profile and favorites are local preview state only. Before launch, choose an authentication/database provider and implement email/social sign-in, sign-out, account deletion, data export, secure cloud storage, privacy policy, terms, consent, and retention controls.

Never store passwords or secret API keys in the mobile app or GitHub repository.

## AI skin analysis
The current Pretty Scan is a questionnaire, not a photo scanner. A real image feature needs a secure server endpoint; explicit informed photo consent and a delete-photo option; cosmetic/educational-only language, not diagnosis; testing for skin-tone and lighting bias; and privacy/safety review.

## Affiliate products
Do not add invented prices, endorsements, or tracking links. For every listing, keep product name, retailer, current price, product URL, last-checked date, and a disclosure. Verify stock and details before publishing. The disclosure should be visible beside the recommendation/link.

FTC guidance: https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking

## Publishing costs and requirements
Apple's Developer Program currently lists a $99 USD annual membership for App Store distribution. Google Play has its own developer account and policy requirements. Store approval, tax/payment setup, privacy disclosures, and support contact details are also required. Building and previewing can start before paying those publishing fees.

## Current status
- Built: front-end app screens, local questionnaire, routine checklist, library, makeup education, product-type guide, Premium concept paywall, free-tier ad/sponsor placeholders, and affiliate disclosure.
- Not connected: live ad network/ad units, real subscriptions/payments, account authentication/cloud sync, affiliate networks/tracking URLs, AI image analysis, analytics, published iOS/Android binaries.