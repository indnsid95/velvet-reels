# Velvet Reels

A pretend-money slot game with 290 machines, for Android and the web. No ads, no real money.

## First-time setup

1. **Add the signing key first.** In the repository, open **Settings**, then **Secrets and variables**, then **Actions**, then **New repository secret**. Name it `SIGNING_KEY`. For the value, paste everything in `signing-key.txt`. Never upload that file here.
2. **Upload the files.** Go to **Code**, choose **uploading an existing file**, and drag in everything from this folder, including `img`, `fonts`, `android` and `.github`. Press **Commit changes**.
3. **Watch it build.** Open **Actions**. After a few minutes there is a green tick, and `velvet-reels.apk` is under **Releases**.

To also play it as a web page, and for Google sign-in in the app: **Settings**, **Pages**, source **Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.

## Send out an update

Upload the changed files with the same names. GitHub builds a new APK and puts it under Releases by itself. The app then shows a "New update" window. The player taps it, downloads the file and opens it. Money and level stay.

This works only while the repository is public and the signing key stays the same. Keep `signing-key.txt` somewhere safe: without it, the app can never be updated on phones that already have it.

## Google sign-in

Players can sign in with Google (Lobby, **Save**) to share one game between their devices. It uses the Firebase project named in `google-config.js`. In the Firebase console:

1. **Authentication**, **Sign-in method**: turn on **Google**.
2. **Authentication**, **Settings**, **Authorized domains**: add `your-name.github.io`.
3. **Firestore**: create a database in production mode, and publish the text of `firestore.rules` under **Rules**. It lets each player reach only their own save.

The Android app signs in through the website, so keep GitHub Pages turned on.

## Google Play

Google Play sends out updates itself and does not allow apps that update from elsewhere. For a Play version, set `REPO` to nothing in `.github/workflows/apk.yml`, which turns the update window off. Play also needs an AAB file instead of an APK.

## Files

- `index.html`, `game.js`, `engine.js`, `data.js`, `music.js`, `img`, `fonts`: the game
- `google.js`, `google-config.js`, `firebase.js`, `signin.html`, `firestore.rules`: Google sign-in and online saving
- `update.js`, `sw.js`: the update window, and offline play on the web
- `android`: the Android app around the game, and the script that builds it
- `.github/workflows/apk.yml`: tells GitHub to build after every push
