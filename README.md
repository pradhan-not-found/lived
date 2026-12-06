<p align="center">
  <img src=".github/banner.png" alt="Lived — Every dot is a day you lived." width="100%">
</p>

<p align="center">
  <img src=".github/logo.png" width="56" height="56" alt="">
  <br>
  <b>Lived</b> · Every dot is a day you lived.
</p>

<p align="center">
  <a href="https://github.com/pradhan-not-found/lived/releases/latest/download/lived.apk"><img alt="Download for Android" src="https://img.shields.io/badge/Download-Android-0b0b0f?style=for-the-badge&logo=android&logoColor=white"></a>
  <img alt="iPhone coming soon" src="https://img.shields.io/badge/iPhone-Coming%20soon-e5e5ea?style=for-the-badge&logo=apple&logoColor=8b8b93&labelColor=f2f2f2">
  <a href="https://github.com/pradhan-not-found/lived/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/pradhan-not-found/lived?style=for-the-badge&color=5DB5EC&label=Release"></a>
</p>

---

Lived draws your day, month, year and life as dots and keeps them on your Home Screen and Lock Screen.

- **Four views:** Life, Year, Month and Day. Show a percentage or what is left.
- **Touch the dots:** drag across the grid to see the date or age of any dot.
- **Widgets:** Home Screen and Lock Screen widgets that update on their own.
- **Private:** no account, no analytics. Everything stays on your phone.

## Install on Android

1. Download [`lived.apk`](https://github.com/pradhan-not-found/lived/releases/latest/download/lived.apk) on your phone.
2. Open it. If Android asks, allow installs from your browser.

Every version, with notes and SHA-256 checksums, is on the [Releases page](https://pradhan-not-found.github.io/lived/releases/).

## Development

Expo SDK 58, Expo Router, React Native.

```bash
npm install
npx expo start          # web works out of the box
npx expo run:android    # widgets need a development build
```

The landing page lives in [`landing/`](landing) (Next.js, exported as a static site).

## Releasing

Releases are built by GitHub Actions.

| What | How |
| --- | --- |
| Android APK | Push a tag `vX.Y.Z`. [`android-release.yml`](.github/workflows/android-release.yml) builds the APK and publishes it as a GitHub Release. |
| Website | Push to `main` with changes in `landing/`. [`pages.yml`](.github/workflows/pages.yml) deploys it to GitHub Pages. |

To sign with your own key, add the repository secrets `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD`.

## License

[MIT](LICENSE)
