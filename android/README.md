# Nukem for Android

A native Android client for NUKEM_COMMAND, written in Kotlin with Jetpack
Compose and Material 3. It talks to the same server as the website through the
JSON API under `/api/v1` (see `src/app/api/v1`).

## What's in it

- **Shop**: catalogue grid with pull-to-refresh and the DEFCON level.
- **Product**: details, add to cart with a quantity stepper, field reports
  (reviews) with a bottom sheet to file or edit yours, related assets.
- **Cart**: swipe to remove (with undo), quantity steppers, totals.
- **Checkout**: recipient and drop zone, country picker (banned countries are
  marked), card or crypto, coupons, and the two-person rule for high-yield
  items: hold both launch keys at once, one thumb each.
- **Orders**: history and live shipment tracking that refreshes until the
  package is delivered.
- **Account**: sign in or register, commendations (achievements), change
  password, sign out, and an optional switch to Material You wallpaper colors.
- **Easter egg**: tap the "Nukem" title on the shop screen seven times, the
  way you unlock Android's developer options.

The cart is kept on the phone, like the website keeps it in the browser.

## Requirements

- Android Studio (latest stable), or JDK 21 and the Android SDK command-line
  tools.
- Android SDK Platform 37.1 (`platforms;android-37.1`). The app runs on
  Android 8.0 (API 26) and newer.

## Build and run

Open the `android/` folder in Android Studio and press Run, or from a
terminal:

```sh
cd android
./gradlew installDebug        # builds and installs on a connected phone or emulator
./gradlew assembleDebug       # just builds app/build/outputs/apk/debug/app-debug.apk
./gradlew testDebugUnitTest   # unit tests
```

By default the app talks to the live site, `https://nukem-next.vercel.app`.
To point it at a local server instead, pass the base URL when building:

```sh
# Emulator: 10.0.2.2 is the host machine
./gradlew installDebug -Pnukem.apiBaseUrl=http://10.0.2.2:3000

# Phone over USB: forward the port, then use localhost
adb reverse tcp:3000 tcp:3000
./gradlew installDebug -Pnukem.apiBaseUrl=http://localhost:3000
```

Plain HTTP is only allowed to `10.0.2.2` and `localhost`
(`app/src/main/res/xml/network_security_config.xml`).

## Release builds

`./gradlew assembleRelease` produces an unsigned, minified APK in
`app/build/outputs/apk/release/`. Sign it with your own keystore (Android
Studio: Build > Generate Signed App Bundle or APK) before installing or
publishing it.

## How it fits together

```
app/src/main/java/com/nukemnext/app/
  NukemApplication.kt   app-wide objects: HTTP client, API, session, cart
  MainActivity.kt       edge-to-edge activity hosting the Compose UI
  data/                 API client (OkHttp + kotlinx.serialization), models,
                        session and cart storage (DataStore)
  ui/NukemApp.kt        bottom navigation and the navigation graph
  ui/<screen>/          one folder per screen, each with its ViewModel
  ui/theme/             Nukem colors (cyan and crimson on obsidian)
```

Sign-in returns a token signed with the server's `SESSION_SECRET`, valid for
30 days. The app sends it as `Authorization: Bearer <token>`. Changing the
password signs out every other device, phones included. Classified clearance
is sent as `X-Nukem-Clearance: granted`, the app's version of the website's
clearance cookie.
