# Contributing to Fivida Collage

Thanks for wanting to help. Fivida is a small, focused desktop app; please keep changes aligned with that.

## Development

Requirements: Node.js 20.19+, Rust 1.77+, Visual Studio Build Tools with C++ workload.

```bash
npm install
npm run tauri dev
```

Frontend-only development (no Tauri file dialogs, but the UI and demo images work):

```bash
npm run dev
# open http://localhost:1420/?demo=1
# or ?demo=gif for the GIF demo
```

## Checks

```bash
npm run check
npm run build
```

## Pull requests

- Keep the renderer independent from UI state where possible (`src/lib/render`).
- Add translation keys for all three locales (`src/lib/i18n/locales`).
- Test at 900×600 and 1440×900, in dark and light themes.
- Do not add network calls, telemetry or account systems. Offline privacy is the core feature.
- For GIF changes, test a 4-GIF export and check memory/encoding time.

## Reporting bugs

Please include the Windows version, WebView2 version, the input format and a screenshot if possible.
