# Deploy StudyLens with Cloudflare Workers

This repository is configured for **Cloudflare Workers Static Assets** (not Pages). The Worker serves the static website and Chrome download from `dist/`. There is no API, database, secret, or server-side runtime in this release.

## Exact Workers Builds settings

| Dashboard field | Value |
| --- | --- |
| Worker name | `lknzmzd-studylens` |
| Production branch | `main` |
| Root directory | `/` (repository root; leave blank if blank means root) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Build output | `dist/` (configured in `wrangler.jsonc`) |
| Node.js | `22` |
| Framework preset | `None` / `Other` |
| Environment variables | None required |
| Secrets | None required |

Do not set a Pages output directory in a Pages project for this setup. The Wrangler configuration deploys the contents of `dist/` as Worker static assets.

## Connect the GitHub repository

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Open **Workers & Pages** and choose **Create** / **Create application**.
3. Choose **Workers** and the Git integration / **Connect to Git** option (not Pages Direct Upload).
4. Authorize the Cloudflare GitHub App for the repository `lknzmzd/LKNZMZD-STUDYLENS`.
5. Select `main` as the production branch.
6. Enter the exact build and deploy commands from the table above. Keep the root at the repository root.
7. Save and deploy. Cloudflare should read `wrangler.jsonc` and create the Worker named `lknzmzd-studylens`.
8. Check the latest deployment in the Worker dashboard. A successful deployment should be available on the Worker's `.workers.dev` hostname.

Workers Builds should redeploy production when a commit is pushed to `main`. Feature branches can be used for preview deployments if enabled for the project.

## Which domain should I use?

**Recommended production address: `studylens.lknzmzd.com`.**

Use this subdomain because it clearly belongs to the LKNZMZD product family and leaves the root domain and your other apps untouched. In the Worker dashboard open **Settings → Domains & Routes → Add → Custom Domain**, enter `studylens.lknzmzd.com`, and follow Cloudflare's DNS/TLS prompts. The `lknzmzd.com` zone must be active in the same Cloudflare account. Do not manually replace existing records for `lknzmzd.com`, `learnflow.lknzmzd.com`, or other applications.

If your domain is not managed by this Cloudflare account, use the generated `lknzmzd-studylens.<your-workers-subdomain>.workers.dev` address until the domain is added and active. Do not use the earlier private `*.chatgpt.site` preview as a production domain.

## Extension website button

The extension uses a bundled webpage to display the current study set privately. The set is handed off inside the extension and is not placed in a public website URL or sent to the hosting server. When the side panel is empty, the Webpage button can open the configured live site. After attaching the custom domain, set the build variable `STUDYLENS_ORIGIN` to `https://studylens.lknzmzd.com` if you want new extension builds to open that site when no set is active. It must be an HTTPS origin with no path, query or fragment. Rebuild, download the Chrome ZIP, and reload the extension to apply the updated link.

## Verify the deployment

- Open `https://studylens.lknzmzd.com/` after the custom domain is active.
- Open `/practice.html` and flip the sample card.
- Download `/downloads/StudyLens-Chrome.zip`; confirm it is a valid ZIP.
- Check the privacy page and 404 route.
- Install the downloaded extension in a clean Chrome profile and test selection capture, the Webpage button, Markdown export, and optional LearnFlow transfer.

## Rollback and updates

Use the Worker's **Deployments** view to roll back to a previous successful deployment. Fix or revert the GitHub commit so the next deployment remains reproducible. Push future updates to `main`; Workers Builds will build and deploy using the committed Wrangler configuration.

## Important distinction

Cloudflare Pages and Cloudflare Workers are separate deployment products with different build/deploy configuration. This repository now targets **Workers Builds** using Wrangler. Do not create a Pages project for this same deployment unless you intentionally choose to switch back to Pages.
