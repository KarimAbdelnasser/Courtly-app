# Courtly — Android (native)

Native Android app for Courtly padel booking. **Java + framework UI, no
WebView, no third-party dependencies** (networking is `HttpURLConnection`,
JSON is `org.json`). This keeps the APK tiny and avoids dependency/supply-chain
risk; add a library only with a justification recorded in `app/build.gradle`.

| Setting | Value |
|---|---|
| applicationId | `app.courtly` (confirm before first Play upload — it can never change) |
| minSdk / compileSdk / targetSdk | 24 / 36 / 36 |
| versionName / versionCode | 1.0.0 / 1 |
| Permissions | `INTERNET` only |
| Network | HTTPS only (`usesCleartextTraffic=false` + network security config) |
| Languages | English + Arabic (`values-ar`), `supportsRtl=true` |
| Theme | Deep green/ink + lime-volt, light/dark follows system |
| Release | R8 minify + resource shrinking, ProGuard rules in `app/proguard-rules.pro` |

## API configuration

Default base URL is the **placeholder** `https://courtly-app.onrender.com`
(set in `app/build.gradle` as `BuildConfig.API_BASE_URL`). Override it either:

- at build time: `./gradlew assembleDebug -PcourtlyApiBaseUrl=https://api.example.com`
  (or set `courtlyApiBaseUrl` in `gradle.properties`), or
- at runtime: edit the "Server URL (advanced)" field on the sign-in screen
  (persisted; HTTPS required).

Endpoints used (Bearer JWT auth after login/register):

```
POST   /api/auth/login | /api/auth/register   {email,password[,name]} -> {token,user}
GET    /api/venues
GET    /api/availability?venueId=&date=yyyy-MM-dd
POST   /api/holds                             {slotId}
POST   /api/holds/:id/confirm
GET    /api/bookings/me
DELETE /api/bookings/:id
GET    /api/open-games
POST   /api/open-games/:id/join               (assumed — confirm against backend)
```

Response parsing is lenient about wrappers (`[...]`, `{data:[...]}`,
`{venues:[...]}` etc.) and field-name variants, so minor backend shape
differences should not break the app. The JWT is stored encrypted with an
AES-GCM key in the Android Keystore (`Session.java`); backups are disabled.

## Build

Requires JDK 17 and the Android SDK (API 36 platform + build-tools) — easiest
via Android Studio, which installs both.

### Android Studio
1. Open this `android/` folder in Android Studio and let it sync
   (it will download Gradle 8.13 / AGP 8.13.0 and may offer to generate the
   Gradle wrapper jar — accept; see note below).
2. Run on a device/emulator with the ▶ button, or
   **Build → Build App Bundle(s) / APK(s)**.

### Command line
```bash
cd android
./gradlew assembleDebug        # debug APK -> app/build/outputs/apk/debug/
./gradlew bundleRelease        # signed AAB for Play -> app/build/outputs/bundle/release/
./gradlew assembleRelease      # signed release APK (direct distribution/testing)
```

> **Wrapper note:** `gradle/wrapper/gradle-wrapper.properties` is included,
> but the binary `gradle-wrapper.jar` + `gradlew` scripts could not be
> generated in the environment where this skeleton was authored (no JDK /
> Gradle installed). Generate them once with any local Gradle
> (`gradle wrapper --gradle-version 8.13`) or by opening the project in
> Android Studio, then commit the generated files.

## Release signing (Play-ready)

1. Create a keystore once (keep it backed up and secret — losing it means
   losing the ability to update the app unless enrolled in Play App Signing):
   ```bash
   keytool -genkeypair -v -keystore courtly-release.jks -alias courtly \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. `cp keystore.properties.example keystore.properties` and fill in the real
   path/passwords. `keystore.properties` and `*.jks` are gitignored — never
   commit them.
3. `./gradlew bundleRelease` produces the signed AAB to upload to Play Console.
   Without `keystore.properties`, release builds are unsigned (debug still works).
4. Bump `versionCode` (and `versionName`) in `app/build.gradle` for every upload.

## Project structure

```
android/
  build.gradle / settings.gradle / gradle.properties
  keystore.properties.example     # template only, no secrets
  app/
    build.gradle                  # SDK levels, signing, minify/shrink, API URL
    proguard-rules.pro
    src/main/
      AndroidManifest.xml         # INTERNET only, RTL, HTTPS-only
      java/app/courtly/
        MainActivity.java         # all screens (auth, venues, detail/slots,
                                  #   bookings, open games)
        Api.java                  # HttpURLConnection client + JSON helpers
        Session.java              # Keystore-encrypted JWT + base URL
        Theme.java                # deep-green/volt palette, light+dark
        Ui.java                   # cards/buttons/chips/inputs factory
        CourtlyApp.java
      res/
        values/ values-ar/ values-night/   # strings EN/AR, themes
        drawable/ic_launcher_foreground.xml
        mipmap-anydpi*/           # adaptive icon (+ pre-26 fallback)
        xml/network_security_config.xml
```

## Deferred / not in this skeleton

- Payments, push notifications, maps/location, profile editing, password reset.
- Offline caching, pagination, image loading (venue photos) — would justify
  the first dependencies if/when needed.
- Screen-state restore across activity recreation (e.g. toggling system
  dark mode returns to the venues screen; the session itself persists).
- Automated tests (unit/UI) and CI.
- Final Play assets: store listing, screenshots, privacy policy, data-safety
  form, and confirming `applicationId` + the real API base URL.
- The open-games join endpoint shape (`POST /api/open-games/:id/join`) is an
  assumption to confirm against the backend; failure is handled gracefully.
