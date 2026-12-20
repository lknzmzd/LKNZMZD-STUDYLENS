# Deploy StudyLens on Cloudflare Pages

This guide connects [lknzmzd/LKNZMZD-STUDYLENS](https://github.com/lknzmzd/LKNZMZD-STUDYLENS) to **your Cloudflare account**. Use Git integration for continuing updates. The site has no database, Worker, API key or server process. The private preview is a separate deployment.

## Build settings

| Setting | Value |
| --- | --- |
| Provider | GitHub |
| Repository | `lknzmzd/LKNZMZD-STUDYLENS` |
| Suggested Pages project | `lknzmzd-studylens` if available |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank for the repository root |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js | 22, selected by `.node-version` |
| Required secrets | None |

## Connect GitHub once

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/). Select the account that should own StudyLens.
2. Go to **Workers & Pages → Create application**. Choose **Continue to Pages** or the Pages **Get started** link, then **Import an existing Git repository**.
3. Choose GitHub and select **lknzmzd/LKNZMZD-STUDYLENS**. If Cloudflare requests GitHub access, limit it to this repository. If the repository is missing, review the Cloudflare GitHub App's repository access.
4. Apply the settings above. If you see a required Wrangler deploy command, return to **Pages**. The project is configured for Pages Git integration.
5. Choose **Save and Deploy**. Open the production URL from **Deployments** once the build succeeds. Record the exact assigned hostname. Project names can have a suffix if the preferred name is unavailable.
6. Confirm **Settings → Build → Branch control** shows `main` as production with automatic production deployments enabled. Future pushes to `main` will build and publish. Other branches can use previews.

The build runs the tests first. The site root contains the homepage, an interactive reader, the ZIP at `/downloads/StudyLens-Chrome.zip`, local fonts and static assets. Only `dist` is published. Source, tests and credentials stay outside it.

## Webpage button and optional domain

With no active set, **Webpage** opens the hosted site when a live origin was configured at build time. For a production Pages build the script reads `CF_PAGES_URL` and uses the matching project’s stable Pages host. Without an origin it opens the bundled webpage.

With a set open, the extension always opens the bundled version in an extension tab. It carries a short-lived random identifier, keeping your cards, title and article URL out of web requests. The webpage can open LearnFlow, send a reviewed copy, open the original article and download Markdown. **Online version** opens the configured deployment without transmitting a set.

To use the suggested address `studylens.lknzmzd.com` after confirming control of the domain:

1. Open the Pages project and select **Custom domains → Set up a custom domain**.
2. Enter the subdomain, follow the DNS prompt and check for conflicting records before making a change. For external DNS, point only the `studylens` CNAME at the exact Pages hostname after adding the domain to Pages. Leave LearnFlow and the apex domain unchanged.
3. After the domain is active over HTTPS, add the production build variable `STUDYLENS_ORIGIN` with the value `https://studylens.lknzmzd.com`. This public variable accepts only a bare HTTPS origin. It contains no credentials.
4. Retry the production build. Download the new extension ZIP and reload the unpacked extension so its website button uses the custom address.

## Verify the release

- Compare the production deployment's commit with the latest successful `main` commit.
- Flip the first astronomy card, select another card, open **Try the demo**, answer a quiz question and view **Notes**.
- Open **Get for Chrome** and download the ZIP. Unzip it and check that `manifest.json` is at the top level and shows version 1.1.0.
- Install in a test Chrome profile. Select a passage, click **Webpage** and check the title and cards. Confirm that nothing appears in LearnFlow until **Add to LearnFlow** is selected and access is granted.
- Check **Privacy**, **GitHub**, **Support**, **Open LearnFlow** and the study guide. Verify a missing path shows the StudyLens 404 page.

## Updates and recovery

For a bad release, open **Deployments**, find a previous successful production deployment and choose **Rollback to this deployment**. Fix or revert the source on GitHub so the next build contains the correction. A website rollback does not change installed extension files.

For a separate manual deployment, create a **Direct Upload** Pages project and upload the Cloudflare ZIP, which has `index.html` at its root. This manual workflow has no automatic Git builds. Use a Git-integrated project for the primary site. Do not upload the Chrome archive as a website.

## Cloudflare references

- [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Static HTML deployment](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Branch deployment controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)
- [Build environment variables](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Headers](https://developers.cloudflare.com/pages/configuration/headers/)
- [Rollback a deployment](https://developers.cloudflare.com/pages/configuration/rollbacks/)
