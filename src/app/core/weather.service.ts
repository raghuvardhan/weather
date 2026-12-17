import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subject, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ForecastStep, skyFor, toDaily, toHourly } from './forecast';
import { AirQuality, CurrentWeather, Place, Units, WeatherBundle } from './models';

const API = 'https://api.openweathermap.org';
const DEFAULT_PLACE: Place = { name: 'Bengaluru', state: 'Karnataka', country: 'IN', lat: 12.9768, lon: 77.5901 };
const STORE_RECENT = 'wx.recent';
const STORE_UNITS = 'wx.units';

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private http = inject(HttpClient);
  private key = environment.openWeatherApiKey;
  private load$ = new Subject<Place>();

  readonly data = signal<WeatherBundle | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly units = signal<Units>(read<Units>(STORE_UNITS, 'metric'));
  readonly recent = signal<Place[]>(read<Place[]>(STORE_RECENT, []));
  readonly sky = computed(() => skyFor(this.data()?.current.condition));

  constructor() {
    this.load$.pipe(
      tap(() => { this.loading.set(true); this.error.set(null); }),
      switchMap(place => this.fetchAll(place).pipe(
        catchError(err => {
          this.error.set(err?.status === 401
            ? 'The weather service rejected the API key.'
            : 'Could not load the weather. Check your connection and try again.');
          return of(null);
        }),
      )),
    ).subscribe(bundle => {
      this.loading.set(false);
      if (bundle) { this.data.set(bundle); this.remember(bundle.place); }
    });
  }

  /** Load the last place viewed, or the default city. */
  start(): void { this.select(this.recent()[0] ?? DEFAULT_PLACE); }

  select(place: Place): void { this.load$.next(place); }

  refresh(): void { const p = this.data()?.place; if (p) this.select(p); }

  setUnits(u: Units): void { this.units.set(u); write(STORE_UNITS, u); }

  searchPlaces(query: string): Observable<Place[]> {
    const q = query.trim();
    if (q.length < 2) return of([]);
    const params = new HttpParams().set('q', q).set('limit', 5).set('appid', this.key);
    return this.http.get<Place[]>(`${API}/geo/1.0/direct`, { params }).pipe(
      map(list => dedupe(list.map(clean))),
      catchError(() => of([])),
    );
  }

  /** Uses the browser's location; resolves to an error message or null. */
  useMyLocation(): Promise<string | null> {
    return new Promise(resolve => {
      if (!('geolocation' in navigator)) { resolve('Location is not available in this browser.'); return; }
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        const params = new HttpParams().set('lat', lat).set('lon', lon).set('limit', 1).set('appid', this.key);
        this.http.get<Place[]>(`${API}/geo/1.0/reverse`, { params }).pipe(
          catchError(() => of([] as Place[])),
        ).subscribe(list => {
          this.select(list[0] ? { ...clean(list[0]), lat, lon } : { name: 'My location', country: '', lat, lon });
          resolve(null);
        });
      }, err => resolve(err.code === err.PERMISSION_DENIED
        ? 'Location permission was denied.'
        : 'Could not get your location.'), { timeout: 10000, maximumAge: 600000 });
    });
  }

  private fetchAll(place: Place): Observable<WeatherBundle> {
    const params = new HttpParams().set('lat', place.lat).set('lon', place.lon).set('appid', this.key);
    const metric = params.set('units', 'metric');
    return forkJoin({
      current: this.http.get<any>(`${API}/data/2.5/weather`, { params: metric }),
      forecast: this.http.get<any>(`${API}/data/2.5/forecast`, { params: metric }),
      air: this.http.get<any>(`${API}/data/2.5/air_pollution`, { params }).pipe(catchError(() => of(null))),
    }).pipe(map(({ current, forecast, air }) => {
      const tz: number = current.timezone ?? forecast.city?.timezone ?? 0;
      const steps: ForecastStep[] = forecast.list ?? [];
      return {
        place,
        current: toCurrent(current),
        hourly: toHourly(steps),
        daily: toDaily(steps, tz),
        air: toAir(air),
        fetchedAt: Date.now(),
      };
    }));
  }

  private remember(place: Place): void {
    const same = (a: Place) => Math.abs(a.lat - place.lat) < 0.01 && Math.abs(a.lon - place.lon) < 0.01;
    const next = [place, ...this.recent().filter(p => !same(p))].slice(0, 5);
    this.recent.set(next);
    write(STORE_RECENT, next);
  }
}

function clean(p: any): Place {
  return { name: p.name, state: p.state, country: p.country, lat: p.lat, lon: p.lon };
}

function dedupe(list: Place[]): Place[] {
  const seen = new Set<string>();
  return list.filter(p => { const k = `${p.name}|${p.state}|${p.country}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

function toCurrent(r: any): CurrentWeather {
  return {
    dt: r.dt, timezone: r.timezone ?? 0,
    temp: r.main.temp, feelsLike: r.main.feels_like, tempMin: r.main.temp_min, tempMax: r.main.temp_max,
    humidity: r.main.humidity, pressure: r.main.pressure, visibility: r.visibility ?? 10000,
    windSpeed: r.wind?.speed ?? 0, windDeg: r.wind?.deg ?? 0, clouds: r.clouds?.all ?? 0,
    sunrise: r.sys.sunrise, sunset: r.sys.sunset, condition: r.weather[0],
  };
}

function toAir(r: any): AirQuality | null {
  const x = r?.list?.[0];
  if (!x) return null;
  return { aqi: x.main.aqi, pm2_5: x.components.pm2_5, pm10: x.components.pm10, o3: x.components.o3, no2: x.components.no2 };
}
