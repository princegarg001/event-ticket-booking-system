import { defineConfig, type DefaultTheme } from 'vitepress';
import { mermaidFences } from './mermaid-fences';

const sprints: DefaultTheme.SidebarItem[] = [
  { text: '0 · Foundations', link: '/delivery/sprint-0' },
  { text: '1 · Authentication', link: '/delivery/sprint-1' },
  { text: '2 · Events and admin CRUD', link: '/delivery/sprint-2' },
  { text: '3 · Search', link: '/delivery/sprint-3' },
  { text: '4 · Booking', link: '/delivery/sprint-4' },
  { text: '5 · Cancellation and hardening', link: '/delivery/sprint-5' },
  { text: '6 · Frontend', link: '/delivery/sprint-6' },
  { text: '7 · Quality and ship', link: '/delivery/sprint-7' },
  { text: '8 · Verification and docs', link: '/delivery/sprint-8' },
];

export default defineConfig({
  title: 'Ticketly',
  description:
    'Event Ticket Booking System: architecture, flows, API, delivery and decisions.',
  // Hosting under a sub-path (e.g. GitHub Pages project sites) sets DOCS_BASE=/repo-name/.
  base: process.env.DOCS_BASE ?? '/',
  cleanUrls: true,
  lastUpdated: false,
  srcExclude: ['README.md'],
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${process.env.DOCS_BASE ?? '/'}logo.svg` }],
    ['meta', { name: 'theme-color', content: '#4f46e5' }],
  ],
  markdown: {
    config: (md) => mermaidFences(md),
  },
  vite: {
    optimizeDeps: { include: ['mermaid'] },
    build: { chunkSizeWarningLimit: 4000 }, // mermaid is loaded lazily, on pages that use it
  },
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Guide', link: '/guide/introduction', activeMatch: '/guide/' },
      { text: 'Architecture', link: '/architecture/overview', activeMatch: '/architecture/' },
      { text: 'Flows', link: '/flows/booking', activeMatch: '/flows/' },
      { text: 'API', link: '/api/endpoints', activeMatch: '/api/' },
      { text: 'Delivery', link: '/delivery/sprints', activeMatch: '/delivery/' },
      {
        text: 'More',
        items: [
          { text: 'Quality and testing', link: '/quality/testing' },
          { text: 'Architecture decisions', link: '/decisions/' },
          { text: 'Deployment', link: '/operations/deployment' },
          { text: 'Security', link: '/operations/security' },
        ],
      },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Introduction', link: '/guide/introduction' },
          { text: 'Getting started', link: '/guide/getting-started' },
        ],
      },
      {
        text: 'Architecture',
        items: [
          { text: 'System overview', link: '/architecture/overview' },
          { text: 'Hexagonal modules', link: '/architecture/modules' },
          { text: 'Domain model', link: '/architecture/domain' },
          { text: 'Data model', link: '/architecture/data-model' },
          { text: 'Frontend', link: '/architecture/frontend' },
        ],
      },
      {
        text: 'Flows',
        items: [
          { text: 'Authentication', link: '/flows/authentication' },
          { text: 'Booking under concurrency', link: '/flows/booking' },
          { text: 'Idempotent retries', link: '/flows/idempotency' },
          { text: 'Cancellation', link: '/flows/cancellation' },
          { text: 'Admin edits', link: '/flows/admin' },
        ],
      },
      {
        text: 'API',
        items: [
          { text: 'Endpoints', link: '/api/endpoints' },
          { text: 'Error contract', link: '/api/errors' },
        ],
      },
      {
        text: 'Quality',
        items: [
          { text: 'Testing strategy', link: '/quality/testing' },
          { text: 'CI pipeline', link: '/quality/ci' },
          { text: 'Test report', link: '/quality/test-report' },
        ],
      },
      {
        text: 'Delivery',
        items: [
          { text: 'Sprint overview', link: '/delivery/sprints' },
          { text: 'Ways of working', link: '/delivery/workflow' },
          { text: 'Sprints', collapsed: false, items: sprints },
        ],
      },
      {
        text: 'Decisions',
        items: [{ text: 'Architecture decision records', link: '/decisions/' }],
      },
      {
        text: 'Operations',
        items: [
          { text: 'Deployment', link: '/operations/deployment' },
          { text: 'Security', link: '/operations/security' },
        ],
      },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/princegarg001/event-ticket-booking-system' },
    ],
    outline: { level: [2, 3] },
    search: { provider: 'local' },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Ticketly — Event Ticket Booking System',
    },
  },
});
