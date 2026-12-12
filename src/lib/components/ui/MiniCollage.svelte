<script lang="ts">
  import type { Cell, SelectedImage } from '$lib/render/types.js';

  interface Props {
    cells: Cell[];
    images: SelectedImage[];
    gap?: number;
  }
  let { cells, images, gap = 1.5 }: Props = $props();

  function clip(shape: string | undefined): string {
    if (shape === 'hexagon') return 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)';
    if (shape === 'diamond') return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    if (shape === 'star') return 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)';
    return '';
  }
</script>

<div class="mini">
  {#each cells as cell, index}
    <div
      class="cell"
      style="
        left: {cell.x * 100}%;
        top: {cell.y * 100}%;
        width: {cell.w * 100}%;
        height: {cell.h * 100}%;
        padding: {gap}px;
      "
    >
      <div
        class="photo"
        style="
          background-image: {images[index] ? `url(${images[index].thumbUrl})` : 'none'};
          border-radius: {cell.shape === 'circle' || cell.shape === 'ellipse' ? '50%' : '1px'};
          clip-path: {cell.shape && cell.shape !== 'rect' && cell.shape !== 'circle' && cell.shape !== 'ellipse' ? clip(cell.shape) : 'none'};
        "
      ></div>
    </div>
  {/each}
</div>

<style>
  .mini {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--surface-2);
  }
  .cell {
    position: absolute;
    box-sizing: border-box;
  }
  .photo {
    width: 100%;
    height: 100%;
    background-color: var(--elevated);
    background-size: cover;
    background-position: center;
  }
</style>
