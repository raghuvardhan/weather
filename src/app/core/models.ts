export type Units = 'metric' | 'imperial';

export interface Place {
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
}

export interface Condition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

export interface CurrentWeather {
  dt: number;
  timezone: number;            // seconds from UTC
  temp: number;                // °C
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;            // %
  pressure: number;            // hPa
  visibility: number;          // m
  windSpeed: number;           // m/s
  windDeg: number;
  clouds: number;              // %
  sunrise: number;
  sunset: number;
  condition: Condition;
}

export interface HourPoint {
  dt: number;
  temp: number;
  pop: number;                 // 0..1
  condition: Condition;
}

export interface DayForecast {
  dt: number;                  // representative timestamp for the day
  min: number;
  max: number;
  pop: number;
  condition: Condition;
}

export interface AirQuality {
  aqi: 1 | 2 | 3 | 4 | 5;
  pm2_5: number;
  pm10: number;
  o3: number;
  no2: number;
}

export interface WeatherBundle {
  place: Place;
  current: CurrentWeather;
  hourly: HourPoint[];
  daily: DayForecast[];
  air: AirQuality | null;
  fetchedAt: number;
}
