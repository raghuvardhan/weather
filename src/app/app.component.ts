import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, effect, inject } from '@angular/core';
import { WeatherService } from './core/weather.service';
import { SearchComponent } from './ui/search.component';
import { HourlyChartComponent } from './ui/hourly-chart.component';
import { MapComponent } from './ui/map.component';
import { AQI_ADVICE, AQI_LABELS, capitalise, clock, compass, iconUrl, temp, weekday, wind } from './core/format';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SearchComponent, HourlyChartComponent, MapComponent, DecimalPipe],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  readonly wx = inject(WeatherService);
  readonly d = this.wx.data;
  readonly u = this.wx.units;

  // helpers exposed to the template
  readonly t = (c: number) => temp(c, this.u());
  readonly icon = iconUrl;
  readonly cap = capitalise;
  readonly aqiLabels = AQI_LABELS;
  readonly aqiAdvice = AQI_ADVICE;

  readonly view = computed(() => {
    const b = this.d();
    if (!b) return null;
    const c = b.current, tz = c.timezone, u = this.u();
    // Today's range should include the temperature right now, not just the hours still to come.
    const daily = b.daily.map((x, i) => i === 0 ? { ...x, min: Math.min(x.min, c.temp), max: Math.max(x.max, c.temp) } : x);
    const lo = Math.min(...daily.map(x => x.min)), hi = Math.max(...daily.map(x => x.max));
    const span = Math.max(hi - lo, 1);
    return {
      placeLine: [b.place.state, b.place.country].filter(Boolean).join(', '),
      localTime: clock(Math.floor(Date.now() / 1000), tz),
      wind: wind(c.windSpeed, u), windDir: compass(c.windDeg),
      visibility: u === 'imperial' ? `${(c.visibility / 1609).toFixed(1)} mi` : `${(c.visibility / 1000).toFixed(1)} km`,
      sunrise: clock(c.sunrise, tz), sunset: clock(c.sunset, tz),
      daylight: daylight(c.sunrise, c.sunset),
      today: daily[0],
      days: daily.map(x => ({
        ...x,
        label: weekday(x.dt, tz, c.dt),
        left: ((x.min - lo) / span) * 100,
        width: Math.max(((x.max - x.min) / span) * 100, 6),
      })),
    };
  });

  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // Tint the page to match the sky at the selected place.
    effect(() => document.documentElement.setAttribute('data-sky', this.wx.sky()));
    effect(() => {
      const b = this.d();
      document.title = b ? `${temp(b.current.temp, this.u())}° ${b.place.name} · Weather` : 'Weather';
    });
  }

  ngOnInit(): void {
    this.wx.start();
    this.timer = setInterval(() => this.wx.refresh(), 10 * 60 * 1000);
  }

  ngOnDestroy(): void { clearInterval(this.timer); }
}

function daylight(rise: number, set: number): string {
  const m = Math.round((set - rise) / 60);
  return `${Math.floor(m / 60)}h ${m % 60}m of daylight`;
}
