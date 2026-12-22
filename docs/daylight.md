# Follow a city · 让配色随城市变化

[Your Window](../README.md) · [中文说明](../README.zh-CN.md) · [Color reference](colors.md)

I chose Beijing for my homepage so someone in another time zone could see a little of the day I was having. Choose the place you want to share. At a given instant, a visitor in London sees the same window as a visitor in Tokyo.

我给个人主页选了北京，希望在另一个时区打开它的人，也能看见我这边的一点天色。你可以把地点换成想分享的任何地方。无论读者在哪儿，同一瞬间，看到的都是那扇窗。

## From an address to a color · 从地点到颜色

A place has a display label, latitude, longitude and an IANA time zone. The label is for people. Use coordinates near the city center. A street address is unnecessary. [Resolve a place name](weather.md) or supply the coordinates already stored in your site.

地址可以由你的网站或 Agent 解析。只关心一座城市的天色，给城市中心坐标就够了。改地名不会改变太阳位置，经纬度和时区要一起换。网站单文件版没给地点、时区或时间时固定为日间，单独给时区就使用该时区的钟点。下面的低层日照模块和 `themeAt` 默认使用北京样例。

| City · 地点 | Latitude | Longitude | Time zone | Dec 18, 2026 · Daylight |
| --- | --- | --- | --- | --- |
| Beijing · 北京 | 39.90 | 116.40 | `Asia/Shanghai` | 07:30 – 16:51 · 9 h 21 min |
| Seattle · 西雅图 | 47.61 | -122.33 | `America/Los_Angeles` | 07:53 – 16:19 · 8 h 26 min |
| Sydney · 悉尼 | -33.87 | 151.21 | `Australia/Sydney` | 05:40 – 20:04 · 14 h 24 min |

1. [Local time](../src/clock.mjs) comes from the specified zone at the requested instant. The local calendar date determines the sun’s declination and the equation of time. Use east-positive longitude and minutes east of UTC.
2. Solar noon in local minutes is `720 − 4 × longitude − equationOfTime + UTC offset`. Latitude and solar declination give the hour angle at an apparent altitude of −0.833°. Multiply that angle in degrees by four to obtain half the daylight period. Subtract it from solar noon for sunrise and add it for sunset. This follows [NOAA’s approximate equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).
3. [Map sunlight to the palette](../src/atmosphere.mjs). Dawn, noon, dusk and night are designed stops. Sunset does not flip a switch. As the sun drops below the horizon, the palette moves through twilight. [Check text contrast](../src/palette.mjs) against the resulting background.
4. [Weather](weather.md) selects a family of colors when enabled. It never moves the sun. Daylight here is the estimated time between sunrise and sunset, not measured hours of direct sunshine.

**举个例子。** 西雅图经度为 −122.33°，这一天比 UTC 晚 480 分钟。代入公式，当地太阳正午约为 12:06。白昼的一半约 253 分钟，日出约为 07:53，日落约为 16:19。17:00 太阳已经落下，暮光仍在。雪后底色为 `#4b586a`。同一时间给天气码 61，改用常青主题，底色变成 `#2f4045`。日落时间不变。

色彩基于预先设计的黎明、正午、傍晚和夜晚色值，按太阳在地平线上下的位置平滑混合。文字颜色根据混合后的底色选择。这里的「日照时间」指日出到日落的估算时长。云层遮挡了几小时，需要另有实测数据。

Run this offline. Use [examples/inspect.mjs](../examples/inspect.mjs) with no arguments to compare the three cities. The weather code at the end is optional.

```sh
node examples/inspect.mjs Seattle 47.61 -122.33 America/Los_Angeles 2026-12-18T17:00:00-08:00 61
```

These minute-level estimates ignore local terrain and atmospheric variation. On polar days and nights the result reports `polar` with null rise and set times. The color curve at these extremes is a design fallback.

以上为分钟级估算，山体遮挡和当地大气条件没有计入。极昼、极夜会标明状态，日出和日落为空。

## Use the small solar module · 单独接入日照模块

Serve [themes.css](../themes.css) and the [src folder](../src/) beside your page over HTTP or HTTPS. Browser modules need a web server. For a static theme you can use the CSS file alone, even offline.

把 [themes.css](../themes.css) 和 [src 目录](../src/) 放在页面旁边，通过 HTTP 或 HTTPS 打开。只有时间模块需要浏览器加载脚本。固定主题直接引用 CSS 即可。

