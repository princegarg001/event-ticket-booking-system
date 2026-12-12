<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useData } from 'vitepress';
import { mermaidTheme } from '../mermaid-theme';

const props = defineProps<{ code: string; caption?: string }>();
const { isDark } = useData();

const svg = ref('');
const error = ref('');
const expanded = ref(false);
const source = computed(() => decodeURIComponent(props.code));
const kind = computed(() => source.value.trim().split(/\s/)[0]);

let renders = 0;
async function render(): Promise<void> {
  const ticket = ++renders;
  const { default: mermaid } = await import('mermaid');
  // Labels are measured with whatever font is loaded at that moment: wait for the webfont.
  await document.fonts?.ready;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: mermaidTheme(isDark.value),
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    // VitePress gives `.vp-doc p` a taller line-height and margins than mermaid measured
    // with, which clips multi-line labels; pin them inside the SVG (id-scoped, so it wins).
    themeCSS: [
      '.label p, .nodeLabel p, .edgeLabel p, foreignObject p { margin: 0 !important; line-height: 1.5 !important; }',
      'foreignObject div, foreignObject span { line-height: 1.5 !important; }',
    ].join(' '),
    flowchart: { curve: 'basis', padding: 14, nodeSpacing: 40, rankSpacing: 48 },
    sequence: {
      mirrorActors: false,
      actorMargin: 50,
      messageMargin: 36,
      noteMargin: 10,
      wrap: true,
      width: 170,
    },
    er: { layoutDirection: 'LR' },
    gantt: {
      useWidth: 960,
      barHeight: 26,
      barGap: 8,
      topPadding: 44,
      leftPadding: 190,
      fontSize: 14,
      sectionFontSize: 14,
    },
    xyChart: { width: 760, height: 380 },
  });
  try {
    const id = `mmd-${Math.random().toString(36).slice(2, 10)}`;
    const result = await mermaid.render(id, source.value);
    if (ticket === renders) {
      svg.value = result.svg;
      error.value = '';
      await nextTick();
      choreograph();
    }
  } catch (cause) {
    if (ticket === renders) error.value = cause instanceof Error ? cause.message : String(cause);
  }
}

/**
 * Numbers the parts of the rendered SVG in drawing order (`--seq`), so CSS can reveal them as
 * a sequence: messages play top to bottom, nodes appear before the edges that join them.
 */
function choreograph(): void {
  const canvas = figure.value?.querySelector('.mmd__canvas');
  if (!canvas) return;
  // Never shrink below 72%: a wide diagram scrolls inside its card instead of becoming unreadable.
  const svgElement = canvas.querySelector('svg');
  const natural = svgElement?.viewBox?.baseVal?.width;
  if (svgElement && natural) svgElement.style.minWidth = `${Math.round(natural * 0.72)}px`;
  const number = (selector: string, offset = 0): number => {
    const parts = canvas.querySelectorAll<SVGElement>(selector);
    parts.forEach((part, index) => part.style.setProperty('--seq', String(index + offset)));
    return parts.length;
  };
  number('.messageLine0, .messageLine1');
  number('.messageText');
  const nodes = number('.node');
  number('.flowchart-link, .transition, .relation, .relationshipLine', Math.min(nodes, 12));
  number('.task');
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') expanded.value = false;
}

const figure = ref<HTMLElement | null>(null);
const visible = ref(false);
let observer: IntersectionObserver | undefined;

onMounted(() => {
  void render();
  window.addEventListener('keydown', onKey);
  if (!('IntersectionObserver' in window)) {
    visible.value = true;
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        visible.value = true;
        observer?.disconnect();
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  if (figure.value) observer.observe(figure.value);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  observer?.disconnect();
  document.documentElement.classList.remove('mmd-lock');
});
watch(isDark, () => void render());
watch(expanded, (open) => document.documentElement.classList.toggle('mmd-lock', open));
</script>

<template>
  <figure
    ref="figure"
    class="mmd"
    :class="[`mmd--${kind}`, { 'mmd--ready': svg, 'mmd--visible': visible }]"
    :data-kind="kind"
  >
    <div v-if="error" class="mmd__error" role="alert">
      <strong>Diagram failed to render.</strong>
      <pre>{{ error }}</pre>
    </div>
    <template v-else>
      <div v-if="!svg" class="mmd__skeleton" aria-hidden="true" />
      <div v-else class="mmd__canvas" v-html="svg" />
      <button
        v-if="svg"
        class="mmd__expand"
        type="button"
        aria-label="Expand diagram"
        title="Expand"
        @click="expanded = true"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </template>
    <figcaption v-if="caption">{{ caption }}</figcaption>

    <Teleport to="body">
      <Transition name="mmd-modal">
        <div
          v-if="expanded"
          class="mmd-modal"
          role="dialog"
          aria-modal="true"
          :aria-label="caption || 'Diagram'"
          @click.self="expanded = false"
        >
          <div class="mmd-modal__panel">
            <header>
              <span>{{ caption || 'Diagram' }}</span>
              <button type="button" aria-label="Close" @click="expanded = false">✕</button>
            </header>
            <div class="mmd-modal__body" :class="`mmd--${kind}`" v-html="svg" />
          </div>
        </div>
      </Transition>
    </Teleport>
  </figure>
</template>
