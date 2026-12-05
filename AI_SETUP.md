# Pretty Theory AI setup

Pretty Scan and Shade Match are implemented with secure server-side API routes:
- `/api/skin-analysis`
- `/api/shade-match`

They use the OpenAI Responses API with image input. The OpenAI key is read only on the server from `OPENAI_API_KEY`; it is never included in browser code.

## One required launch step

In the Vercel project for Pretty Theory:
1. Open **Settings → Environment Variables**.
2. Add a variable named `OPENAI_API_KEY`.
3. Paste an OpenAI API key as its value. Do not put the key in GitHub or in App.js.
4. Enable it for **Production** (and Preview if desired), save, then redeploy the latest production deployment.

An OpenAI API key and API billing are separate from a ChatGPT subscription. Do not share the key in chat.

## Privacy and limitations

- A photo is sent to the OpenAI API only after the visitor selects a photo and taps the scan/match button.
- The website does not save uploaded photos to its own database.
- OpenAI API data handling and retention follow the OpenAI API account's current data controls and terms.
- The skin scan provides cosmetic education and cautious observations only. It is not a medical diagnosis and must not be used to identify skin disease.
- Shade matching is approximate. Lighting, camera white balance, filters, and display settings can distort color. Users should test multiple foundation shades on the jaw/neck in natural daylight.
- A real licensed aesthetician review is needed before Pretty Theory can label products as personally "aesthetician approved." Current picks are labeled according to the references available, without inventing endorsements.
