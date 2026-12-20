# LKNZMZD StudyLens

**Version 1.1.0** · Chrome extension, interactive study website and LearnFlow companion.

Highlight an educational passage and practice with editable flashcards, a quiz or revision notes. The extension's **Webpage** button brings the set into a full tab for LearnFlow transfer, Markdown export and links to the original article. The homepage also offers an interactive reader, the Chrome download, support and privacy details.

**Cloudflare deployment:** [Workers Builds guide](docs/CLOUDFLARE.md) · [LearnFlow transfers](docs/LEARNFLOW.md) · [Privacy](docs/PRIVACY.md) · [Testing](docs/TESTING.md)

## Run it

Use Node.js 22. The build has no package dependencies.

```sh
npm run build
python3 -m http.server 4180 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4180/ and try the astronomy card. Choose **Try the demo** to use the sample reader, or open **More options → New set** to paste your own passage. The downloadable Chrome package is built from the same commit.

## Cloudflare Workers settings

- Worker name: `lknzmzd-studylens`
- Production branch: `main`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Domain: `studylens.lknzmzd.com` (attach it as a Worker Custom Domain after the zone is active in Cloudflare)

See [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md) for the full setup.

## Outputs

- `dist/`: Cloudflare Worker static assets, 404 page and security headers.
- `release/chrome/`: unpacked Chrome extension.
- `release/LKNZMZD-StudyLens-1.1.0-Chrome.zip`: installable extension.
- `release/LKNZMZD-StudyLens-1.1.0-Cloudflare.zip`: static website archive for manual hosting.

## Install on desktop Chrome

1. Download and extract the Chrome ZIP.
2. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.
3. Select the extracted folder containing `manifest.json`. Pin the extension.
4. Highlight complete sentences on a regular web page and click the StudyLens icon or right-click command. For unsupported pages use **More options → New set** and paste the passage.
5. Check and edit the prompts. Use **Save set** to keep an editable copy in the extension library.
6. Select **Webpage** to review the current set, export Markdown, open the source link or send cards and notes to LearnFlow.

## Limits

Local text rules extract up to 20 cards and 8 revision points from up to 12,000 characters. Clear definitions work best. Check drafts before relying on them. The demo, installed extension and LearnFlow maintain separate browser libraries. There is no account, cloud sync, OCR, analytics or remote AI service.
