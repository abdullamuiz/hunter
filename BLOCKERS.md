# Blockers: things only Muiz can do

Each entry: what is blocked · what was stubbed · exact steps for Muiz.

1. **GitHub remote** · No repository exists, so nothing has been pushed. · Code is committed locally (branch `main`); a git bundle copy is in the Google Drive folder. · Create an empty repo on GitHub, then in the project folder:
   `git remote add origin https://github.com/<you>/hunter-protocol.git && git push -u origin main`
2. **Firebase project + `.env.local`** · Sign-in, sync and Guilds are built but switched off (`isCloudConfigured()` is false); the app runs in full guest mode and the Guild tab shows a labelled demo guild. · Follow `docs/MULTIPLAYER.md §8` steps 1–4 (project "hunter-protocol", Google sign-in on, Firestore in `asia-south1`, add a Web app), then copy `.env.example` to `.env.local` and paste the six `VITE_FIREBASE_*` values. Restrict the API key to your hosting domain in Google Cloud console.
3. **`firebase login` + deploy** · Never run by the build. · After step 2: `npx firebase login`, then `npx firebase use --add` (pick your project), then `npx firebase deploy --only firestore:rules,hosting` (run `npm run build` first).
4. **GitHub Actions deploy secrets** · `.github/workflows/firebase-hosting.yml` is created but can't run yet. · In the GitHub repo → Settings → Secrets and variables → Actions, add `FIREBASE_SERVICE_ACCOUNT_HUNTER_PROTOCOL` (from `npx firebase init hosting:github`, or a service-account JSON) and the six `VITE_FIREBASE_*` values.

Not blocked: Java was available in the build machine, so the Firestore rules were tested in the Emulator Suite (`npm run test:rules`, 13 tests passing). On your Mac this needs Java installed (`brew install openjdk`) if you want to re-run them.
