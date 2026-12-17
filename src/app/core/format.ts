import { Units } from './models';
import { localDate } from './forecast';

export function temp(c: number, units: Units): number {
  return Math.round(units === 'imperial' ? c * 9 / 5 + 32 : c);
}

export function wind(ms: number, units: Units): string {
  return units === 'imperial' ? `${Math.round(ms * 2.237)} mph` : `${Math.round(ms * 3.6)} km/h`;
}

export function compass(deg: number): string {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
}

export function clock(dt: number, tz: number): string {
  return localDate(dt, tz).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
}

export function hour(dt: number, tz: number): string {
  return localDate(dt, tz).toLocaleTimeString(undefined, { hour: 'numeric', timeZone: 'UTC' });
}

export function weekday(dt: number, tz: number, today: number): string {
  const d = localDate(dt, tz).toISOString().slice(0, 10);
  const t = localDate(today, tz).toISOString().slice(0, 10);
  if (d === t) return 'Today';
  return localDate(dt, tz).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
}

export function iconUrl(icon: string, size: 2 | 4 = 2): string {
  return `https://openweathermap.org/img/wn/${icon}@${size}x.png`;
}

export function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const AQI_LABELS = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very poor'];
export const AQI_ADVICE = [
  '',
  'Air quality is great. Enjoy time outdoors.',
  'Air quality is acceptable for almost everyone.',
  'Sensitive groups may want to limit long outdoor exertion.',
  'Consider reducing time outdoors, especially strenuous activity.',
  'Avoid outdoor activity where you can.',
];
