# Pretty Theory — 13+ Safety & Privacy Launch Checklist

**Status:** Working draft. The age screen and draft notices are in the safety-privacy-foundation branch. This is not a declaration of legal compliance.

## What this branch changes

- Adds a 13+ age screen to the web and native app.
- Checks the entered date on the user's device and does not send or retain the birth date.
- Stores only an allowed / blocked result in local device/browser storage.
- Adds draft Privacy, Terms, and Community Guidelines pages to the website footer.
- Clearly labels the community as preview-only and states that live reporting, blocking, and moderation are not connected.

## What is already present in the Supabase project

- Member/profile, posts, comments, likes, follows, blocks, reports, skin profile, and subscription tables.
- Row-level security is enabled on the reviewed public tables.
- Posts and comments default to pending; members can see approved content, and staff policies exist for moderation.
- The community-media storage bucket is private.
- No Supabase Edge Functions were present during this review.
- The unused public skin-analysis and shade-match API routes were removed in this branch to reduce the unauthenticated attack surface.
- The current App.js does not connect the community UI to Supabase, so these database controls are not yet active in the user-facing community.

## Must complete before public launch

1. **Business/legal details:** replace [INSERT LEGAL BUSINESS NAME], [INSERT A MONITORED PRIVACY EMAIL], and [INSERT DATE] in the draft notices. Confirm the correct legal operator and jurisdiction.
2. **Attorney review:** have qualified counsel review the privacy notice, terms, age-screen design, COPPA audience classification, and Nevada consumer-health-data obligations. A 13+ intended audience does not by itself settle whether the service is treated as child-directed under COPPA.
3. **Health-data consent:** before any skin profile or other information that may qualify as consumer health data is collected/shared, add clear affirmative consent and a separate, distinct sharing consent where required. Add withdrawal and deletion request flows.
4. **AI transparency:** keep clear, just-in-time disclosure before sending photos and skin/product details to OpenAI; disclose ElevenLabs text-to-speech processing before voice generation. Confirm vendor settings, retention terms, and contracts.
5. **API abuse controls:** add robust server-side rate limiting, payload limits, abuse monitoring, and cost caps to the remaining active routes /api/product-check and /api/mimi-voice. The unused /api/skin-analysis and /api/shade-match routes were removed from this branch because the app did not call them and they had no authentication or rate limiting. Do not rely on browser-only limits.
6. **Accounts and age controls:** when accounts are implemented, enforce the minimum age on the server before account creation or data collection; do not rely only on the local age screen.
7. **Community moderation:** keep public posting disabled until authenticated accounts, safe upload validation, pre-publication moderation, durable report/block handling, moderator review queues, escalation, takedown, appeals, and audit logs are implemented and tested.
8. **Teen protections:** keep DMs off; prevent sharing of precise location, school details, phone numbers, private contact information, and schedules; set teen profiles private by default if profiles are later enabled.
9. **Ads and tracking:** the app configuration includes Google Mobile Ads SDK. Verify whether ads or tracking are active; review teen-directed advertising, consent, SDK behavior, and disclosures before enabling.
10. **Data rights:** build a monitored process for access, correction, deletion, consent withdrawal, and account deletion before accounts go live.
11. **Security verification:** test all RLS policies with anonymous, authenticated, and staff roles; verify private storage policies and signed URLs; run Supabase security advisors again after changes.
12. **Release checks:** test the age screen on iOS, Android, and web; test back-button/reload behavior; verify links and disclosures; complete an independent security and privacy review.

## Current data flows identified in code

- Daily Glow progress is stored locally with AsyncStorage.
- Pretty Scan's photo analysis sends the selected photo plus user-provided skin-feel, concerns, and budget to the Pretty Theory server and OpenAI.
- Pretty Check sends a product photo, product details, product type, and the supplied skin/complexion profile to OpenAI.
- Shade matching sends the selected image to OpenAI.
- Website Mimi voice generation sends lesson text to the Pretty Theory server and ElevenLabs; device speech may be used on native platforms.
- The current Velvet Lounge post/profile/media composer is a local preview only and does not publish to Supabase.

## Release rule

**Do not merge this branch to production or enable public community posting until the placeholders are completed, legal review is complete, required consent and server-side age/account controls are implemented, and moderation is operational.**
