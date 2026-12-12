<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    display?: string;
    disabled?: boolean;
    oninput: (value: number) => void;
    onchange?: (value: number) => void;
  }
  let { label, value, min, max, step = 1, display, disabled = false, oninput, onchange }: Props = $props();
</script>

<div class="slider-field" class:disabled>
  <div class="slider-header">
    <span class="label">{label}</span>
    <span class="value">{display ?? value}</span>
  </div>
  <input
    type="range"
    {min}
    {max}
    {step}
    {value}
    {disabled}
    oninput={(event) => oninput(Number((event.currentTarget as HTMLInputElement).value))}
    onchange={(event) => onchange?.(Number((event.currentTarget as HTMLInputElement).value))}
  />
</div>

<style>
  .slider-field { display: flex; flex-direction: column; gap: 7px; }
  .slider-field.disabled { opacity: 0.45; }
  .slider-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .label { font-size: 11.5px; font-weight: 500; color: var(--text-2); }
  .value { font-size: 10.5px; font-weight: 600; color: var(--text-3); font-variant-numeric: tabular-nums; }
</style>
