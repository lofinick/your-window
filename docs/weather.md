# Weather and location · 让天气挑选配色

[Overview](../README.md) · [中文](../README.zh-CN.md) · [Sunlight](daylight.md) · [For agents](agents.md)

**The site works without either service.** You choose the place. The sky at that place determines how light the palette looks. Weather can choose a palette. A clear day with at least 14 hours of daylight selects Summer, even when the other hemisphere is in winter. Manual themes always win on the website script and in the agent API.

固定风格时天气服务不会被调用。让天气选风格时，有效天气码优先。服务不可用或返回未知天气，就用你的备用主题。网站和 Agent 都不主动读取访客定位。

## Choose a source · 选一种来源

**A code you already have.** At noon on December 18, 2026 in Seattle, these inputs all share the same sunrise and sunset. The weather samples are illustrative.

| Open-Meteo WMO code | Interpretation · 天气 | Theme | Example background |
| --- | --- | --- | --- |
| 0, 1, 2 | Clear to partly cloudy · 晴至少云 | `clear` for shorter or unknown days, `summer` from 14 hours | `#d5cabb` |
| 3, 45, 48 | Overcast or fog · 阴或雾 | `evergreen` | `#a6b9bd` |
| 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99 | Drizzle, rain or storms · 毛毛雨、雨或雷暴 | `evergreen` | `#a6b9bd` |
| 71, 73, 75, 77, 85, 86 | Snow · 雪 | `snow` | `#d8e3ec` |

The [weather codes](https://open-meteo.com/en/docs) describe conditions. [The mapping](../src/weather.mjs) is a design choice. The 14-hour threshold is a design choice applied to estimated daylight rounded to the minute. It does not infer temperature or a meteorological season. Evergreen softens the projected edges and reduces the beam strength. [Inspect the light settings](../src/atmosphere.mjs).

晴至少云时，若估算白昼达到 14 小时，选「夏至」，否则选「冬日暖阳」。阴、雾、雨和雷暴用「常青」，雪天用「雪后初霁」。14 小时是选色规则。即便当地终年白昼约 12 小时，你也可以随时手选「夏至」。只设置地点、不启用天气时默认是「原色」。

**Automatic weather.** To opt into [Open-Meteo](https://open-meteo.com/), specify an exact preset or coordinates, `auto` and the provider. It returns a weather model estimate. Include attribution beside the experience and check [their terms](https://open-meteo.com/en/terms) before use. Commercial sites should use a suitable plan or their own provider.

```html
<script defer src="./your-window.js" data-place="Seattle" data-theme="auto"
        data-weather="open-meteo" data-fallback="evergreen"></script>
<a href="https://open-meteo.com/">Weather data by Open-Meteo</a>
```

The browser sends the chosen coordinates to the provider. A direct request also exposes the client IP to that service. For a public site, prefer fetching on your server and passing the numeric code to visitors. The script caches results for 30 minutes per running instance. Setting `data-weather="61"` uses your supplied value and performs no fetch.

开启天气适配器以后，服务商会收到设定的坐标，浏览器直连时还会看到访问者 IP。公共网站更适合由服务端缓存天气，再把数字天气码传给网页。上例中获取失败时保留常青主题。固定历史时刻时，内置适配器不会用现在的天气冒充过去的天气。

## Your own service · 接入自己的 API

Set `data-manual` on the standalone script and use the host’s existing functions. Here `savedCity` and `readSiteWeather` are provided by your application. A location provider must return a city record. A weather provider returns a numeric code, or null when unavailable.

```js
const page = window.YourWindow.mount(document.body, {
  place: () => savedCity,
  weather: ({ place, at, timeMode }) => readSiteWeather(place, at, timeMode),
  theme: 'auto', fallback: 'clear'
});
await page.ready;
```

The provider can use a city set in your CMS, an approved profile preference, or an address you already resolved. A missing or ambiguous result must not silently select a different location. A manual weather code works even without a city. Automatic weather requires one.

网站可以把用户自己选择的地点、已保存的城市或地理编码服务接进来。只有城市名时，要让人或宿主应用确认同名地点。没有城市时，手动天气码仍然有效，自动天气查询会跳过。

## Start with a city name · 只有地名时

This optional source module calls [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api). It accepts a place name or postal code. For a street address use your own address service, then pass only the resulting place record. The geocoder sends the search term to its provider.

With the [standalone file](site.md), call `const choices = await YourWindow.findCities('Seattle')` after it loads. With the source project, use the equivalent import below.

建站时查一次，把选中的地名、经纬度和时区存入站点设置。访客打开网页时就不需要再查地址了。使用单文件版可调用 `YourWindow.findCities('Seattle')`，它会联网返回候选地点，选择由你或站点完成。

```js
import { findCities } from './src/open-meteo.mjs';
const choices = await findCities('Seattle');
console.table(choices); // Choose the intended region before saving.
```

For an agent, the optional CLI adapter needs a separate opt-in. It accepts a single unambiguous geocoding result and refuses to guess between multiple matches. The example uses known coordinates.

```sh
node api/cli.mjs --open-meteo < examples/auto.json
```

[Source adapter](../src/open-meteo.mjs) · [Open-Meteo data and credit](https://open-meteo.com/en/terms) · [GeoNames](https://www.geonames.org/)
