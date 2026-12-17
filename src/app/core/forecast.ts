import { Condition, DayForecast, HourPoint } from './models';

/** Raw 3-hour step from OpenWeather /data/2.5/forecast */
export interface ForecastStep {
  dt: number;
  main: { temp: number; temp_min: number; temp_max: number };
  weather: Condition[];
  pop?: number;
}

/** A Date whose UTC fields read as the location's local wall-clock time. */
export function localDate(dt: number, tzOffset: number): Date {
  return new Date((dt + tzOffset) * 1000);
}

export function toHourly(steps: ForecastStep[], count = 8): HourPoint[] {
  return steps.slice(0, count).map(s => ({
    dt: s.dt,
    temp: s.main.temp,
    pop: s.pop ?? 0,
    condition: s.weather[0],
  }));
}

/**
 * Groups 3-hour steps into calendar days in the location's time zone.
 * Uses the step nearest local midday for the day's icon.
 */
export function toDaily(steps: ForecastStep[], tzOffset: number, days = 5): DayForecast[] {
  const byDay = new Map<string, ForecastStep[]>();
  for (const s of steps) {
    const key = localDate(s.dt, tzOffset).toISOString().slice(0, 10);
    const bucket = byDay.get(key) ?? [];
    bucket.push(s);
    byDay.set(key, bucket);
  }

  const result: DayForecast[] = [];
  for (const bucket of byDay.values()) {
    const midday = bucket.reduce((best, s) => {
      const h = localDate(s.dt, tzOffset).getUTCHours();
      const bh = localDate(best.dt, tzOffset).getUTCHours();
      return Math.abs(h - 13) < Math.abs(bh - 13) ? s : best;
    });
    result.push({
      dt: midday.dt,
      min: Math.min(...bucket.map(s => s.main.temp_min)),
      max: Math.max(...bucket.map(s => s.main.temp_max)),
      pop: Math.max(...bucket.map(s => s.pop ?? 0)),
      condition: midday.weather[0],
    });
  }
  return result.slice(0, days);
}

/** Maps an OpenWeather condition to a coarse "sky" used for theming. */
export function skyFor(c: Condition | undefined): string {
  if (!c) return 'clear-day';
  const night = c.icon.endsWith('n');
  if (c.id >= 200 && c.id < 300) return 'storm';
  if (c.id >= 300 && c.id < 600) return night ? 'rain-night' : 'rain';
  if (c.id >= 600 && c.id < 700) return 'snow';
  if (c.id >= 700 && c.id < 800) return 'mist';
  if (c.id === 800) return night ? 'clear-night' : 'clear-day';
  return night ? 'clouds-night' : 'clouds';
}
