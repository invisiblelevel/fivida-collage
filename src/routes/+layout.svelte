<script lang="ts">
  import { onMount } from 'svelte';
  import '../app.css';
  import { setAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { saveProject, openProject, hasAutosave, saveAutosave, clearAutosave } from '$lib/state/project.js';
  import { destroyWindow, listenWindowClose } from '$lib/platform.js';

  const app = setAppState();

  function isTyping(target: EventTarget | null): boolean {
    const element = target as HTMLElement | null;
    if (!element) return false;
    return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable;
  }

  function requestExit() {
    if (!app.dirty) {
      destroyWindow();
      return;
    }
    app.confirm({
      title: t(app.locale, 'project.unsavedTitle'),
      message: t(app.locale, 'project.unsavedMessage'),
      confirmLabel: t(app.locale, 'project.saveAndExit'),
      cancelLabel: t(app.locale, 'project.cancel'),
      secondaryLabel: t(app.locale, 'project.exitWithout'),
      onSecondary: () => { clearAutosave(); destroyWindow(); },
      onConfirm: async () => {
        const saved = await saveProject(app);
        if (saved) {
          clearAutosave();
          await destroyWindow();
        }
      },
    });
  }

  function handleKeydown(event: KeyboardEvent) {
    const mod = event.ctrlKey || event.metaKey;
    const keyZ = event.code === 'KeyZ';
    const keyY = event.code === 'KeyY';
    if (mod && keyZ && !event.shiftKey) {
      if (isTyping(event.target)) return;
      event.preventDefault();
      app.undo();
      return;
    }
    if (mod && (keyY || (keyZ && event.shiftKey))) {
      if (isTyping(event.target)) return;
      event.preventDefault();
      app.redo();
      return;
    }
    if (mod && event.code === 'KeyS') {
      event.preventDefault();
      saveProject(app, event.shiftKey);
      return;
    }
    if (mod && event.code === 'KeyO') {
      event.preventDefault();
      openProject(app);
    }
  }

  function beforeUnload(event: BeforeUnloadEvent) {
    if (!app.dirty) return;
    event.preventDefault();
    event.returnValue = '';
  }

  onMount(() => {
    app.initLocale();
    app.initTheme();
    app.initUiScale();
    app.hasAutosave = hasAutosave();
    document.documentElement.lang = app.locale;

    let unlistenClose: (() => void) | null = null;
    (async () => {
      unlistenClose = await listenWindowClose(() => {
        if (!app.dirty) return false;
        requestExit();
        return true;
      });
    })();

    window.addEventListener('keydown', handleKeydown);
    window.addEventListener('beforeunload', beforeUnload);

    return () => {
      unlistenClose?.();
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('beforeunload', beforeUnload);
    };
  });

  let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
  $effect(() => {
    // Track the history epoch plus project name/paths. Sliders commit history
    // on release, so this stays reasonably quiet while dragging.
    app.historyIndex;
    app.dirty;
    app.projectName;
    app.collageImages.map((image) => image.id).join('|');
    if (!app.dirty) return;
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      saveAutosave(app);
      app.hasAutosave = hasAutosave();
    }, 900);
    return () => {
      if (autosaveTimer) clearTimeout(autosaveTimer);
    };
  });

  $effect(() => {
    document.documentElement.lang = app.locale;
  });

  let { children } = $props();
</script>

{@render children()}
