import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, effect, input, signal } from '@angular/core';
import type * as Leaflet from 'leaflet';
import { environment } from 'src/environments/environment';

type Layer = 'precipitation_new' | 'clouds_new' | 'temp_new';

@Component({
  selector: 'wx-map',
  standalone: true,
  template: `
    <div class="map-head">
      <h2 class="card-title">Weather map</h2>
      <div class="segmented" role="group" aria-label="Map layer">
        @for (l of layers; track l.id) {
          <button type="button" [attr.aria-pressed]="layer() === l.id" (click)="setLayer(l.id)">{{ l.label }}</button>
        }
      </div>
    </div>
    <div #el class="map" aria-label="Map of the selected place"></div>
  `,
})
export class MapComponent implements AfterViewInit, OnDestroy {
  readonly lat = input.required<number>();
  readonly lon = input.required<number>();
  readonly layer = signal<Layer>('precipitation_new');
  readonly layers = [
    { id: 'precipitation_new' as Layer, label: 'Rain' },
    { id: 'clouds_new' as Layer, label: 'Clouds' },
    { id: 'temp_new' as Layer, label: 'Temp' },
  ];

  @ViewChild('el') el!: ElementRef<HTMLDivElement>;
  private L?: typeof Leaflet;
  private map?: Leaflet.Map;
  private marker?: Leaflet.CircleMarker;
  private overlay?: Leaflet.TileLayer;

  constructor() {
    effect(() => {
      const lat = this.lat(), lon = this.lon();
      if (this.map && this.marker) { this.map.setView([lat, lon], 8); this.marker.setLatLng([lat, lon]); }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    // Leaflet is loaded on demand so it never delays the first paint.
    const mod: any = await import('leaflet');
    const L: typeof Leaflet = mod.default ?? mod;
    this.L = L;
    this.map = L.map(this.el.nativeElement, { zoomControl: true, scrollWheelZoom: false, attributionControl: true })
      .setView([this.lat(), this.lon()], 8);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 18, subdomains: 'abcd',
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/">CARTO</a>',
    }).addTo(this.map);
    this.marker = L.circleMarker([this.lat(), this.lon()], { radius: 7, weight: 3, color: '#fff', fillColor: '#2563eb', fillOpacity: 1 }).addTo(this.map);
    this.setLayer(this.layer());
  }

  setLayer(id: Layer): void {
    this.layer.set(id);
    if (!this.map || !this.L) return;
    this.overlay?.remove();
    this.overlay = this.L.tileLayer(`https://tile.openweathermap.org/map/${id}/{z}/{x}/{y}.png?appid=${environment.openWeatherApiKey}`, {
      opacity: id === 'temp_new' ? 0.55 : 0.9,
      attribution: 'Weather © <a href="https://openweathermap.org/">OpenWeather</a>',
    }).addTo(this.map);
  }

  ngOnDestroy(): void { this.map?.remove(); }
}
