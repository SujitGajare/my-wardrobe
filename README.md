# My Wardrobe

A digital wardrobe that picks full outfits from the clothes she already owns. React Native (Expo SDK 58), Android first, iPhone later. No accounts and no servers: photos, body details and outfits stay on her phone.

## What is in it

| Folder | What it does |
| --- | --- |
| `src/app` | The screens (Expo Router) |
| `src/components` | Shared look: colours, fonts, buttons, sheets |
| `src/data` | Her items and profile, photo files, backup |
| `src/vision` | Cutting out the item, guessing its type and colour |
| `modules/wardrobe-vision` | Android code that reads pixels and runs the two models |
| `assets/models` | The models, bundled in the app |

A new photo goes through `src/vision/analyse.ts`: find the item (U2-Net-p), save a see-through cut-out, name the type from the original photo (TinyCLIP), measure the main colour. She confirms everything on the check screen.

## Working on it

```sh
npm install
npm test            # logic tests
npm run typecheck
npx expo run:android
```

The app has its own Android code, so it does not run in Expo Go. To make a file to install on a phone:

```sh
npx expo prebuild -p android
cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

`npx expo export -p web` builds a browser version that is only for checking screens. It needs `onnxruntime-web` loaded on the page as `ort`.

`scripts/build-labels.py` makes `src/vision/labels.json`, the text side of the type model.

## Before the store release

- The Android package name `com.mywardrobe.outfits` can no longer change once the app is on Google Play.
- Release builds are signed with the shared test key. Make a private upload key first.
- Show the licences of the parts the app uses, including TinyCLIP (MIT) and U2-Net (Apache 2.0).
- iPhone: `modules/wardrobe-vision` still needs its Swift half.
