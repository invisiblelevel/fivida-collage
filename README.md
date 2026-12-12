<p align="center">
  <img src="docs/social-preview.png" alt="Fivida Collage — offline photo collages for Windows and Linux" width="100%">
</p>

<h1 align="center">Fivida Collage</h1>

<p align="center">
  <b>Offline photo collages for Windows and Linux.</b><br>
  No uploads. No account. No watermark. Your photos never leave your computer.
</p>

<p align="center">
  <a href="https://github.com/invisiblelevel/fivida-collage/releases/latest">
    <img src="https://img.shields.io/badge/Download-Windows%20%7C%20Linux-ff6b4a?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows and Linux">
  </a>
  <a href="https://github.com/invisiblelevel/fivida-collage/releases">
    <img src="https://img.shields.io/badge/version-2.0.0-blue?style=for-the-badge" alt="Version 2.0.0">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-green?style=for-the-badge" alt="MIT License">
  </a>
</p>

<p align="center">
  <a href="#english">English</a> · <a href="#русский">Русский</a> · <a href="#中文">中文</a>
</p>

---

## English

### The short version

Fivida is a small native desktop app for making photo collages on Windows and Linux. Drop your photos, pick a layout, tweak the spacing, add a style, and export. It works fully offline, has no account and no watermark.

**Version 2.0 adds the thing most collage apps don't have: GIF collages.** Put up to four animated GIFs into a collage, mix them with static photos, preview the animation and encode a looping GIF locally.

<p align="center">
  <img src="docs/demo.gif" alt="Fivida Collage demo" width="900">
</p>

### Why Fivida

- **Private by design.** No uploads, no cloud, no telemetry, no analytics. The app never needs an internet connection. Your photos stay in your file system.
- **No account, no watermark, no subscription.** Free and MIT-licensed.
- **Small native app.** Tauri + Svelte, not a 300 MB Electron wrapper.
- **GIF collages.** The feature that makes a collage move.
- **Three languages.** English, Russian, Simplified Chinese.
- **Designed to be used.** A neutral editor UI with a real filmstrip, contextual inspector, project files, autosave and undo/redo.

### Screenshots

| Layouts | Style |
|---|---|
| <img src="docs/screenshots/main.png" alt="Fivida Collage layout editor"> | <img src="docs/screenshots/style.png" alt="Fivida Collage style presets"> |

| GIF collage | Export |
|---|---|
| <img src="docs/screenshots/gif.png" alt="Fivida Collage GIF collage"> | <img src="docs/screenshots/export.png" alt="Fivida Collage export dialog"> |

### What's new in 2.0

- **GIF collage mode.** Up to 4 animated GIFs, 512/768/1024 px, 10–15 fps, 1–8 s, exported as a looping GIF. Static photos can be mixed in.
- **New editor UI.** Top bar, contextual inspector with Layout / Style / Background / GIF tabs, a filmstrip with drag-to-reorder, and a canvas-only zoom.
- **Project files.** Save/open `.fivida` projects, autosave, recent-session restore and a “save before exit” guard.
- **Crop and pan.** Drag a photo inside a cell to choose the crop; scroll to zoom; reset in one click.
- **Better export.** PNG, JPEG, WebP and GIF; 1080 / 2048 / 4096 px; quality control; copy to clipboard; “open folder” after saving.
- **Light and dark theme.** Plus three languages and a redesigned app icon.
- **Bug fixes.** Symmetrical spacing, correct figure counts, no hidden extra photos, reliable undo/redo with background images, and resolution-independent styles.

### Features

