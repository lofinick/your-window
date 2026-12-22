# Resolve colors for a website · 让 Agent 给网站取色

[Install on a site](../AGENTS.md) · [Overview](../README.md) · [中文](../README.zh-CN.md) · [Input schema](../api/request.schema.json) · [Output schema](../api/response.schema.json)

An agent supplies context. The color system computes a palette, text contrast and ten CSS custom properties. Pass the values to the site without asking the model to invent hex codes. This is a local function and a JSON command, with no hosted endpoint or login.

Agent 交代地点、时间和风格等条件，配色系统返回能直接使用的颜色。需要复现时，保留输入、输出和当时提供的天气码。

## First call · 一次调用

Use Node.js 22+ in the project folder. This example is offline and deterministic.

```sh
node api/cli.mjs < examples/request.json
```

```json
{
  "place": {"mode":"manual","label":"Seattle, WA","latitude":47.61,"longitude":-122.33,"timeZone":"America/Los_Angeles"},
  "time": {"mode":"manual","at":"2026-12-18T17:00:00-08:00"},
  "weather": {"mode":"manual","code":61},
  "style": {"mode":"auto","fallback":"snow"}
}
```

Seattle sunset is estimated at 16:19. Weather code 61 (light rain) selects `evergreen`. At 17:00 the background is `#2f4045` and long-form text is `#f6f7f7`. [Full response](../examples/response.json).

西雅图当天约 16:19 日落。输入的天气码 61 表示小雨。到 17:00，常青主题已切到深色。下面可以直接把返回的变量交给网页。

```js
import { resolveWindow } from './api/resolve.mjs';

const result = await resolveWindow(request, providers);
for (const [role, value] of Object.entries(result.tokens)) {
  document.documentElement.style.setProperty(role, value);
}
```

Bind `request` to the validated JSON above. `providers` is optional. To integrate a tool, use `resolve_window` as its name, [request.schema.json](../api/request.schema.json) as the argument schema and [resolveWindow](../api/resolve.mjs) as its handler. Providers belong to the host. Requests cannot specify an endpoint or executable code.

## Controls · 控制规则

| Key | `off` | `manual` | `auto` |
| --- | --- | --- | --- |
| `place` | Skip location. Clock time can still work | `label`, `latitude`, `longitude`, `timeZone` | Call `locate({query})`, for instance to read a saved city |
| `time` | Fixed `scheme`, light by default or dark | ISO `at` with seconds and an explicit UTC offset. Optional `timeZone` for a clock-only conversion | Use the host clock or `now()`. Without a city, use `timeZone` or UTC |
| `weather` | No weather lookup | Numeric `code` from the [weather table](weather.md) | Call `weather({place, at, timeMode})` if a place is available |
| `style` | Return empty tokens and contact no providers | Choose `original`, `summer`, `snow`, `clear` or `evergreen` | Choose by weather, then `fallback` or `original`. Optional `accent` in either active mode |

**The site owner chooses the window.** The [website script](site.md) with a place follows its current daylight. In the API, specify `time: {mode: "auto"}` along with the place. An empty request `{}` gives a static Original day. A missing automatic place falls back to the explicit zone or a fixed day. Do not infer a location from the visitor.

`light` reports the simulated beam color, strength and softness. These are display values. `context.daylight` contains the time estimates. To show the actual projection, [mount the browser script](site.md) with the same place, time and palette. The JSON tool does not draw a canvas.

`light` 返回模拟光的颜色、强度和柔和度。需要在网页上画窗光时，给网站脚本相同的地点、时间和配色。空请求给出「原色」的固定日间色。自动地点获取失败时，优先用指定时区，没指定则用固定日间色。

**调用顺序。** `style.off` 不改已有样式。指定风格时跳过天气查询，日照仍可改变明暗。没有地点时，手动时间使用输入中的钟点，自动时间使用指定时区或 UTC，不推算日出日落。没有天气就用设定的备用主题。时间关闭时可以指定 `"scheme":"dark"`。风格关闭时，调用方如曾注入旧变量，需自行恢复，网站脚本会自动恢复。

## Host choices · 数据源

```js
import { resolveWindow } from './api/resolve.mjs';

const result = await resolveWindow({
  place: {mode:'auto'}, time: {mode:'auto'},
  weather: {mode:'auto'}, style: {mode:'auto', fallback:'clear'}
}, {
  locate: () => ({label:'Sydney', latitude:-33.87, longitude:151.21, timeZone:'Australia/Sydney'}),
  now: () => new Date('2026-12-18T17:00:00+11:00'),
  weather: ({place, at}) => 0
});
console.log(result.theme, result.context.daylight, result.decisions);
```

Substitute your own authorized location and weather providers. The CLI stays local unless you explicitly pass `--open-meteo` for [optional network access](weather.md). If a service cannot answer, use `decisions` and `warnings` to describe what happened. If the caller requires an exact location or observation, check those fields before applying the result. Invalid manual fields stop the call. The CLI writes errors to stderr and exits with status 2.

`decisions` 给出本次使用、覆盖、跳过或缺失的数据项。`warnings` 会说明取不到的地点或天气，以及为了保证对比度而调整的强调色。自动查询失败会保留可用的配色。需要精确数据时，先核对这些字段再决定是否应用。手动参数写错会明确报错。
