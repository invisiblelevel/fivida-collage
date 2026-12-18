# Changelog

All notable changes to Fivida Collage are documented here.

## 2.1.0 — 2026-12-18 (draft for review — second review build)

### Added

- **Text on collages** — six bundled fonts, multiline text, colour, outline, background, padding, alignment, shadow, opacity, rotation and size. Text is stored in `.fivida` projects and included in every export, including animated GIF.
- **118 offline stickers** — a curated Twemoji pack in 7 categories, with size, rotation, opacity and layer order; attribution included.
- **Freeform board** — switch the Layout panel from Grid to Freeform, drag photos anywhere, resize and rotate them with handles or pinch gestures, overlap them and change their z-order. Positions are saved in projects and rendered by the shared export pipeline.
- **HEIC/HEIF import** — iPhone photos are converted locally to JPEG before decoding; works for photos, backgrounds and project reloads.
- **Android arm64 build** — Tauri Android project, mobile-first portrait/landscape layout, bottom inspector, touch-sized controls and pinch/rotate gestures. A debug-signed APK is attached to the v2.1.0 draft for testing.
- **macOS universal DMG** — Apple Silicon + Intel build job in GitHub Actions (ad-hoc signed, not notarized).
- **Unified release workflow** — `.github/workflows/release.yml` builds Windows light/offline, Linux AppImage/deb, macOS DMG and Android APK, uploads everything to a **draft** GitHub release. Nothing is published automatically.

### Fixed in review build 2

- **Android gallery import** — Android photo picker returns numeric media ids without extensions. Fivida now sniffs JPEG/PNG/WebP/GIF/BMP/AVIF/HEIC signatures and assigns the right filename/MIME before validation.
- **Android launcher icon** — replaced the default Tauri mipmaps/adaptive icon with Fivida’s own icon at every density. Windows/Linux/macOS shortcuts and window icons already use it.
- **4K / readability** — new interface scale setting in the project menu (Auto, 90–200%). Desktop Tauri uses native webview zoom; mobile/browser uses a compensated CSS zoom. Default Auto scales up on large monitors.
- **Mobile panel width** — inspector, tabs and controls now fill the whole viewport instead of stopping at 284px.
- **Android safe areas** — top bar is padded for the status bar and bottom panel for the gesture/navigation bar; viewport-fit=cover.
- **Android versionCode** — bumped for this review build while keeping version 2.1.0.

### Changed

- Version bumped to **2.1.0**.
- Project file format version 3 stores freeform positions, text items and stickers; older projects still load.
- New responsive mobile breakpoint, touch-friendly toolbar/handles and a bottom-sheet inspector.

## 2.0.0 — 2026-12-12 (release assets refreshed)

### Added

- **GIF collages.** Up to four animated GIFs inside one collage, mixed with static photos, with a live preview and a looping GIF export (512/768/1024 px, 10–15 fps, 1–8 s).
- **New editor shell.** Top bar, contextual inspector (Layout / Style / Background / GIF), filmstrip with drag-to-reorder, canvas-only zoom, contextual cell toolbar and a redesigned empty state.
- **Project files.** Save/open `.fivida` projects, autosave, restore-last-session and a save-before-exit guard.
- **Crop and pan.** Drag inside a selected cell to choose the crop; scroll to zoom; reset from the toolbar.
- **Export dialog.** PNG / JPEG / WebP / GIF, 1080/2048/4096 px, quality control, copy to clipboard and “open folder” after saving.
- **Light and dark theme**, three languages, new app icon and a new landing page.
- **New screenshots, demo GIF and social preview** for GitHub.
- **Linux packages** — AppImage and .deb built by GitHub Actions.
- **Installer repair** — per-machine NSIS and a pre-install hook that closes a running Fivida process, fixing the `tauri-app.exe` write error during upgrades.
- **Exit prompt fix** — “Exit without saving” now closes the app instead of being swallowed by a reactive-state bug.
- **Fresh shortcuts** — the installer recreates desktop and Start Menu shortcuts with the new icon and target.
- **GIF fallback** — gifuct-js is used on WebKitGTK/Linux or older WebView2 runtimes without WebCodecs ImageDecoder.

### Fixed

- Undo/redo no longer destroys a custom background image; border, radius, shadow and spacing are part of history.
- Collage spacing is symmetrical and centered; outer margins are a separate setting.
- Photos beyond the number of cells are reported in the filmstrip instead of silently disappearing.
- Figure counts are correct for Diamonds/Stars, switching from Honeycomb no longer leaves an invalid count, and figures stay square on 16:9/9:16.
- Zoom no longer scales the whole WebView; it only affects the canvas.
- Transparent backgrounds show a checkerboard; shadows follow image alpha instead of painting black behind transparent PNGs.
- Style spacing/borders/shadows/patterns scale with the output resolution.
- Image loading is more resilient; `Ctrl+V` paste and AVIF/BMP/GIF input are supported.
- Landing page version, Open Graph image, installer sizes and build instructions.

## 1.1.0 — 2026-11-17

- Added background modes, 14 SVG patterns, custom background images, transparency.
- Added six style presets, file drag-n-drop, undo/redo, aspect ratios and fixes.

## 1.0.0 — 2026-10-12

- First public release: grids, irregular layouts, figures, borders, shadows, rotation, PNG/JPEG/WebP export, EN/RU/ZH.
