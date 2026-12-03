# Blockers: things only Muiz can do

Each entry: what is blocked · what was stubbed · exact steps for Muiz.

1. ~~Review and merge the step PRs~~ · Done: PRs 1–15 merged into `main`.
2. ~~Firebase project~~ · Done: project `hunter-protocol-levelingup` (`.firebaserc` and the workflow point at it). `.env.local` holds the web config on the build machine; on your Mac, copy `.env.example` to `.env.local` and paste the same six values.
3. **Firebase console checks** · In project `hunter-protocol-levelingup`: Authentication → Sign-in method → **Google** on; Firestore created in `asia-south1` and the contents of `firestore.rules` published under Firestore → Rules. Restrict the API key to `hunter-protocol-levelingup.web.app` and `localhost` in Google Cloud console → Credentials.
4. **GitHub Actions deploy secrets** · Until these exist the deploy job fails (tests and build still pass). In the GitHub repo → Settings → Secrets and variables → Actions, add the six `VITE_FIREBASE_*` values, and run `npx firebase init hosting:github` on your Mac to create `FIREBASE_SERVICE_ACCOUNT_HUNTER_PROTOCOL_LEVELINGUP`. If it prints a different secret name, tell Claude so the workflow can be updated.

Not blocked: Java was available in the build machine, so the Firestore rules were tested in the Emulator Suite (`npm run test:rules`, 13 tests passing). On your Mac this needs Java installed (`brew install openjdk`) if you want to re-run them.

5. **Google sign-in on phones (optional hardening)** · The app now signs in with a popup, so no setting is needed. If sign-in still fails on a phone browser that blocks third-party storage, make the auth domain match the app domain: in `.env.local` and the GitHub secret set `VITE_FIREBASE_AUTH_DOMAIN=hunter-protocol-levelingup.web.app`, then in Google Cloud console → Credentials → the Web OAuth client, add `https://hunter-protocol-levelingup.web.app/__/auth/handler` to Authorized redirect URIs.

6. **Push notifications with the app closed (later)** · Today the warnings show while the app is open, plus calendar alarms (Vitals → Reminders → Daily Quest .ics). Real push needs Firebase Cloud Messaging and a scheduled Cloud Function, which needs the Blaze (pay-as-you-go) plan. Steps when ready: upgrade the project to Blaze, then ask Claude to add FCM (a VAPID key from Project settings → Cloud Messaging goes in `.env.local` as `VITE_FIREBASE_VAPID_KEY`).
