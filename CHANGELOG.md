# Changelog

All notable changes to Fivida Collage are documented here.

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
