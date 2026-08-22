import {
  Chart,
  Colors,
  type ChartConfiguration,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  TimeScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Title,
  Filler,
  LineController,
  BarController,
  PieController,
  DoughnutController,
  ScatterController,
  RadarController,
  PolarAreaController,
  BubbleController,
} from 'chart.js';
import type { RenderBarrier } from '../render-barrier';

// Brand palette — matches the app's accent tokens (indigo/teal/rose/amber + lighter shades).
const PALETTE = [
  'rgb(79, 70, 229)',   // indigo-600
  'rgb(13, 148, 136)',  // teal-600
  'rgb(225, 29, 72)',   // rose-600
  'rgb(217, 119, 6)',   // amber-600
  'rgb(99, 102, 241)',  // indigo-500
  'rgb(20, 184, 166)',  // teal-500
  'rgb(244, 63, 94)',   // rose-500
  'rgb(245, 158, 11)',  // amber-500
];

function withAlpha(rgb: string, a: number): string {
  return rgb.replace('rgb(', 'rgba(').replace(')', `, ${a})`);
}

let registered = false;
function ensureRegistered(): void {
  if (registered) return;
  Chart.register(
    Colors,
    CategoryScale, LinearScale, RadialLinearScale, TimeScale,
    PointElement, LineElement, BarElement, ArcElement,
    Tooltip, Legend, Title, Filler,
    LineController, BarController, PieController, DoughnutController,
    ScatterController, RadarController, PolarAreaController, BubbleController,
  );
  registered = true;
}

function applyPalette(config: ChartConfiguration): void {
  const datasets = config.data?.datasets;
  if (!Array.isArray(datasets)) return;
  const isCircular = config.type === 'pie' || config.type === 'doughnut' || config.type === 'polarArea';
  datasets.forEach((ds: any, i: number) => {
    if (isCircular) {
      // One color per slice.
      if (ds.backgroundColor == null) {
        const len = Array.isArray(ds.data) ? ds.data.length : PALETTE.length;
        ds.backgroundColor = Array.from({ length: len }, (_, j) => PALETTE[j % PALETTE.length]);
      }
      if (ds.borderColor == null) ds.borderColor = '#ffffff';
      if (ds.borderWidth == null) ds.borderWidth = 2;
    } else {
      const color = PALETTE[i % PALETTE.length]!;
      if (ds.borderColor == null) ds.borderColor = color;
      if (ds.backgroundColor == null) {
        // line/scatter want a translucent fill area; bar wants a solid fill.
        ds.backgroundColor = config.type === 'bar' ? color : withAlpha(color, 0.2);
      }
      if (config.type === 'bar' && ds.borderWidth == null) ds.borderWidth = 0;
      if ((config.type === 'line' || config.type === 'scatter') && ds.pointBackgroundColor == null) {
        ds.pointBackgroundColor = color;
      }
      if ((config.type === 'radar' || config.type === 'bubble') && ds.pointBackgroundColor == null) {
        ds.pointBackgroundColor = color;
      }
      if ((config.type === 'radar' || config.type === 'bubble') && ds.pointBorderColor == null) {
        ds.pointBorderColor = color;
      }
      if (config.type === 'bubble' && ds.backgroundColor == null) {
        ds.backgroundColor = withAlpha(color, 0.35);
      }
    }
  });
}

const liveCharts = new Set<Chart>();
const instances = new WeakMap<HTMLElement, Chart>();

export async function renderChartsIn(
  root: HTMLElement,
  barrier: RenderBarrier,
  theme: string,
): Promise<void> {
  for (const chart of liveCharts) {
    try {
      chart.destroy();
    } catch {
      /* ignore */
    }
  }
  liveCharts.clear();

  ensureRegistered();
  const isDark = theme === 'dark';

  // Theme-aware Chart.js defaults. These cascade to tick labels, legend text,
  // scale titles, and grid-line color on every chart type.
  Chart.defaults.color = isDark ? '#a6adbb' : '#5c5547';
  Chart.defaults.borderColor = isDark ? 'rgba(230, 235, 244, 0.15)' : 'rgba(0, 0, 0, 0.1)';
  const placeholders = Array.from(root.querySelectorAll<HTMLElement>('.chart-pending'));
  for (const ph of placeholders) {
    const key = barrier.acquire('chart');
    try {
      const raw = decodeURIComponent(ph.dataset['config'] ?? '');
      const config = JSON.parse(raw) as ChartConfiguration;

      // Defaults: deterministic, print-friendly.
      config.options = {
        responsive: false,
        animation: false,
        ...(config.options ?? {}),
      };
      applyPalette(config);

      const width = Number(ph.dataset['width']) || 600;
      const height = Number(ph.dataset['height']) || 360;

      // Destroy any prior chart on this element to prevent canvas reuse errors.
      const prev = instances.get(ph);
      if (prev) prev.destroy();

      ph.classList.remove('chart-pending');
      ph.classList.add('chart');
      ph.innerHTML = '';

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      ph.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('chart: 2d context unavailable');
      const chart = new Chart(ctx, config);
      liveCharts.add(chart);
      instances.set(ph, chart);
    } catch (err) {
      ph.classList.remove('chart-pending');
      ph.classList.add('render-error');
      ph.textContent = `Chart error: ${(err as Error).message}`;
    } finally {
      barrier.release(key);
    }
  }
}