| Category | What you get |
|---|---|
| Layouts | 15 grids (1×2 … 5×3) + 19 irregular layouts (Journal, Header, Triptych, Mosaic, Film strip, Polaroid, Pyramid, …) |
| Figures | Circle, Ellipse, Pyramid, Hexagon, Honeycomb, Diamonds, Stars; adjustable photo count and size |
| GIF | Up to 4 animated GIFs, mixed with static photos, live preview, looping GIF export |
| Photos | Cover crop, per-cell pan/zoom, rotation, replace, delete, shuffle, drag-to-reorder, paste with `Ctrl+V` |
| Backgrounds | Solid colour, 14 seamless SVG patterns, custom image (cover/contain/stretch), transparency |
| Style | 6 one-click looks, border width/colour, corner radius, shadow |
| Canvas | 1:1, 4:5, 16:9, 9:16; transparent PNG; checkerboard preview |
| Export | PNG, JPEG, WebP, GIF; 1080/2048/4096; quality slider; copy to clipboard |
| Workflow | Project files, autosave, close guard, undo/redo (80 steps), dark/light theme, EN/RU/ZH |

### GIF collages

GIF collages are intentionally limited so the app stays fast and predictable:

- **Max 4 animated GIFs.** Extra GIFs are rendered as static first frames.
- **512, 768 or 1024 px** output, **10/12/15 fps**, **1–8 seconds**.
- **GIF is 256 colours.** Photos can band; 12 fps at 768 px is the sweet spot.
- **Frames are encoded one at a time**, so memory stays low. No 4 GB frame buffers.
- Animated preview runs in the canvas; export is a normal looping GIF.

> Tip: for photo-heavy animations, export at 768 px and 12 fps. For flat graphics, 1024 px also looks good.

### Download

Windows 10 (1903+) / Windows 11, 64-bit. Linux x86_64 (AppImage / deb) is built by GitHub Actions.

| Build | Size | What it is |
|---|---|---|
| **Fivida Collage 2.0 — Light** | ~5 MB | Recommended. Uses the WebView2 runtime already installed on Windows 10/11; downloads it only if missing. |
| **Fivida Collage 2.0 — Offline** | ~290 MB | Fully self-contained. Bundles the WebView2 offline installer and works with no internet at all. |
| **Fivida Collage 2.0 — Linux AppImage** | ~81 MB | Linux x86_64, no package manager needed. |
| **Fivida Collage 2.0 — Linux .deb** | ~6 MB | For Debian/Ubuntu; install with `sudo apt install ./Fivida-Collage-2.0.0-amd64.deb`. |

