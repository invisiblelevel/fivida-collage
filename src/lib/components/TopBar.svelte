<script lang="ts">
  import {
    ChevronDown, Copy, Download, FilePlus, FolderOpen, Globe, Heart, Info,
    Lock, Maximize2, Minus, Moon, MoreHorizontal, Plus, Redo2, Save, Star,
    Sun, Undo2,
  } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t, localeNames, type Locale } from '$lib/i18n/index.js';
  import { copyCollage } from '$lib/render/exportActions.js';
  import { openProject, saveProject, clearAutosave } from '$lib/state/project.js';
  import { openExternal } from '$lib/platform.js';
  import { APP_VERSION } from '$lib/version.js';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));
  const locales: Locale[] = ['ru', 'en', 'zh'];
  let menuOpen = $state(false);

  async function newProject() {
    menuOpen = false;
    const start = () => {
      clearAutosave();
      app.resetProject(t(app.locale, 'top.untitled'));
      app.toast(t(app.locale, 'top.new'), 'success');
    };
    if (!app.dirty) { start(); return; }
    app.confirm({
      title: tr('project.newTitle'),
      message: tr('project.newMessage'),
      confirmLabel: tr('project.discard'),
      cancelLabel: tr('project.cancel'),
      danger: true,
      onConfirm: start,
    });
  }

  async function open() {
    menuOpen = false;
    if (!app.dirty) {
      await openProject(app);
      return;
    }
    app.confirm({
      title: tr('project.unsavedTitle'),
      message: tr('project.unsavedMessage'),
      confirmLabel: tr('common.save'),
      cancelLabel: tr('project.cancel'),
      secondaryLabel: tr('project.openWithout'),
      onSecondary: () => { void openProject(app); },
      onConfirm: async () => {
        const ok = await saveProject(app);
        if (ok) await openProject(app);
      },
    });
  }

  async function save(as = false) {
    menuOpen = false;
    await saveProject(app, as);
  }

  async function copy() {
    await copyCollage(app);
  }

  function toggleTheme() {
    app.setTheme(app.theme === 'dark' ? 'light' : 'dark');
  }
</script>

<header class="topbar">
  <div class="left">
    <div class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="wordmark"><b>fivida</b><span>COLLAGE</span></div>
    <div class="divider"></div>
    <button class="project-btn" onclick={() => (menuOpen = !menuOpen)} title={tr('top.projectName')}>
      <span class="project-name">{app.projectName || tr('top.untitled')}</span>
      <ChevronDown size={13} />
    </button>
    <span class="save-state" class:dirty={app.dirty}>
      <i></i>{app.dirty ? tr('top.unsaved') : tr('top.saved')}
    </span>
  </div>

  <div class="center">
    <button class="icon-btn" disabled={!app.canUndo} onclick={() => app.undo()} title={tr('top.undo')}>
      <Undo2 size={17} />
    </button>
    <button class="icon-btn" disabled={!app.canRedo} onclick={() => app.redo()} title={tr('top.redo')}>
      <Redo2 size={17} />
    </button>
    <div class="zoom-pill">
      <button onclick={() => app.zoomBy(-0.1)} title={tr('top.zoomOut')}><Minus size={13} /></button>
      <span class="zoom-val">{Math.round(app.viewZoom * 100)}%</span>
      <button onclick={() => app.zoomBy(0.1)} title={tr('top.zoomIn')}><Plus size={13} /></button>
      <button onclick={() => app.resetZoom()} title={tr('top.fit')}><Maximize2 size={13} /></button>
    </div>
  </div>

  <div class="right">
    <span class="local-chip" title={tr('about.privacy')}><Lock size={11} />{tr('top.privacy')}</span>
    <button class="ghost-btn" onclick={copy} title={tr('top.copy')}>
      <Copy size={15} /><span>{tr('top.copy')}</span>
    </button>
    <button class="export-btn" onclick={() => { app.exportPreferred = 'png'; app.showExport = true; }}>
      <Download size={15} /><span>{tr('top.export')}</span>
    </button>
    <button class="icon-btn more" onclick={() => (menuOpen = !menuOpen)} title={tr('top.menu')}>
      <MoreHorizontal size={17} />
    </button>
  </div>
</header>

