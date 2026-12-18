<script lang="ts">
  import { onMount } from 'svelte';
  import TopBar from '$lib/components/TopBar.svelte';
  import CanvasStage from '$lib/components/CanvasStage.svelte';
  import Filmstrip from '$lib/components/Filmstrip.svelte';
  import Inspector from '$lib/components/Inspector.svelte';
  import ExportModal from '$lib/components/ExportModal.svelte';
  import AboutModal from '$lib/components/AboutModal.svelte';
  import SupportModal from '$lib/components/SupportModal.svelte';
  import ConfirmModal from '$lib/components/ConfirmModal.svelte';
  import Toasts from '$lib/components/Toasts.svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { loadGifDemo, loadPhotoDemo } from '$lib/demo.js';

  const app = getAppState();

  onMount(() => {
    const demo = new URLSearchParams(window.location.search).get('demo');
    if (!demo) return;
    (async () => {
      const picked = demo === 'gif' ? await loadGifDemo() : await loadPhotoDemo();
      app.addImages(picked.map((item) => app.makeImage(item.file, item.path, item.file.name)));
      app.applyGridPreset(demo === 'gif' ? 2 : 3, 2);
      app.activeSection = demo === 'gif' ? 'gif' : 'layout';
      await app.syncGifs();
    })();
  });
</script>

<svelte:head>
  <title>{app.projectName ? `${app.projectName} — Fivida Collage` : 'Fivida Collage'}</title>
  <meta name="description" content="Offline photo collage maker for Windows, Linux, macOS and Android. Text, stickers, freeform, HEIC and GIF. No uploads, no account, no watermark." />
</svelte:head>

<div class="app-shell">
  <TopBar />
  <main class="workspace">
    <section class="stage">
      <CanvasStage />
      <Filmstrip />
    </section>
    <Inspector />
  </main>
</div>

{#if app.showExport}
  <ExportModal />
{/if}
{#if app.showAbout}
  <AboutModal />
{/if}
{#if app.showSupport}
  <SupportModal />
{/if}
{#if app.confirmState}
  <ConfirmModal />
{/if}
<Toasts />

<style>
  .app-shell { height: calc(100vh / var(--ui-scale, 1)); height: calc(100dvh / var(--ui-scale, 1)); width: calc(100vw / var(--ui-scale, 1)); padding-bottom: env(safe-area-inset-bottom, 0px); box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; background: var(--bg); }
  .workspace { flex: 1; min-height: 0; display: flex; min-width: 0; }
  .stage { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
  @media (max-width: 760px) {
    .workspace { flex-direction: column; }
    .stage { flex: 1; min-height: 0; }
    .app-shell { padding-bottom: max(env(safe-area-inset-bottom, 0px), 16px); }
    :global(.inspector) { width: 100%; height: min(42dvh, 360px); border-left: 0; border-top: 1px solid var(--border); }
  }
</style>
