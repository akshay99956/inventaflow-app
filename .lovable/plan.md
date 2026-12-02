# Complete PIN login

## What will change
- Keep PIN setup, change, and disable controls in Profile; keep the Security page as a status and shortcut.
- Correct the Profile flow so a verified current PIN disables PIN login when the user turns it off, while the separate Change action starts a new PIN flow.
- Make PIN setup, changes, and reset confirm both six-digit entries, handle failed saves clearly, and update the displayed enabled status only after the save succeeds.
- Ensure account creation never reports PIN login as enabled unless the PIN was successfully stored. Keep the existing password sign-in fallback and make disabled PIN sign-in fail clearly without revealing whether an account exists.
- Preserve server-side PIN hashing, the five-attempt/five-minute lockout, and PIN login activity history.

## How it will be checked
- Verify setup and enabled status, sign out and sign in with the PIN, reject an incorrect PIN, change the PIN, disable it, and restore it through the password-based recovery flow.
- Confirm Security status matches Profile and password sign-in remains available.

## Technical details
- Update the existing Profile and Auth flows and the PIN sign-in function only where needed; no new database table is expected.
- Add focused checks for the enable/change/disable state transitions and run the relevant existing tests.