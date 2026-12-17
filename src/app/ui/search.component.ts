import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WeatherService } from '../core/weather.service';
import { Place } from '../core/models';

@Component({
  selector: 'wx-search',
  standalone: true,
  template: `
    <div class="search" [class.open]="open()">
      <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input #box type="search" placeholder="Search for a city"
        role="combobox" aria-label="Search for a city" aria-autocomplete="list"
        [attr.aria-expanded]="open()" aria-controls="place-list"
        [attr.aria-activedescendant]="active() >= 0 ? 'place-' + active() : null"
        [value]="query()" (input)="onInput(box.value)" (keydown)="onKey($event)" (focus)="onFocus()">
      <button class="locate" type="button" (click)="locate()" [disabled]="locating()"
        title="Use my location" aria-label="Use my location">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="8"/></svg>
      </button>

      @if (open()) {
        <ul class="suggestions" id="place-list" role="listbox">
          @if (!query().trim() && wx.recent().length) { <li class="hint" role="presentation">Recent</li> }
          @for (p of items(); track $index) {
            <li role="option" [id]="'place-' + $index" [attr.aria-selected]="$index === active()"
                [class.active]="$index === active()" (mousedown)="pick(p, $event)" (mouseenter)="active.set($index)">
              <span class="name">{{ p.name }}</span>
              <span class="where">{{ p.state ? p.state + ', ' : '' }}{{ p.country }}</span>
            </li>
          } @empty {
            @if (query().trim().length >= 2) { <li class="hint">No matching places</li> }
          }
        </ul>
      }
    </div>
    @if (message()) { <p class="search-msg" role="status">{{ message() }}</p> }
  `,
})
export class SearchComponent {
  readonly wx = inject(WeatherService);
  private host = inject(ElementRef<HTMLElement>);
  private input$ = new Subject<string>();

  readonly query = signal('');
  readonly results = signal<Place[]>([]);
  readonly open = signal(false);
  readonly active = signal(-1);
  readonly locating = signal(false);
  readonly message = signal<string | null>(null);

  constructor() {
    this.input$.pipe(
      debounceTime(250), distinctUntilChanged(),
      switchMap(q => this.wx.searchPlaces(q)),
      takeUntilDestroyed(),
    ).subscribe(list => { this.results.set(list); this.active.set(list.length ? 0 : -1); });
  }

  items(): Place[] { return this.query().trim() ? this.results() : this.wx.recent(); }

  onInput(v: string): void { this.query.set(v); this.open.set(true); this.message.set(null); this.input$.next(v); }

  onFocus(): void { if (this.items().length || this.query()) this.open.set(true); }

  onKey(e: KeyboardEvent): void {
    const n = this.items().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.open.set(true); this.active.set(n ? (this.active() + 1) % n : -1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.active.set(n ? (this.active() - 1 + n) % n : -1); }
    else if (e.key === 'Enter') { const p = this.items()[this.active()]; if (p) this.pick(p); }
    else if (e.key === 'Escape') { this.open.set(false); }
  }

  pick(p: Place, e?: Event): void {
    e?.preventDefault();
    this.wx.select(p);
    this.query.set('');
    this.results.set([]);
    this.open.set(false);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  async locate(): Promise<void> {
    this.locating.set(true);
    this.message.set(await this.wx.useMyLocation());
    this.locating.set(false);
  }

  @HostListener('document:click', ['$event'])
  close(e: Event): void { if (!this.host.nativeElement.contains(e.target as Node)) this.open.set(false); }
}