All builds are on the [Releases](https://github.com/invisiblelevel/fivida-collage/releases/latest) page. Linux direct links: [AppImage](https://github.com/invisiblelevel/fivida-collage/releases/download/v2.0.0/Fivida-Collage-2.0.0-x86_64.AppImage) · [deb](https://github.com/invisiblelevel/fivida-collage/releases/download/v2.0.0/Fivida-Collage-2.0.0-amd64.deb). The app itself never connects to the internet.

> The Windows installer is currently unsigned, so SmartScreen may show “Unknown publisher”. Choose **More info → Run anyway**. A signing certificate is on the roadmap.

Linux quick start:

```bash
chmod +x Fivida-Collage-2.0.0-x86_64.AppImage
./Fivida-Collage-2.0.0-x86_64.AppImage

# or
sudo apt install ./Fivida-Collage-2.0.0-amd64.deb
```

The 2.0 installer is per-machine and closes a running Fivida process before upgrading, so you no longer need to kill the old app manually.

### Privacy by design

Fivida does not have a server. There is no telemetry, no analytics SDK, no crash uploader and no account system. The only network access is the optional WebView2 bootstrapper in the light installer. Photos are opened through the system file dialog and stay on disk. The GIF encoder runs locally in the app.

If you are a privacy-focused user: this is the whole point of the project. You can verify it in the source, in the Tauri config and with any network monitor.

### Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Undo / Redo | `Ctrl+Z` / `Ctrl+Y` or `Ctrl+Shift+Z` |
| Save project | `Ctrl+S` |
| Save project as | `Ctrl+Shift+S` |
| Open project | `Ctrl+O` |
| Paste image | `Ctrl+V` |
| Delete selected photo | `Delete` / `Backspace` |
| Cancel crop mode | `Esc` |

### Build from source

Requirements:

- Windows 10/11 with WebView2, or a Linux distro with WebKitGTK 4.1
- [Node.js](https://nodejs.org/) **20.19+**
- [Rust](https://rustup.rs/) **1.77+**
- Windows: Visual Studio Build Tools with the “Desktop development with C++” workload
- Linux: `libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev libssl-dev patchelf`

```bash
git clone https://github.com/invisiblelevel/fivida-collage.git
cd fivida-collage
npm install
npm run tauri dev
```

Build installers:

```bash
npm run build:light     # ~5 MB installer, WebView2 bootstrapper
npm run build:offline   # ~290 MB installer, bundled WebView2
npm run build:linux     # Linux AppImage + deb
```

Windows artifacts are written to `src-tauri/target/release/bundle/nsis/`; Linux artifacts to `bundle/appimage/` and `bundle/deb/`. The scripts use the Tauri config overlays in `src-tauri/`.

Linux release builds run in GitHub Actions: **Actions → Linux release → Run workflow** (or build locally with `npm run build:linux`).

### Project structure

```
src/lib/render/        geometry, layouts, canvas renderer, GIF decoder/encoder
src/lib/state/         app state, history, project files, autosave
src/lib/components/    new editor shell, inspector, filmstrip, export dialog
src/lib/i18n/          EN / RU / ZH dictionaries
src-tauri/             Tauri shell, capabilities, installer configs
docs/                  screenshots, demo GIF, landing page
```

### Roadmap

- [x] New editor shell
- [x] Project save/open/autosave
- [x] Per-cell crop and pan
- [x] GIF collages
- [ ] Code signing
- [ ] Auto-updater
- [ ] HEIC support
- [ ] Text and stickers
- [ ] Freeform layout editor
- [x] Linux builds
- [ ] macOS builds
- [ ] Android (Tauri 2 mobile; needs mobile UI and file picker)

### Support

If Fivida saved you some time, **star the repository** — it helps other people find a local, no-nonsense collage maker. There is also a “Support the project” dialog inside the app if you want to buy the developer a coffee.

### License

MIT. See [LICENSE](LICENSE).

Made by [INV.LVL](https://github.com/invisiblelevel).

---

## Русский

Fivida Collage — лёгкий нативный редактор коллажей для Windows и Linux. Полностью офлайн: без облака, аккаунта, подписок и водяных знаков. Фотографии не покидают ваш компьютер.

**В версии 2.0 появились GIF-коллажи:** до четырёх анимированных GIF внутри коллажа, вместе со статичными фото, с превью и локальным экспортом в зацикленный GIF.

<p align="center">
  <img src="docs/screenshots/main.png" alt="Fivida Collage — интерфейс" width="900">
</p>

### Что внутри

- **34 раскладки** — 15 сеток и 19 нерегулярных layouts (Журнал, Шапка, Триптих, Мозаика, Киноплёнка, Полароид, Пирамида…)
- **7 фигур** — круг, овал, пирамида, шестиугольник, соты, ромбы, звёзды
- **GIF-коллажи** — до 4 гифок, 512/768/1024 px, 10–15 fps, 1–8 секунд, экспорт в GIF
- **Кадрирование** — тяните фото внутри ячейки, колесо мыши меняет масштаб
- **Фоны** — цвет, 14 бесшовных SVG-узоров, своя картинка, прозрачность
- **Стили** — 6 пресетов, рамки, скругления, тени
- **Проекты** — `.fivida`, автосохранение, восстановление сессии, защита от закрытия
- **Экспорт** — PNG / JPEG / WebP / GIF, 1080/2048/4096, качество, копирование в буфер
- **Три языка** и **светлая/тёмная тема**
- **80 шагов undo/redo**, drag-n-drop, вставка из буфера

### Приватность

У Fivida нет сервера. Ни телеметрии, ни аналитики, ни загрузки фото. В лёгком установщике есть только загрузка WebView2 при первом запуске — сама программа в интернет не ходит. Это можно проверить по исходникам и любым сетевым монитором.

### Скачать

- **Light, ~5 МБ** — рекомендуется; использует уже установленный WebView2, скачивает его только если его нет.
- **Offline, ~290 МБ** — полностью автономный установщик со встроенным WebView2. Работает без интернета.
- **Linux AppImage, ~81 МБ** и **.deb, ~6 МБ** — сборка для x86_64 через GitHub Actions.

Windows 10 (1903+) / Windows 11, 64-bit и Linux x86_64 (AppImage / deb). Установщик пока без цифровой подписи — SmartScreen может показать «Unknown publisher»; нажмите **Подробнее → Выполнить в любом случае**.

Linux: `chmod +x Fivida-Collage-2.0.0-x86_64.AppImage && ./Fivida-Collage-2.0.0-x86_64.AppImage` или `sudo apt install ./Fivida-Collage-2.0.0-amd64.deb`.

### Сборка

Нужны Node.js 20.19+, Rust 1.77+ и Visual Studio Build Tools.

```bash
npm install
npm run tauri dev
npm run build:light
npm run build:offline
npm run build:linux
```

### Поддержать

Поставьте звезду репозиторию — это помогает другим найти приватный офлайн-редактор коллажей. В приложении есть диалог «Поддержать проект».

Лицензия MIT. Автор — [INV.LVL](https://github.com/invisiblelevel).

---

## 中文

Fivida Collage 是一款轻量的 Windows / Linux 原生拼贴工具。完全离线：不需要账号、云端、订阅或水印，照片不会离开你的电脑。

**2.0 版本加入了 GIF 拼贴：** 最多 4 张动态 GIF 与静态照片混合，实时预览，并在本机导出循环 GIF。

### 功能

- **34 种布局**：15 种网格 + 19 种不规则布局
- **7 种图形**：圆形、椭圆、金字塔、六边形、蜂窝、菱形、星形
- **GIF 拼贴**：最多 4 张 GIF，512/768/1024 px，10–15 fps，1–8 秒
- **裁剪与平移**：在格子里拖动照片，滚轮缩放
- **背景**：纯色、14 种无缝 SVG 图案、自定义图片、透明
- **样式**：6 种预设、边框、圆角、阴影
- **项目**：`.fivida` 文件、自动保存、恢复上次会话
- **导出**：PNG / JPEG / WebP / GIF，1080/2048/4096，质量调节，复制到剪贴板
- **三种语言**、**浅色/深色主题**、80 步撤销/重做

### 隐私

Fivida 没有服务器，没有遥测、分析或照片上传。轻量安装包只会在缺少 WebView2 时联网安装运行时；应用本身完全离线运行。

### 下载

- **Light（约 5 MB）** — 推荐，使用系统已有的 WebView2。
- **Offline（约 290 MB）** — 内置 WebView2，完全离线安装。
- **Linux AppImage（约 81 MB）** 和 **.deb（约 6 MB）** — 由 GitHub Actions 构建。

Windows 10 (1903+) / Windows 11 64 位，Linux x86_64（AppImage / deb）。安装包目前没有代码签名，SmartScreen 可能提示未知发布者，请选择“更多信息 → 仍要运行”。

### 构建

需要 Node.js 20.19+、Rust 1.77+ 和 Visual Studio Build Tools。

```bash
npm install
npm run tauri dev
npm run build:light
npm run build:offline
npm run build:linux
```

MIT 许可证。作者：[INV.LVL](https://github.com/invisiblelevel)。

---

<p align="center">
  <b>If Fivida is useful, please star the repo ⭐</b><br>
  It helps more people find a collage maker that does not upload their photos.
</p>
