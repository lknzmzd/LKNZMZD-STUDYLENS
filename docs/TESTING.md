# Release checks

## Automated

Run `npm run build` on Node.js 22. The build runs 16 tests and generates the website and both ZIP files. The tests cover the study engine, URL cleanup, empty and oversized input, Unicode, manifest, mocked toolbar and context-menu capture, permission denial, duplicate detection, concurrency and quota errors. Webpage tests check the empty panel fallback, one-time local transfer, failure cleanup, expiry and isolation of the panel from external links.

To check archive integrity, run the following from the repository root after building.

```sh
python3 -m zipfile -t release/LKNZMZD-StudyLens-1.1.0-Chrome.zip
python3 -m zipfile -t release/LKNZMZD-StudyLens-1.1.0-Cloudflare.zip
```

## Browser verification

The 1.1 release preview was checked in a browser. The homepage displayed the sample deck, the first card flipped to Saturn, the install dialog triggered a ZIP download, the quiz link opened a sample question, the correct answer was graded and the Notes tab displayed the source facts.

The underlying LearnFlow adapter was previously exercised against v0.3.0 source in an isolated profile with simulated Chrome messaging. The current unit tests check the storage and permission guards. These checks do not certify a native Chrome installation, live account, DNS or production LearnFlow transfer.

## Before public distribution

1. Load `release/chrome` as an unpacked extension in a clean Chrome profile.
2. Select two complete sentences on a regular web page and invoke the toolbar. Repeat with the context menu on another page. Check the paste fallback on a restricted page.
3. Edit, save and reopen the set. Click **Webpage**. Confirm that the tab has an extension URL, the current title and cards, and no selected text in its address. Reload to verify the temporary handoff cannot be used twice.
4. Open a test LearnFlow library. Add one example card and review it. Return to Library.
5. In StudyLens, choose **Webpage → Send to LearnFlow**. Check the optional link setting. Decline access first. Try again, grant permission and verify that the existing card and history stay intact. Try sending the same set again.
6. Revoke site access under **Privacy** in the extension webpage. Confirm local set creation and Markdown exports continue working.
7. Test a production download with no active set and verify that the button opens the intended host. Follow the [Pages setup guide](CLOUDFLARE.md) for deployment checks.
