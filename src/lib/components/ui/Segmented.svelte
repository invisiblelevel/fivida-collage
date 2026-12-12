<script lang="ts">
  interface Option { value: string; label: string; }
  interface Props {
    options: Option[];
    value: string;
    onselect: (value: string) => void;
    accent?: boolean;
    compact?: boolean;
  }
  let { options, value, onselect, accent = false, compact = false }: Props = $props();
</script>

<div class="segmented" class:compact role="group">
  {#each options as option}
    <button
      type="button"
      class:active={value === option.value}
      class:accent
      onclick={() => onselect(option.value)}
    >
      {option.label}
    </button>
  {/each}
</div>

<style>
  .segmented {
    display: flex;
    gap: 3px;
    padding: 3px;
    background: var(--surface);
    border: 1px solid var(--border-soft);
    border-radius: var(--radius);
  }
  button {
    flex: 1;
    min-width: 0;
    height: 27px;
    padding: 0 7px;
    border-radius: 5px;
    color: var(--text-3);
    font-size: 10.5px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: background 0.15s, color 0.15s, box-shadow 0.15s;
  }
  button:hover { color: var(--text-2); }
  button.active {
    background: var(--elevated);
    color: var(--text);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  }
  button.active.accent {
    background: var(--accent-soft);
    color: var(--accent);
    box-shadow: inset 0 0 0 1px var(--accent-line);
  }
  .compact button { height: 22px; padding: 0 8px; font-size: 9.5px; }
</style>
