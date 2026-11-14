# Sprint 1 manual test steps

Run these in the app (`npm run dev`, then http://localhost:5173) at 1440, 1024 and 440 px wide. Use test accounts and synthetic files only. Backend access rules are checked by `node scripts/check-access.mjs` (set `OWNER_EMAIL`, `OWNER_PASSWORD`, `OTHER_EMAIL`, `OTHER_PASSWORD` first), and by the Postman steps in `docs/POSTMAN_SPRINT1.md`.

## Public pages (no sign-in)

1. `/`: no sideways scroll, header on one line, footer shown.
2. `/signin`: Forgot password opens "Reset your password" with the email filled in; sending it shows "Check your email".
3. `/signup/registered-email`, `/signup/external-email`, `/signup/status`: two-panel layout at 1440, stacked below 768, no sideways scroll.
4. External sign-up: fill every field with a dummy MOA PDF and a made-up Control Number, submit. A status code appears while email is not set up. On the status page, the email and code show the application as Submitted. A password under 12 characters is rejected before anything is sent.

## Principal Investigator

1. L05: stat cards and the filter tabs work. Download on a form shows a toast.
2. L06: Continue without all five screening answers shows "Answer all 5 screening questions". Save draft shows the "Draft saved" toast. Cancel opens the discard modal. In Research team, "Work with a group" then "Add to group" opens the modal, which says adding is not available.
3. L07: Submit with no files opens "Required files are missing". An 11 MB file opens "File could not be uploaded". Upload a small PDF for every required row, each through the upload modal with its progress bar; the counter reaches "9 of 9". Replace one file. Submit is disabled until the confirm checkbox is ticked.
4. L08 and L09: "Submission received" appears. On the status page, "Show 1 earlier upload" lists the replaced version.
5. Shell: the account menu shows My account, Help and Sign out; Sign out asks for confirmation. Below 1280 px the menu drawer opens and closes.

## IRB Secretariat (needs the Secretariat login)

1. Applications: the submitted protocol is in the queue. Receive and log opens L16. "Log and continue to completeness" asks for confirmation, then opens L17.
2. L17, confirm: tick "All required files are present" and confirm. A `YYYY-NNN` code is assigned, the Logbook table gets a row with the signed-in member as receiver, and a message says the letter was not emailed while email is not set up.
3. L17, override: choose "Override: mark as incomplete". An empty reason is rejected; with a reason the protocol is returned and the PI gets a notification.
4. A returned protocol does not appear in the Logbook. That is how `review_completeness` is written.

## Co-Investigator (blocked)

Adding a Co-Investigator is not possible yet (no database function). Test the Co-Investigator rules only after that exists: can edit and upload, cannot submit.
