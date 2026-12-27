# Manila Prime Manager v0.1.10

**Release date:** November 21, 2026

**Status:** Candidate; not published

## Improvements

- Refreshes API-backed data more promptly after writes, when returning to the app, and while the app is active.
- Reduces eager route prefetching to improve navigation responsiveness.
- Keeps the official unit order consistent in the calendar and units page.
- Allows viewers to read supported operational pages while retaining staff/admin-only write access.
- Uses Application Default Credentials in Cloud Functions when no explicit service account is configured and excludes local service-account files from deployment bundles.
- Keeps public iCalendar feeds accessible to calendar providers while protecting management endpoints.

## Bug fixes

- Prevents display-only `official-*` calendar placeholders from being selected or submitted as booking unit IDs.
- Rejects missing and synthetic unit IDs before attempting a Firestore booking write.
- Preserves booking unit names and actual stay dates in guest authorization PDFs, restores the house rules and guest-handling policy, and tolerates a missing optional signature image.
- Aligns the root Zod dependency with Genkit's Zod 3 dependency range.

## Distribution

- Windows x64 NSIS installer: `Manila Prime Manager_0.1.10_x64-setup.exe`
- Tauri updater signature: `Manila Prime Manager_0.1.10_x64-setup.exe.sig`
- SHA-256: to be filled after the final signed artifact is built and verified.

## Known limitations

- Live Firebase authentication, Firestore CRUD, booking persistence, and dashboard refresh have not been verified against a staging project.
- The installer has not been installed and tested in an isolated Windows environment.
- The GitHub CLI credential is invalid in the current environment; no tag push or release publication has occurred.
