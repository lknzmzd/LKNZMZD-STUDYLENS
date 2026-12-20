# LKNZMZD StudyLens

**Version 1.1.0** · Chrome extension, interactive study website and LearnFlow companion.

Highlight an educational passage and practice with editable flashcards, a quiz or revision notes. The extension's **Webpage** button brings the set into a full tab for LearnFlow transfer, Markdown export and links to the original article. The homepage also offers an interactive reader, the extension download, support and privacy details.

**[Connect this repository to Cloudflare Pages](docs/CLOUDFLARE.md)** · [LearnFlow transfers](docs/LEARNFLOW.md) · [Privacy](docs/PRIVACY.md) · [Testing](docs/TESTING.md)

## Run it

Use Node.js 22. The build has no package dependencies.

```sh
npm run build
python3 -m http.server 4180 --bind 127.0.0.1 --directory dist
```

Open [the local site](http://127.0.0.1:4180/) and try the astronomy card. Choose **Try the demo** to use the sample reader, or open **More options → New set** to paste your own passage. The downloadable Chrome package is built from the same commit.

| Output | Purpose |
| --- | --- |
| `dist/` | Complete Cloudflare Pages build including a 404 page and security headers |
| `release/chrome/` | Unpacked Chrome extension with its bundled webpage and practice reader |
| `release/LKNZMZD-StudyLens-1.1.0-Chrome.zip` | Installable extension archive, also served from the website |
| `release/LKNZMZD-StudyLens-1.1.0-Cloudflare.zip` | Static output for a separate Direct Upload project |

## Install on desktop Chrome

1. Download the Chrome ZIP from the site and extract it, or build the project locally.
2. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.
3. Choose the extracted folder containing `manifest.json`, or select the generated `release/chrome/` directory. Pin the extension. The manifest targets Chrome 116 or later.
4. Highlight complete sentences on a regular web page and click the StudyLens icon or the right-click command. For unsupported pages use **More options → New set** and paste the passage.
5. Check the prompts and edit them as needed. Use **Save set** to keep an editable copy in the extension library. Save again after changes.
6. Select **Webpage** to review the current set, export Markdown, open the source link or send cards and notes to LearnFlow. Transfer is optional.

To update an existing unpacked installation, first export important sets. Replace the extension files in the original folder, keep the same folder path and click **Reload** in Chrome. A different unpacked extension ID can create a separate library.

## Limits

Local text rules extract up to 20 cards and 8 revision points from up to 12,000 characters. Clear English definitions work best. Other passages may yield fill-in-the-blank prompts. The quiz uses other cards as choices or grades typed answers by normalized text. Check the drafts before relying on them.

The demo, installed extension and LearnFlow maintain separate browser libraries. There is no account, cloud sync, OCR, analytics or remote AI service. A website update changes future downloads. Existing unpacked installations need a manual reload.

## Source layout

- `extension/` contains the side panel, selection worker, website, private set transfer and LearnFlow adapter.
- `demo/` holds the practice reader layout and styles. The astronomy diagram comes from `scripts/sky.mjs`.
- `site/` contains public hosting files. `scripts/build.mjs` generates the two ZIP files and builds the website from an explicit file list.
- `tests/` contains the Node test suite. Run `npm test` before editing the transfer or selection logic.

DM Sans and Lora include their license notices under `extension/fonts/`. Lucide's license is under `extension/icons/`.
