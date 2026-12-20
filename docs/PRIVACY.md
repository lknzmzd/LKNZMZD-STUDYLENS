# StudyLens 1.1 privacy notes

The extension processes selected text locally. It contains no analytics, advertising, external AI calls or remotely hosted scripts.

## Data on this device

- The toolbar or context menu captures the selected text, tab title and web address on request. The source link excludes credentials, query parameters and fragments. The path and page title may still identify private material.
- The current draft and quiz are kept in extension session storage for the active window. **More options → Close current set** clears that draft. Saving a set places the passage, notes, cards and source information in extension local storage. Use **Library → Remove saved set** to remove a saved copy. Close its draft separately if still displayed.
- The website’s practice reader uses browser local storage for its own saved sets. Storage for downloaded HTML files can vary by browser. If saving is blocked, use Markdown export.
- Exports and local data are unencrypted. Clipboard copies and downloads are under your control. Avoid confidential passages.

## Optional connection

The **Webpage** button uses a separate extension tab for a loaded set. Its temporary key expires after two minutes and is removed when read. If you close a tab before it loads, the next handoff can clean up expired keys. The copy in an open page is independent of later edits. Close the tab to discard it. With an empty panel, the configured site may open directly. Website hosting receives the normal page request.

**Send to LearnFlow** opens or reuses the configured study site. The site receives a local copy of the title, subject, topic, notes, questions and answers and, when included, the source link. These can contain much of the original text. The transfer does not include quiz scores or a separate raw passage. The site can access its own local storage. Visiting the site makes normal web requests. StudyLens does not upload the set to a remote API.

Use **Webpage → Privacy → Revoke LearnFlow access** to withdraw the optional permission. Remove transferred items within LearnFlow itself. Chrome profile changes, clearing data and uninstalling extensions can remove local material. Keep exports of important sets.

| Permission | Use |
| --- | --- |
| `activeTab` | Read a selection after the user invokes the extension |
| `scripting` | Run the selection reader and the optional LearnFlow transfer |
| `contextMenus` | Offer a command when text is selected |
| `sidePanel` | Display the study tools alongside a page |
| `storage` | Store the window draft and explicit saves |
| Optional `https://learnflow.lknzmzd.com/*` | Find a matching study tab and transfer a user-approved set |

No all-sites host access, browsing history, clipboard reading, download-management or account permissions are requested.