```html
<link rel="stylesheet" href="./themes.css">
<main data-window="snow" data-window-mode="solar">
  <p>How does the light look from where you are?</p>
</main>
<script type="module">
  import { followDay } from './src/follow-day.mjs';

  const page = document.querySelector('main[data-window]');
  const stop = followDay(page, {
    place: {
      label: 'Beijing',
      latitude: 39.9,
      longitude: 116.4,
      timeZone: 'Asia/Shanghai'
    }
  });
  // In a single-page app, call stop() before removing this element.
</script>
```

For Seattle, use `{ label: 'Seattle', latitude: 47.61, longitude: -122.33, timeZone: 'America/Los_Angeles' }`. The coordinates and time zone should describe the same city. The default is Beijing. This module makes no network requests. Set a weather code via `data-window-weather="61"` to override its palette.

切到西雅图时，一起替换城市名、经纬度和时区。默认是北京。该模块只读取设备时钟。可通过 `data-window-weather="61"` 显式传入小雨天气码。

The colors update each minute while the page is visible. Set `data-window-mode` to `light`, `dark` or `system` to pause the solar colors. Call `stop()` to detach and restore the original inline values. With no script, solar mode falls back to the day palette.

页面可见时，每分钟更新一次。改成 `light`、`dark` 或 `system` 可暂停日照配色。卸载组件前调用 `stop()`，恢复原来的内联值。如果脚本没有加载，页面沿用日间色。

## A minute at dusk · 黄昏的一分钟

For a fixed preview or a server-rendered page, sample a precise instant. This uses the same color roles as the stylesheet.

预览某一刻或在服务端生成首屏，可以直接按时间取色。结果和 CSS 使用同一组变量。

```js
import { themeAt } from './src/theme.mjs';

const { scheme, colors } = themeAt({
  theme: 'snow',
  date: new Date('2026-12-18T17:18:00+08:00')
});
console.log(scheme, colors['--yw-bg'], colors['--yw-text']);
```

| Beijing · 北京 | Background · 底色 | Intro · 首页简介 | Contrast · 对比度 |
| --- | --- | --- | --- |
| 2026-12-18 17:17 | `#6e7b8d` | `#08080a` | 4.65∶1 |
| 2026-12-18 17:18 | `#697688` | `#ffffff` | 4.62∶1 |

The wall darkens gradually. At one point the text has to change abruptly. That minute depends on the palette, place and date. Keep the text out of a CSS color transition so it never fades through the background.

底色慢慢变暗，文字却要在某一刻直接换色。哪一分钟切换取决于配色、日期和地点。建议不要给文字加渐变过渡，否则中间几帧的字色可能接近底色。

## What the homepage adds · 官网多做了什么

The clock uses an approximation from [NOAA’s General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). The wall colors and projected shapes are design choices. The [script](site.md) and homepage use [wallPainter](../src/wall.mjs) behind the text. Latitude and time change the pose. The palette controls beam color, strength and softness. This estimates a feeling of light, without knowing the orientation of a real room. For a page without projected light, set `data-light="off"` or use the CSS alone.

时间计算参考 [NOAA 太阳位置公式](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)。墙面颜色和窗影形状是设计选择。官网和网站脚本共用 [Canvas 窗光](../src/wall.mjs)。位置随经纬度、日期和钟点变化，光色、强弱和柔和度由配色决定。它模拟一天中的光感，无法预测具体房间、建筑遮挡或窗户朝向。可标记 `data-window-copy` 指出文字区域。只要配色就加 `data-light="off"`，也可以只用 CSS。

## Checks · 检查范围

```sh
node build-css.mjs --check
node examples/palette-day.mjs --check
node --test tests/*.test.mjs
```

To rebuild [the standalone script](../dist/your-window.js), use the esbuild CLI (tested with 0.28.2) on your PATH, then run `node build-web.mjs`. Run `node build-web.mjs --check` to compare it with the bundled file. Both builders include the [MIT notice](../LICENSE).

只在重建脚本时需要 esbuild 命令行工具。直接使用仓库中的脚本无需安装依赖。脚本和 CSS 都从 [LICENSE](../LICENSE) 读取完整许可，分发时请保留。

The [contrast test](../tests/contrast.test.mjs) checks all five palettes at every minute of four dates in 12 locations. In these 345,600 samples the minimum reading-text contrast on the page, panel or field was about 4.57∶1. The suite also includes a simplified projection check. These checks cannot guarantee a particular site’s readability. Check your font, line length, overlays, focus indicators and contrast in the finished page.

[对比度测试](../tests/contrast.test.mjs)覆盖 12 个地点、4 个日期、5 套配色，每分钟取样一次。在这 345,600 组样本里，长文字色与页面、面板或输入区纯色底的最低对比度约为 4.57∶1。测试还包含一项简化的投影计算。整页可读性仍要结合实际字体、行长、覆盖层、焦点与对比度判断。
