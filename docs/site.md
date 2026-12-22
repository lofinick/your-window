# Add it to a website · 接到自己的网站

[README](../README.md) · [中文](../README.zh-CN.md) · [Colors](colors.md) · [Weather](weather.md)

Save [your-window.js](../dist/your-window.js) next to the page. Pick **one** script below. It contains the palette, solar calculations and optional adapters. It works without a build step. No data is sent by default.

把脚本保存在自己的网站上，下面任选一种接法。站主决定这扇窗开在哪里。只写 `data-place="Seattle"`，所有人就能看到西雅图此刻的天色。默认不发起地点或天气查询。

```html
<!-- Seattle's light for everyone. Original is the default palette. -->
<script defer src="./your-window.js" data-place="Seattle"></script>
```

```html
<!-- Tokyo time only. No city, geocoding or solar calculation. -->
<script defer src="./your-window.js" data-zone="Asia/Tokyo"></script>
```

```html
<!-- Beijing daylight on a single article. The rest of your page stays untouched. -->
<script defer src="./your-window.js" data-target="article"
        data-place="Beijing" data-theme="snow"></script>
```

```html
<!-- A fixed moment in Sydney. -->
<script defer src="./your-window.js" data-place="Sydney" data-theme="clear"
        data-time="2026-12-18T17:00:00+11:00"></script>
```

```html
<!-- Use your own location and keep control of your CSS. -->
<script defer src="./your-window.js" data-place="My city"
        data-latitude="47.61" data-longitude="-122.33"
        data-zone="America/Los_Angeles" data-tokens-only></script>
```

A time zone by itself follows a clock. Without coordinates, the palette puts morning, noon and evening at 06:00, 12:00 and 18:00. Use a place when you want the hours to change with the seasons.

单填时区，只跟当地的钟表走。没有坐标时，按早上 6 点、中午 12 点、傍晚 6 点这三个固定时刻安排配色。想随季节调整日出和日落，就选地点。

Named presets cover Beijing, Seattle and Sydney, in English and Chinese. Elsewhere, supply the city label, latitude, longitude and IANA time zone together. To use an address or city lookup, [choose the source yourself](weather.md). Geographic coordinates are signed decimal degrees. South and west are negative.

内置北京、西雅图、悉尼的中英文名称。其他地点一起填地名、纬度、经度和时区。地名用于标识，实际计算使用坐标和时区。可以自行接入已有的地址查询服务。

## Keep the existing layout · 保留原有样式

The script never infers the author’s address. A bare script starts with a static Original day. Only `data-place="local"` explicitly opts into a device’s clock. If a saved place is unavailable, the fallback is a fixed day or the clock zone you supplied.

The default target is `body`. Use `data-target` to select the first matching element. By default the script sets its background, reading color and `color-scheme`, and adds a decorative canvas behind the text. Set `data-light="off"` to omit the canvas. It does not reset styles on descendants. With `data-tokens-only`, map your own components to the [ten variables](colors.md).

```css
body { background: var(--yw-bg); color: var(--yw-reading); }
h1 { color: var(--yw-strong); }
a { color: var(--yw-accent); text-decoration: underline; }
button { background: var(--yw-accent); color: var(--yw-on-accent); }
```

没有指定地点、时间或时区的脚本只显示「原色」的日间色。只有主动写 `data-place="local"` 才会跟随访客的设备时钟。默认作用于 `body`。已有组件如果指定了自己的颜色，需要把变量接到对应的 CSS 属性。只想换一个区块就填 `data-target`。原有字形、间距和布局由你的网站决定。`data-light="off"` 单独关闭窗光。`data-tokens-only` 同时关闭窗光和自动上色。

## Update without reloading · 随时改动

After the deferred script has loaded, use the controller. `set` changes only the options you pass. Pass `"off"` for a source to disable it. The clock updates once per minute on a visible page. `stop()` restores the original inline styles and removes listeners.

```js
const page = window.YourWindow.page;
await page.ready;
await page.set({place:'Seattle', theme:'evergreen'});
await page.set({theme:'auto', weather:0});    // pick clear from an explicit code
await page.set({weather:'off', time:'dark'}); // fixed night
await page.set({place:'Beijing', time:'auto', theme:'snow', light:true});
console.log(page.current.tokens);
page.stop();
```

Use `data-manual` on the script to register `window.YourWindow.mount(element, options)` without changing any element. To build from source, import [mount](../src/browser.mjs). See [site.mjs](../examples/site.mjs) for a pair of host-supplied functions.

`theme:'off'` 暂停配色并恢复原样。`time:'off'` 固定日间色，`time:'dark'` 固定夜间色。`place:'off'` 关闭地点。再传 `timeZone:'Asia/Tokyo'` 就按东京的时钟自动变色，传 `timeZone:null` 清除这个选择。`weather:'off'` 停止天气请求。`page.refresh()` 会重新读取启用的数据源。若已有框架负责挂载，在卸载组件时调用 `stop()`。

## Controls at a glance · 网站端的选项

| Option | Follow | Set by hand | Switch off |
| --- | --- | --- | --- |
| `place` · 地点 | A function returning your saved place | Preset name or a record with coordinates and time zone | `'off'` disables location. Use `timeZone` for a shared clock |
| `time` · 时间 | `'auto'` uses the current instant | ISO time with offset, `'light'` or `'dark'` | `'off'` uses a fixed light palette |
| `weather` · 天气 | A function or `'open-meteo'` | Numeric weather code, including `0` | `'off'`, the default |
| `theme` · 风格 | `'auto'` chooses by weather, falling back to `'original'` or `fallback` | `'original'`, `'summer'`, `'snow'`, `'clear'` or `'evergreen'` | `'off'` restores the element |
| `light` · 窗光 | Render the selected place, time and palette | `true` or `data-light="on"` | `false` or `data-light="off"` |
| `accent` · 强调色 | Selected by the palette | Six-digit hex, also available as `data-accent` | `undefined` restores the palette accent |

Use `data-` attributes in HTML or the option names above when calling `set` or `mount`. A place’s time zone takes precedence over the clock-only `timeZone`. For automatic location and weather, see [host integrations](weather.md).

HTML 中用 `data-` 属性，脚本中用表里的选项名。想交给网站已有的 API 自动取地点或天气，传入函数即可。选了地点后，用地点的时区。手动选了风格后，不再查天气。

## CSS only · 只用 CSS

```html
<link rel="stylesheet" href="./themes.css">
<article data-window="evergreen" data-window-mode="system">
  <h1>An afternoon by the lake</h1>
</article>
```

Use `light`, `dark` or `system`. Without a mode, the CSS uses light. For the separate solar module see [daylight.md](daylight.md).

## Rebuild the standalone file · 重新生成单文件

From the project root with esbuild 0.28.2 installed, run the following. Only maintainers need this step. The standalone file is included in this repository.

```sh
node build-web.mjs
node build-web.mjs --check
node build-css.mjs --check
```
