<h1 align="center">Cielo Weather Card</h1>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/scrub-dark.webp">
    <img alt="Scrubbing along the hourly forecast in Rome transitions the live sky from sunset through rain and thunderstorms to sunrise and a clear morning, before gliding back to the present moment" src="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/scrub-light.webp" width="440">
  </picture>
</p>

<p align="center">
  <strong>A living sky for Home Assistant,<br>
  with interactive hourly and daily forecasts.</strong>
</p>

<p align="center">
  <a href="https://github.com/fabioscarparo/cielo-weather-card/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/fabioscarparo/cielo-weather-card?label=Release&color=3A72C3"></a>
  <a href="https://hacs.xyz/docs/faq/custom_repositories"><img alt="HACS Custom" src="https://img.shields.io/badge/HACS-Custom-41BDF5?logo=homeassistantcommunitystore&logoColor=fff"></a>
  <a href="https://www.home-assistant.io/"><img alt="Home Assistant 2024.1+" src="https://img.shields.io/badge/Home_Assistant-2024.1%2B-18BCF2?logo=homeassistant&logoColor=fff"></a>
  <a href="https://developer.mozilla.org/docs/Web/API/WebGL_API"><img alt="WebGL" src="https://img.shields.io/badge/WebGL-990000?logo=webgl&logoColor=fff"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-333"></a>
</p>

<p align="center">
  <a href="https://fabioscarparo.github.io/cielo-weather-card/demo/"><strong>Try the live demo</strong></a> with simulated skies across nine cities and every weather condition.
</p>

Cielo renders an atmospheric sky driven directly by your weather entity. Volumetric clouds catch the shifting light of the sun and moon over a layered landscape, while stars, lunar phases, rain, snow, hail, fog, and lightning mirror the conditions outside. Solar and lunar paths follow your local coordinates, and clouds drift with the reported wind speed and direction.

Below the horizon sit key weather metrics, a smooth temperature curve, and a multi-day outlook. Scrub along the timeline or select any upcoming day to watch the entire scene shift to that moment.

- **Works with any weather integration** including Met.no, OpenWeatherMap, AccuWeather, Pirate Weather, and Open-Meteo.
- **Current and legacy forecast APIs** supporting hourly, daily, and twice-daily streams, with automatic fallback for older providers.
- **Native theme and locale awareness** honoring your light or dark theme, measurement units, number format, 12-hour or 24-hour clock, and time zone.
- **Dashboard and wall layouts** fitting Sections and Masonry grids cleanly, or expanding into a full-screen kiosk display.
- **Built-in visual editor and accessibility** with full keyboard navigation and screen reader labels.
- **Seven languages out of the box** in English, Italiano, Deutsch, Français, Español, Čeština, and Norsk bokmål.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/wall-dark.svg">
  <img alt="Cielo Weather Card across nine global scenes: sunset in Rome, snowfall in Oslo, a partly cloudy night in Tokyo, a nighttime storm in Singapore, rain in London, midday winter light in Reykjavik, summer noon in Sydney, an evening thunderstorm in New York, and polar night in Longyearbyen" src="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/wall-light.svg">
</picture>

