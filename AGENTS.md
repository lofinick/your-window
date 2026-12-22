# Install Your Window on an existing site

[Human overview](README.md) · [中文](README.zh-CN.md) · [Script options](docs/site.md) · [Local color API](docs/agents.md)

If someone shares this repository with you, install the color system in their own project. The homepage in the screenshots is an example.

1. Read the host project’s instructions. Identify the page or component the user wants to change. Preserve its content, typography, layout and accessibility settings.
2. Use the **place the author chose**. For a missing place, ask where the window should be, or offer a static preview. Never infer the owner’s location from the browser, an IP address or a visitor. A non-preset city needs a confirmed place record. [Location and weather](docs/weather.md).
3. Copy [dist/your-window.js](dist/your-window.js) into the host’s static files. It is self-contained. Serve it locally using the host’s public path. No package installation or third-party script host is required.
4. Choose one integration below. Use the requested palette. Leave weather off unless requested. A manual palette wins over weather. An opted-in weather service needs its own terms and attribution.
5. Preview in the host project. Change the browser zone while holding the instant still. Check that the selected window stays put. Check text, links and inputs in daylight and darkness. Show what changed, how to undo it and any unresolved choices.

## A page or section

For a request for Seattle and Evergreen, place this once in the document. Remove `data-target` to apply to the body.

```html
<script defer src="/your-window.js" data-place="Seattle" data-theme="evergreen" data-target="article"></script>
```

For a different place, use a preset or supply all four fields. No street address needs to ship to visitors.

```html
<script defer src="/your-window.js" data-place="Kyoto" data-latitude="35.01" data-longitude="135.77" data-zone="Asia/Tokyo" data-theme="summer"></script>
```

## Existing design system

Prefer `data-tokens-only` when a component library already owns the foreground and background colors. Map the [ten variables](docs/colors.md) to the existing roles. To keep color and remove the projection, use `data-light="off"`. With a component framework, load the script once using `data-manual` and call `YourWindow.mount(element, options)` on mount and `controller.stop()` on cleanup.

## Preview and undo

For the automatic page controller, wait for `window.YourWindow.page.ready`. Try a fixed ISO instant such as `2026-12-18T09:00:00Z`, then return to `time:'auto'`. Check `page.current.decisions` and `warnings`. The same time, place, weather code and palette should give the same colors. Remove the tag and file to undo a plain HTML installation. Do not deploy for a local preview.

## 给编程 Agent

先确认这扇窗开在哪里。选定地点后，所有访客看同一处的天色。把仓库里的 `dist/your-window.js` 复制到目标网站，保留排版和文案，沿用项目原有的静态资源路径。默认不取访客位置，不查天气。已有组件颜色时，先映射变量。用同一瞬间、两个浏览器时区核对结果，再检查日间和夜间的文字与链接。预览完成后说明如何恢复。

## Reuse

[MIT](LICENSE) © 2026 Nick Mu. The standalone script and CSS carry the full notice. Keep it when copying the files.
