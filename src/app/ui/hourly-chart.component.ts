import { Component, computed, input } from '@angular/core';
import { HourPoint, Units } from '../core/models';
import { hour, iconUrl, temp } from '../core/format';

const W = 960, H = 130, PAD_X = 44, TOP = 34, BOTTOM = 22;

@Component({
  selector: 'wx-hourly-chart',
  standalone: true,
  template: `
    <div class="hourly-scroll">
      <svg class="hourly-svg" [attr.viewBox]="'0 0 ' + W + ' ' + (H + 64)" role="img"
           [attr.aria-label]="summary()">
        <defs>
          <linearGradient id="hfill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="currentColor" stop-opacity=".22"/>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="h-area" [attr.d]="area()"/>
        <path class="h-line" [attr.d]="line()"/>
        @for (p of pts(); track p.x) {
          <circle class="h-dot" [attr.cx]="p.x" [attr.cy]="p.y" r="3.5"/>
          <text class="h-temp" [attr.x]="p.x" [attr.y]="p.y - 12" text-anchor="middle">{{ p.t }}°</text>
          <image [attr.href]="p.icon" [attr.x]="p.x - 18" [attr.y]="H + 2" width="36" height="36"/>
          @if (p.pop >= 10) { <text class="h-pop" [attr.x]="p.x" [attr.y]="H + 44" text-anchor="middle">{{ p.pop }}%</text> }
          <text class="h-hour" [attr.x]="p.x" [attr.y]="H + 60" text-anchor="middle">{{ p.label }}</text>
        }
      </svg>
    </div>
  `,
})
export class HourlyChartComponent {
  readonly points = input.required<HourPoint[]>();
  readonly units = input.required<Units>();
  readonly tz = input.required<number>();
  readonly W = W; readonly H = H;

  readonly pts = computed(() => {
    const list = this.points();
    const temps = list.map(p => temp(p.temp, this.units()));
    const lo = Math.min(...temps), hi = Math.max(...temps);
    const span = Math.max(hi - lo, 4);
    const step = (W - PAD_X * 2) / Math.max(list.length - 1, 1);
    return list.map((p, i) => ({
      x: PAD_X + i * step,
      y: TOP + (1 - (temps[i] - lo) / span) * (H - TOP - BOTTOM),
      t: temps[i],
      pop: Math.round(p.pop * 100),
      icon: iconUrl(p.condition.icon),
      label: i === 0 ? 'Now' : hour(p.dt, this.tz()),
    }));
  });

  readonly line = computed(() => smooth(this.pts()));
  readonly area = computed(() => {
    const p = this.pts();
    if (!p.length) return '';
    return `${smooth(p)} L ${p[p.length - 1].x} ${H - 6} L ${p[0].x} ${H - 6} Z`;
  });
  readonly summary = computed(() =>
    'Temperature over the next 24 hours: ' + this.pts().map(p => `${p.label} ${p.t}°`).join(', '));
}

/** Catmull-Rom → cubic Bézier for a gentle curve through every point. */
function smooth(p: { x: number; y: number }[]): string {
  if (p.length < 2) return '';
  let d = `M ${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}
