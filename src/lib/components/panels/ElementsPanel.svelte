<script lang="ts">
  import { Copy, Plus, Sticker, Trash2, Type } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { ALL_STICKERS, STICKER_CATEGORIES, stickerUrl } from '$lib/render/stickers.js';
  import { TEXT_FONTS } from '$lib/render/text.js';
  import Slider from '../ui/Slider.svelte';
  import Segmented from '../ui/Segmented.svelte';

  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));
  const selectedText = $derived(app.selectedText);
  const selectedSticker = $derived(app.selectedSticker);
  let stickerCategory = $state('all');
  const colors = ['#ffffff', '#111111', '#ff6b4a', '#ffd166', '#4ecdc4', '#ff8fab', '#a78bfa'];
  const stickers = $derived(stickerCategory === 'all'
    ? ALL_STICKERS
    : STICKER_CATEGORIES.find((category) => category.id === stickerCategory)?.codes ?? []);

  function commit() { app.pushHistory(true); }
  function setText(patch: Parameters<typeof app.updateText>[1]) {
    if (selectedText) app.updateText(selectedText.id, patch, false);
  }
  function setSticker(patch: Parameters<typeof app.updateSticker>[1]) {
    if (selectedSticker) app.updateSticker(selectedSticker.id, patch, false);
  }
  function setOpacity(kind: 'text' | 'sticker', value: number) {
    if (kind === 'text') app.updateText(selectedText!.id, { opacity: value / 100 }, true);
    else app.updateSticker(selectedSticker!.id, { opacity: value / 100 }, true);
  }
</script>