Every image here is rendered by the card itself with `quality: cinema`. The default `auto` tier draws lighter clouds so it stays smooth on any device; see [Performance](#performance).

## Wall panel mode

Set `layout: kiosk` to turn Cielo into a dedicated ambient display for mounted tablets. The sky stretches edge to edge behind a large clock and date, while the forecast settles onto a frosted glass sheet along the bottom. In landscape orientation, the hourly curve and daily outlook sit side by side; in portrait, the clock rises to the top like a lock screen so the horizon stays open.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/kiosk-scrub-dark.webp">
    <img alt="Cielo wall panel layout on a 1280 by 800 tablet showing Rome, with a large clock above the live sky and a frosted forecast deck below as the timeline scrubs from sunset through an evening storm into morning" src="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/kiosk-scrub-light.webp">
  </picture>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/kiosk-wall-dark.svg">
  <img alt="Four wall panel displays showcasing sunset in Rome and a thunderstorm in New York in landscape, alongside snowfall in Oslo and night skies in Tokyo in portrait" src="https://raw.githubusercontent.com/fabioscarparo/cielo-weather-card/main/images/kiosk-wall-light.svg">
</picture>

```yaml
type: custom:cielo-weather-card
entity: weather.home
layout: kiosk
```

Place the card alone in a **Panel** view to fill the viewport beneath the top bar, or drop it into a **Sections** view where it spans the full width automatically. If a kiosk integration hides the header bar, add `cw-kiosk-height: 100vh` to your theme so the sky reaches the top edge.

## Installation

### Via HACS (recommended)

1. In **HACS**, open the top-right menu and select **Custom repositories**.
2. Add `https://github.com/fabioscarparo/cielo-weather-card` with category **Dashboard**.
3. Install **Cielo Weather Card** and reload your browser.

### Manual installation

1. Copy `dist/cielo-weather-card.js` to `config/www/`.
2. Go to **Settings**, open **Dashboards**, choose **Resources** from the top-right menu, and add `/local/cielo-weather-card.js` as a **JavaScript module**.
3. Reload your browser.

## Configuration

Add the card through the visual dashboard editor by searching for **Cielo**, or configure it in YAML.

```yaml
type: custom:cielo-weather-card
entity: weather.home
```

| Option | Default | Description |
| --- | --- | --- |
| `entity` | Required | Target Home Assistant `weather` entity. |
| `name` | Entity name | Custom title shown over the sky. |
| `layout` | `card` | Standard dashboard `card` or full-screen `kiosk` wall panel. |
| `show_clock` | `true` | Large clock and date overlay (kiosk layout only). |
| `show_metrics` | `true` | Frosted metric badges anchored along the lower horizon. |
| `metrics` | `wind`, `humidity`, `precipitation`, `uv_index`, `pressure` | Ordered badge list. Also accepts `feels_like`, `wind_gust`, `visibility`, `dew_point`, `cloud_coverage`, `sunrise`, and `sunset`. |
| `show_hourly` | `true` | Interactive hourly temperature and precipitation graph. |
| `hours_to_show` | `24` | Hours plotted on the graph, from 6 to 72. |
| `show_daily` | `true` | Multi-day forecast strip. |
| `forecast_days` | `7` | Number of days shown, from 1 to 14. |
| `decimals` | `0` | Decimal places for temperatures, from 0 to 2. |
| `sky_height` | `220` | Sky height in pixels for card layout, from 140 to 420. |
| `scenery` | `mountains` | Horizon silhouette: `mountains`, `hills`, or `none`. |
| `quality` | `auto` | Rendering tier: `auto`, `low`, `medium`, `high`, or `cinema` (WebGL 2 volumetric clouds and light shafts). |
| `animations` | `true` | Set to `false` for static minute-by-minute frames. |
| `parallax` | `true` | Subtle landscape depth shift following the pointer. |

### Complete example

```yaml
type: custom:cielo-weather-card
entity: weather.home
name: Home
metrics:
  - feels_like
  - wind
  - precipitation
  - sunrise
  - sunset
hours_to_show: 36
forecast_days: 5
sky_height: 260
scenery: hills
```

## Controls

- **Open native details** by tapping the sky or any metric badge.
- **Move through the hours** by dragging across the graph or stepping with the arrow keys.
- **Jump to another day** by tapping it in the forecast strip to inspect midday conditions, then tap **Now** to return.
- **Auto-reset** brings the card back to live conditions after 45 seconds of inactivity.

## Performance

Rendering runs entirely on the viewing device (phone, tablet, or browser), adding zero load to your Home Assistant host, even on a Raspberry Pi.

On the client, Cielo adapts automatically to protect battery and GPU headroom:

- **Scaled canvas and frame caps** draw at a fraction of native pixel density, capped between 15 and 60 FPS by quality preset.
- **Idle pause** suspends rendering whenever the card leaves the viewport, the tab moves to the background, or the dashboard closes.
- **Adaptive tiers** (`quality: auto`) pick a starting preset from CPU cores and device memory, then step down through medium, low, lite, and minute-interval snapshots if frame times slip.
- **Cinema tier** (`quality: cinema`) uses WebGL 2 to precompute tileable 3D Perlin-Worley cloud volumes (~9 MB VRAM), raymarch clouds at three quarters of the CSS resolution (up to about 0.5 megapixels) with temporal reprojection, and add radial light shafts. Devices without WebGL 2 or floating-point render targets fall back cleanly to `high`, and sustained frame drops automatically step down to `high`.
- **Hardware fallbacks** switch straight to static rendering on software GPUs (such as VMs or basic kiosks) and fall back to a matched CSS sky gradient when WebGL is unavailable.
- **Reduced motion** honors both `animations: false` and the system reduced-motion setting.

On older tablets, `quality: low` or `animations: false` offers the lowest power footprint.

## Development

Cielo is written in dependency-free JavaScript. Modules in `src/` are concatenated in filename order by `build.mjs` into `dist/cielo-weather-card.js`.

```bash
npm run build
npm test
```

To run the interactive demo locally, serve the repository root and open `http://localhost:8787/demo/`:

```bash
python3 -m http.server 8787
```

URL parameters set the initial scene and stay synchronized as you adjust controls, so any view can be shared directly (for example, `?city=oslo&cond=snowy&time=16:30&theme=dark&lang=it`). Add `layout=landscape` or `layout=portrait` for wall panels, or `panel=0` to isolate the card.

## License

Released under the [MIT License](LICENSE).
