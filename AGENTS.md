# Architecture rules

- Browser capability detection lives in a shared utility and provider consumed by Settings and the global warning, so both surfaces always report the same results.
- Browser warnings remember dismissal for the current session and unsupported-feature set, with an in-memory fallback when storage is blocked.
- The browser compatibility provider owns saved scan history so Settings and the global warning share the same current check results.
- Shared stock arithmetic preserves negative on-hand quantities across sales and receipt rollback so Inventory reflects actual shortages.
- Auto-post financial entries from source-document database triggers keyed by source type and ID, keeping reports synchronized and duplicate-safe.
- PIN enable/change/disable transitions use a shared tested utility so each action follows the correct verification path.- PIN enrollment goes through src/lib/pinProfile.ts (ensure profile row, store PIN, then flip pin_enabled) so the status never claims a PIN that was not saved.
- PIN database functions call pgcrypto via the extensions schema, and verify_pin accepts the service role so the pin-auth function can check PINs.
- Scope shared compact screen spacing to PageTransition's compact-page class; keep authentication, portalled dialogs and print layouts isolated to preserve their usability.
- Use Card data-slot markers for shared density overrides so header/content spacing stays consistent without shrinking controls or chart canvases.
