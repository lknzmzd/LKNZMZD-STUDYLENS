# Transfer a study set to LearnFlow

The companion targets [LearnFlow v0.3.0](https://github.com/lknzmzd/LKNZMZD-LEARNFLOW/tree/746aff1c31c87182a7b014c6821b6b62806dbf18) and the site at [learnflow.lknzmzd.com/study/](https://learnflow.lknzmzd.com/study/). The site keeps data in the current browser profile. Direct transfer requires a compatible deployed workspace and uses its version 3 local data format. No LearnFlow deployment changes are needed for that version.

## First transfer

1. In LearnFlow, finish editing. Open **Library** and keep at most one study tab open. If you have important material, use **Backups → Download backup** for a separate copy before the first transfer.
2. In StudyLens, check the notes and card answers, then choose **Webpage → Send to LearnFlow**.
3. Check the title, add an optional subject and topic, and decide whether to include the source URL. Select **Add to LearnFlow**. Chrome may ask for access to the LearnFlow site.
4. After the confirmation, choose **View in LearnFlow**. The study tab reloads to display the new source. If no tab was open, the extension opens one.
5. Open **Review** in LearnFlow. New cards are due immediately. Rate them there to set future reviews.

A transfer makes one independent copy. Quiz scores, draft status and future edits stay in StudyLens. Deleting a set in one app leaves the other copy intact. LearnFlow retains its original review data and assigns the new cards their own schedule. To correct a card you have already sent, edit it in LearnFlow. Repeated attempts with the same set ID or an identical source title and note text are rejected.

## What to do if the transfer fails

| Message or symptom | Action |
| --- | --- |
| Site permission declined | Send again if you want to grant access, or use the Markdown path below. |
| Incompatible workspace or site unavailable | Verify that the study page loads. The transfer recognizes the v0.3.0 controls and version 3 data. A previous workspace format may require an ordinary edit from LearnFlow to complete migration. |
| Open editor, review session, multiple tabs or a concurrent change | Finish the edit or review, close extra study tabs and reload the library. |
| Storage full | Keep a Markdown copy and check your available browser storage. |
| Missing confirmation | Check the LearnFlow library before trying again. |

### Markdown route for the demo or extension

Choose **Markdown** on the webpage or **More options → Download Markdown** in the side panel. In LearnFlow select **Import document**, choose the downloaded file, review its contents and save. This imports one readable document with questions, answers and notes. To schedule cards, use LearnFlow’s card editor or check its suggestions. **Backups → Replace workspace** replaces the entire library and is unnecessary for this workflow.

## Implementation notes

The extension requests access to the one LearnFlow host after a user action. A packaged function runs in the isolated world on the exact HTTPS study path. It checks the page state, rejects open dialogs or incompatible data, and requests the same Web Lock as LearnFlow when supported. It reads the site’s current storage snapshot and appends the source and card records in memory. It checks for changes before a single storage write. Existing documents, references, review records, and card schedules are preserved. No existing study content is returned to StudyLens.

This integration depends on LearnFlow’s local schema and page controls. Re-run the integration suite when updating LearnFlow. For a future schema change, consider adding a versioned import handler to the site before changing this adapter.