<div class="panel">
  <section class="hero-section">
    <div class="hero-head"><span class="hero-icon"><Type size={15} /></span><div><strong>{tr('elements.text')}</strong><p>{tr('elements.textHint')}</p></div></div>
    <button class="primary-btn" onclick={() => app.addText(tr('elements.defaultText'))}><Plus size={14} />{tr('elements.addText')}</button>
    {#if app.textItems.length > 0}
      <div class="layer-list">
        {#each app.textItems as item (item.id)}
          <button class="layer-chip" class:active={selectedText?.id === item.id} onclick={() => app.selectObject('text', item.id)}>
            <Type size={11} /><span>{item.text.replace(/\n/g, ' ').slice(0, 28) || tr('elements.emptyText')}</span>
          </button>
        {/each}
      </div>
    {/if}
  </section>

  {#if selectedText}
    <section>
      <div class="section-label"><span>{tr('elements.editText')}</span><span class="section-count">{selectedText.text.length}</span></div>
      <textarea
        class="text-input"
        rows="3"
        value={selectedText.text}
        placeholder={tr('elements.textPlaceholder')}
        oninput={(event) => setText({ text: (event.currentTarget as HTMLTextAreaElement).value })}
        onchange={commit}
      ></textarea>
      <div class="section-label sub"><span>{tr('elements.font')}</span></div>
      <div class="font-grid">
        {#each TEXT_FONTS as font}
          <button
            class="font-card"
            class:active={selectedText.font === font.id}
            style={`font-family:'${font.family}',sans-serif`}
            onclick={() => { setText({ font: font.id }); commit(); }}
            title={tr(font.labelKey)}
          ><span class="font-sample">Aa</span><span class="font-label">{tr(font.labelKey)}</span></button>
        {/each}
      </div>
      <Slider label={tr('elements.size')} value={selectedText.size} min={20} max={180} display={`${selectedText.size}`} oninput={(value) => setText({ size: value })} onchange={commit} />
      <div class="inline-toggles">
        <button class="toggle" class:active={selectedText.bold} onclick={() => { setText({ bold: !selectedText.bold }); commit(); }}><b>B</b></button>
        <button class="toggle" class:active={selectedText.italic} onclick={() => { setText({ italic: !selectedText.italic }); commit(); }}><i>I</i></button>
        <button class="toggle wide" class:active={selectedText.shadow} onclick={() => { setText({ shadow: !selectedText.shadow }); commit(); }}>{tr('elements.shadow')}</button>
      </div>
      <div class="align-wrap">
        <span class="mini-label">{tr('elements.align')}</span>
        <Segmented
          value={selectedText.align}
          options={[
            { value: 'left', label: tr('elements.alignLeft') },
            { value: 'center', label: tr('elements.alignCenter') },
            { value: 'right', label: tr('elements.alignRight') },
          ]}
          onselect={(value) => { setText({ align: value as typeof selectedText.align }); commit(); }}
        />
      </div>
      <div class="color-row">
        <span class="mini-label">{tr('elements.color')}</span>
        <div class="swatches">
          {#each colors as color}
            <button class="swatch" class:active={selectedText.color.toLowerCase() === color} style={`background:${color}`} onclick={() => { setText({ color }); commit(); }} title={color}></button>
          {/each}
          <label class="custom-swatch" title={tr('elements.customColor')}><input type="color" value={selectedText.color} oninput={(event) => setText({ color: (event.currentTarget as HTMLInputElement).value })} onchange={commit} /><span style={`background:${selectedText.color}`}></span></label>
        </div>
      </div>
      <div class="color-row">
        <span class="mini-label">{tr('elements.outline')}</span>
        <div class="swatches">
          {#each colors as color}
            <button class="swatch dark-swatch" class:active={selectedText.strokeColor.toLowerCase() === color} style={`background:${color}`} onclick={() => { setText({ strokeColor: color }); commit(); }} title={color}></button>
          {/each}
          <label class="custom-swatch" title={tr('elements.customColor')}><input type="color" value={selectedText.strokeColor} oninput={(event) => setText({ strokeColor: (event.currentTarget as HTMLInputElement).value })} onchange={commit} /><span style={`background:${selectedText.strokeColor}`}></span></label>
        </div>
      </div>
      <Slider label={tr('elements.outlineWidth')} value={selectedText.strokeWidth} min={0} max={16} display={`${selectedText.strokeWidth}`} oninput={(value) => setText({ strokeWidth: value })} onchange={commit} />
      <div class="color-row">
        <span class="mini-label">{tr('elements.background')}</span>
        <div class="swatches">
          <button class="swatch transparent" class:active={selectedText.background === 'transparent'} onclick={() => { setText({ background: 'transparent' }); commit(); }} title={tr('elements.transparent')}></button>
          {#each ['#111111', '#ffffff', '#ff6b4a', '#ffd166', '#4ecdc4'] as color}
            <button class="swatch" class:active={selectedText.background === color} style={`background:${color}`} onclick={() => { setText({ background: color }); commit(); }} title={color}></button>
          {/each}
          <label class="custom-swatch" title={tr('elements.customColor')}><input type="color" value={selectedText.background === 'transparent' ? '#000000' : selectedText.background} oninput={(event) => setText({ background: (event.currentTarget as HTMLInputElement).value })} onchange={commit} /><span style={`background:${selectedText.background === 'transparent' ? 'transparent' : selectedText.background}`}></span></label>
        </div>
      </div>
      <Slider label={tr('elements.padding')} value={selectedText.padding} min={0} max={40} display={`${selectedText.padding}`} oninput={(value) => setText({ padding: value })} onchange={commit} />
      <Slider label={tr('elements.rotation')} value={Math.round(selectedText.rotation)} min={-180} max={180} display={`${Math.round(selectedText.rotation)}°`} oninput={(value) => setText({ rotation: value })} onchange={commit} />
      <Slider label={tr('elements.opacity')} value={Math.round(selectedText.opacity * 100)} min={10} max={100} display={`${Math.round(selectedText.opacity * 100)}%`} oninput={(value) => app.updateText(selectedText.id, { opacity: value / 100 }, false)} onchange={commit} />
      <div class="row-actions">
        <button class="secondary-btn" onclick={() => app.duplicateText(selectedText.id)}><Copy size={13} />{tr('common.duplicate')}</button>
        <button class="secondary-btn danger" onclick={() => app.removeText(selectedText.id)}><Trash2 size={13} />{tr('common.remove')}</button>
      </div>
    </section>
  {/if}

  <section>
    <div class="section-label"><span>{tr('elements.stickers')}</span><span class="section-count">{ALL_STICKERS.length}</span></div>
    <div class="hero-head"><span class="hero-icon sticker"><Sticker size={15} /></span><div><strong>{tr('elements.stickerPack')}</strong><p>{tr('elements.stickerHint')}</p></div></div>
    <div class="cats">
      <button class="cat" class:active={stickerCategory === 'all'} onclick={() => (stickerCategory = 'all')}>{tr('elements.catAll')}</button>
      {#each STICKER_CATEGORIES as category}
        <button class="cat" class:active={stickerCategory === category.id} onclick={() => (stickerCategory = category.id)}>{tr(category.labelKey)}</button>
      {/each}
    </div>
    <div class="sticker-grid">
      {#each stickers as code (code)}
        <button class="sticker-btn" onclick={() => app.addSticker(code)} title={tr('elements.addSticker')}><img src={stickerUrl(code)} alt="" loading="lazy" draggable="false" /></button>
      {/each}
    </div>
  </section>

  {#if selectedSticker}
    <section>
      <div class="section-label"><span>{tr('elements.selectedSticker')}</span><span class="section-count">{selectedSticker.sticker}</span></div>
      <Slider label={tr('elements.size')} value={selectedSticker.size} min={40} max={420} display={`${selectedSticker.size}`} oninput={(value) => setSticker({ size: value })} onchange={commit} />
      <Slider label={tr('elements.rotation')} value={Math.round(selectedSticker.rotation)} min={-180} max={180} display={`${Math.round(selectedSticker.rotation)}°`} oninput={(value) => setSticker({ rotation: value })} onchange={commit} />
      <Slider label={tr('elements.opacity')} value={Math.round(selectedSticker.opacity * 100)} min={10} max={100} display={`${Math.round(selectedSticker.opacity * 100)}%`} oninput={(value) => setSticker({ opacity: value / 100 })} onchange={commit} />
      <div class="row-actions">
        <button class="secondary-btn" onclick={() => app.duplicateSticker(selectedSticker.id)}><Copy size={13} />{tr('common.duplicate')}</button>
        <button class="secondary-btn danger" onclick={() => app.removeSticker(selectedSticker.id)}><Trash2 size={13} />{tr('common.remove')}</button>
      </div>
    </section>
  {/if}
</div>

<style>
  .panel { display: flex; flex-direction: column; gap: 18px; }
  section { display: flex; flex-direction: column; gap: 9px; }
  .section-label { display: flex; align-items: center; justify-content: space-between; font-size: 9px; font-weight: 600; letter-spacing: 1.15px; text-transform: uppercase; color: var(--text-4); }
  .section-label.sub { margin-top: 2px; }
  .section-count { font-size: 9px; letter-spacing: 0; text-transform: none; font-weight: 500; }
  .hero-head { display: flex; align-items: flex-start; gap: 9px; }
  .hero-head strong { display: block; font-size: 11.5px; font-weight: 600; color: var(--text-2); margin-bottom: 2px; }
  .hero-head p { font-size: 9.5px; line-height: 1.45; color: var(--text-4); }
  .hero-icon { width: 28px; height: 28px; flex-shrink: 0; display: grid; place-items: center; border-radius: 7px; color: var(--accent); background: var(--accent-soft); }
  .hero-icon.sticker { color: #ffd166; background: rgba(255, 209, 102, 0.12); }
  .primary-btn { display: flex; align-items: center; justify-content: center; gap: 7px; height: 34px; border-radius: 7px; background: var(--accent); color: #1a0d09; font-size: 11px; font-weight: 600; }
  .primary-btn:hover { background: var(--accent-hover); }
  .layer-list { display: flex; flex-wrap: wrap; gap: 5px; }
  .layer-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; height: 25px; padding: 0 7px; border: 1px solid var(--border); border-radius: 5px; background: var(--surface); color: var(--text-3); font-size: 9.5px; }
  .layer-chip span { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .layer-chip.active { border-color: var(--accent-line); color: var(--accent); background: var(--accent-soft); }
  .text-input { width: 100%; min-height: 64px; resize: vertical; padding: 8px 9px; border-radius: 7px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 12px; line-height: 1.4; outline: none; }
  .text-input:focus { border-color: var(--accent-line); }
  .font-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .font-card { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 6px 3px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text-3); min-width: 0; }
  .font-card:hover { border-color: var(--border-strong); color: var(--text); }
  .font-card.active { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
  .font-sample { font-size: 17px; line-height: 1.1; }
  .font-label { font-size: 8px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .inline-toggles { display: flex; gap: 5px; }
  .toggle { height: 29px; min-width: 34px; padding: 0 9px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text-3); font-size: 11px; }
  .toggle.wide { flex: 1; font-size: 9.5px; }
  .toggle.active { border-color: var(--accent-line); color: var(--accent); background: var(--accent-soft); }
  .align-wrap { display: flex; flex-direction: column; gap: 5px; }
  .mini-label { font-size: 9.5px; color: var(--text-4); }
  .color-row { display: flex; flex-direction: column; gap: 5px; }
  .swatches { display: flex; flex-wrap: wrap; gap: 5px; }
  .swatch { width: 21px; height: 21px; border-radius: 5px; border: 2px solid transparent; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.14); }
  .swatch.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .swatch.transparent { background: repeating-conic-gradient(#555 0 25%, #888 0 50%) 50% / 10px 10px; }
  .swatch.dark-swatch { box-shadow: inset 0 0 0 1px rgba(0,0,0,0.55); }
  .custom-swatch { position: relative; width: 21px; height: 21px; border-radius: 5px; border: 1px solid var(--border-strong); overflow: hidden; display: grid; place-items: center; background: var(--surface); cursor: pointer; }
  .custom-swatch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .custom-swatch span { width: 11px; height: 11px; border-radius: 3px; pointer-events: none; box-shadow: 0 0 0 1px rgba(0,0,0,0.35); }
  .row-actions { display: flex; gap: 6px; }
  .secondary-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px; height: 30px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text-2); font-size: 10px; }
  .secondary-btn:hover { border-color: var(--accent-line); color: var(--accent); }
  .secondary-btn.danger:hover { color: var(--red); border-color: var(--red); }
  .cats { display: flex; flex-wrap: wrap; gap: 4px; }
  .cat { height: 24px; padding: 0 7px; border-radius: 5px; border: 1px solid var(--border); color: var(--text-3); font-size: 9px; }
  .cat:hover { color: var(--text-2); }
  .cat.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent); }
  .sticker-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; max-height: 230px; overflow-y: auto; padding: 2px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: 7px; }
  .sticker-btn { aspect-ratio: 1; display: grid; place-items: center; border-radius: 5px; padding: 3px; }
  .sticker-btn:hover { background: var(--elevated); transform: scale(1.08); }
  .sticker-btn img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
  @media (max-width: 760px) {
    .sticker-btn { min-height: 38px; }
    .toggle, .secondary-btn, .primary-btn, .cat { min-height: 36px; }
  }
</style>