{#if menuOpen}
  <div class="menu-backdrop" role="presentation" onclick={() => (menuOpen = false)}></div>
  <div class="project-menu" role="menu">
    <div class="menu-project">
      <label for="project-name">{tr('top.projectName')}</label>
      <input
        id="project-name"
        type="text"
        value={app.projectName}
        placeholder={tr('top.untitled')}
        onchange={(event) => app.setProjectName((event.currentTarget as HTMLInputElement).value)}
        onkeydown={(event) => { if (event.key === 'Enter') (event.currentTarget as HTMLInputElement).blur(); }}
      />
    </div>
    <div class="menu-sep"></div>
    <button class="menu-item" onclick={newProject}><FilePlus size={15} /><span>{tr('top.new')}</span></button>
    <button class="menu-item" onclick={open}><FolderOpen size={15} /><span>{tr('top.open')}</span></button>
    <button class="menu-item" onclick={() => save(false)}><Save size={15} /><span>{tr('top.save')}</span></button>
    <button class="menu-item" onclick={() => save(true)}><Save size={15} /><span>{tr('top.saveAs')}</span></button>
    <div class="menu-sep"></div>
    <div class="menu-label"><Globe size={13} />{tr('top.language')}</div>
    <div class="lang-row">
      {#each locales as locale}
        <button class="lang-btn" class:active={app.locale === locale} onclick={() => app.setLocale(locale)}>
          {localeNames[locale]}
        </button>
      {/each}
    </div>
    <button class="menu-item" onclick={toggleTheme}>
      {#if app.theme === 'dark'}<Sun size={15} /><span>{tr('top.lightTheme')}</span>{:else}<Moon size={15} /><span>{tr('top.darkTheme')}</span>{/if}
    </button>
    <div class="menu-label">{tr('top.uiScale')}</div>
    <div class="scale-row">
      <select
        class="scale-select"
        aria-label={tr('top.uiScale')}
        value={String(app.uiScaleSetting)}
        onchange={(event) => {
          const value = (event.currentTarget as HTMLSelectElement).value;
          app.setUiScale(value === 'auto' ? 'auto' : Number(value));
        }}
      >
        <option value="auto">{tr('top.uiScaleAuto')}</option>
        <option value="0.9">90%</option>
        <option value="1">100%</option>
        <option value="1.1">110%</option>
        <option value="1.25">125%</option>
        <option value="1.5">150%</option>
        <option value="1.75">175%</option>
        <option value="2">200%</option>
      </select>
    </div>
    <div class="menu-sep"></div>
    <button class="menu-item" onclick={() => { menuOpen = false; app.showAbout = true; }}><Info size={15} /><span>{tr('top.about')}</span></button>
    <button class="menu-item" onclick={() => { menuOpen = false; app.showSupport = true; }}><Heart size={15} /><span>{tr('top.support')}</span></button>
    <button class="menu-item star" onclick={() => openExternal('https://github.com/invisiblelevel/fivida-collage')}>
      <Star size={15} /><span>{tr('top.star')}</span>
    </button>
    <div class="menu-version">v{APP_VERSION}</div>
  </div>
{/if}

<style>
  .topbar {
    position: relative;
    z-index: 30;
    height: 56px;
    flex-shrink: 0;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    padding: 0 18px;
    background: var(--panel);
    border-bottom: 1px solid var(--border);
    padding-top: env(safe-area-inset-top, 0px);
    height: calc(56px + env(safe-area-inset-top, 0px));
  }
  .left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .logo {
    width: 26px; height: 26px; border-radius: 7px;
    background: var(--surface-2);
    display: grid; grid-template-columns: 1fr 1fr; gap: 2px; padding: 5px;
    flex-shrink: 0;
  }
  .logo i { display: block; border-radius: 1.5px; background: var(--border-strong); }
  .logo i:nth-child(1) { background: var(--accent); }
  .logo i:nth-child(4) { background: #f2e4ca; }
  .wordmark { display: flex; align-items: baseline; gap: 7px; flex-shrink: 0; }
  .wordmark b { font-size: 16px; font-weight: 700; letter-spacing: -0.35px; }
  .wordmark span { font-size: 8px; font-weight: 600; letter-spacing: 1.7px; color: var(--text-3); }
  .divider { width: 1px; height: 22px; background: var(--border); flex-shrink: 0; }
  .project-btn {
    display: flex; align-items: center; gap: 5px;
    min-width: 0; color: var(--text); font-size: 12.5px; font-weight: 500;
    padding: 4px 6px; margin-left: -6px; border-radius: 5px;
  }
  .project-btn:hover { background: var(--surface); }
  .project-name { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .save-state { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--text-3); white-space: nowrap; }
  .save-state i { width: 5px; height: 5px; border-radius: 50%; background: var(--green); }
  .save-state.dirty i { background: var(--amber); }
  .center { display: flex; align-items: center; gap: 4px; justify-self: center; }
  .icon-btn {
    width: 30px; height: 30px; border-radius: 7px;
    display: grid; place-items: center; color: var(--text-2);
    transition: background 0.15s, color 0.15s;
  }
  .icon-btn:hover:not(:disabled) { background: var(--surface); color: var(--text); }
  .zoom-pill {
    display: flex; align-items: center; gap: 1px;
    height: 30px; padding: 0 3px; margin-left: 8px;
    border: 1px solid var(--border); border-radius: 8px; background: var(--panel);
  }
  .zoom-pill button {
    width: 24px; height: 24px; border-radius: 5px;
    display: grid; place-items: center; color: var(--text-3);
  }
  .zoom-pill button:hover { background: var(--surface); color: var(--text); }
  .zoom-val { width: 38px; text-align: center; font-size: 10.5px; font-weight: 600; color: var(--text-2); font-variant-numeric: tabular-nums; }
  .right { display: flex; align-items: center; gap: 8px; justify-self: end; }
  .local-chip {
    display: flex; align-items: center; gap: 5px;
    padding: 4px 8px; border-radius: 5px;
    color: var(--text-3); font-size: 9.5px; font-weight: 500;
    border: 1px solid var(--border);
    white-space: nowrap;
  }
  .local-chip :global(svg) { color: var(--green); }
  .ghost-btn {
    display: flex; align-items: center; gap: 7px;
    height: 32px; padding: 0 11px; border-radius: 8px;
    color: var(--text-2); font-size: 11.5px; font-weight: 500;
  }
  .ghost-btn:hover { background: var(--surface); color: var(--text); }
  .export-btn {
    display: flex; align-items: center; gap: 8px;
    height: 32px; padding: 0 13px; border-radius: 8px;
    background: var(--accent); color: #1b0d08;
    font-size: 11.5px; font-weight: 600;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }
  .export-btn:hover { background: var(--accent-hover); }
  .more { display: none; }

  .menu-backdrop { position: fixed; inset: calc(56px + env(safe-area-inset-top, 0px)) 0 0; z-index: 40; }
  .project-menu {
    position: absolute; top: calc(50px + env(safe-area-inset-top, 0px)); left: 130px; z-index: 50;
    width: 250px; padding: 8px;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; box-shadow: var(--shadow-lg);
    animation: pop-in 0.14s ease;
  }
  .menu-project { padding: 6px 7px 8px; display: flex; flex-direction: column; gap: 5px; }
  .menu-project label { font-size: 9px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; color: var(--text-4); }
  .menu-project input {
    width: 100%; height: 29px; padding: 0 8px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 5px; font-size: 11.5px; color: var(--text);
    outline: none;
  }
  .menu-project input:focus { border-color: var(--accent); }
  .menu-sep { height: 1px; background: var(--border); margin: 6px 0; }
  .menu-item {
    width: 100%; height: 31px; padding: 0 8px;
    display: flex; align-items: center; gap: 9px;
    border-radius: 5px; color: var(--text-2); font-size: 11.5px; text-align: left;
  }
  .menu-item:hover { background: var(--surface); color: var(--text); }
  .menu-item.star { color: var(--accent); }
  .menu-label { display: flex; align-items: center; gap: 6px; padding: 5px 8px 6px; font-size: 9px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; color: var(--text-4); }
  .lang-row { display: flex; gap: 4px; padding: 0 7px 5px; }
  .lang-btn {
    flex: 1; height: 25px; border-radius: 5px;
    border: 1px solid var(--border); color: var(--text-3);
    font-size: 10px; font-weight: 500;
  }
  .lang-btn:hover { color: var(--text-2); border-color: var(--border-strong); }
  .lang-btn.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent); }
  .scale-row { padding: 0 7px 7px; }
  .scale-select {
    width: 100%; height: 29px; padding: 0 8px;
    border-radius: 5px; border: 1px solid var(--border);
    background: var(--surface); color: var(--text); font-size: 11px;
    outline: none;
  }
  .scale-select:focus { border-color: var(--accent); }
  .menu-version { padding: 7px 8px 2px; font-size: 9px; color: var(--text-4); text-align: right; font-variant-numeric: tabular-nums; }

  @media (max-width: 1100px) {
    .local-chip { display: none; }
    .ghost-btn span { display: none; }
    .ghost-btn { width: 32px; padding: 0; justify-content: center; }
  }
  @media (max-width: 900px) {
    .wordmark span { display: none; }
    .save-state { display: none; }
    .more { display: grid; }
    .project-menu { left: 12px; }
  }
  @media (max-width: 640px) {
    .topbar { height: calc(52px + max(env(safe-area-inset-top, 0px), 24px)); padding: 0 8px; padding-top: max(env(safe-area-inset-top, 0px), 24px); gap: 4px; grid-template-columns: minmax(0, 1fr) auto auto; }
    .left { gap: 6px; }
    .wordmark, .divider, .zoom-pill { display: none; }
    .logo { width: 28px; height: 28px; }
    .project-name { max-width: 90px; }
    .project-btn { font-size: 12px; margin-left: 0; max-width: 118px; }
    .center { gap: 0; }
    .icon-btn { width: 34px; height: 34px; }
    .right { gap: 4px; }
    .ghost-btn { display: none; }
    .export-btn { height: 34px; padding: 0 10px; gap: 5px; }
    .more { display: grid; width: 34px; }
    .menu-backdrop { inset: calc(52px + max(env(safe-area-inset-top, 0px), 24px)) 0 0; }
    .project-menu { position: fixed; top: calc(50px + max(env(safe-area-inset-top, 0px), 24px)); left: 8px; right: 8px; width: auto; max-height: calc(100dvh - 60px); overflow-y: auto; }
    .menu-item { height: 38px; font-size: 12px; }
    .menu-project input { height: 36px; }
    .lang-btn { height: 32px; }
    .scale-select { height: 38px; font-size: 12px; }
  }
</style>
