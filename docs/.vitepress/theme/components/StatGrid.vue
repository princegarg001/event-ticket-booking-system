<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

interface Stat {
  value: number;
  /** Shown after the number, e.g. "%". */
  suffix?: string;
  decimals?: number;
  label: string;
  hint?: string;
}

const props = defineProps<{ stats: Stat[] }>();
const shown = ref(props.stats.map((stat) => stat.value)); // SSR and no-JS show final values
const root = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | undefined;
let frame = 0;

function countUp(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now();
  const duration = 1100;
  const step = (now: number): void => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    shown.value = props.stats.map((stat) => stat.value * eased);
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

onMounted(() => {
  if (!('IntersectionObserver' in window) || !root.value) return;
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer?.disconnect();
      countUp();
    }
  });
  observer.observe(root.value);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
});

const format = (value: number, decimals = 0): string => value.toFixed(decimals);
</script>

<template>
  <div ref="root" class="stat-grid">
    <div v-for="(stat, index) in stats" :key="stat.label" class="stat" :style="{ '--i': index }">
      <div class="stat__value">
        {{ format(shown[index], stat.decimals) }}<span v-if="stat.suffix">{{ stat.suffix }}</span>
      </div>
      <div class="stat__label">{{ stat.label }}</div>
      <div v-if="stat.hint" class="stat__hint">{{ stat.hint }}</div>
    </div>
  </div>
</template>
