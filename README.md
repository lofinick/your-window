# Your Window

A dynamic color system for websites. Pick a place and let visitors see the light change there.

[My window in Beijing](https://www.nickmu.com/en) · [Add it to your site](docs/site.md) · [For coding agents](AGENTS.md) · [中文](README.zh-CN.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/en-snow-light.png">
  <img alt="My actual homepage in Beijing. Dragging a small clock in the last paragraph takes the page through dusk, night and sunrise." width="1050" src="images/en-day.webp">
</picture>

When it gets dark here in Beijing, my homepage turns a deeper blue. You see it too, even if you’re having breakfast on the other side of the world. On [my site](https://www.nickmu.com/en), hover over or tap **Your Window** in the last paragraph and drag through the day.

Your window could be at home, in a city you miss, or somewhere you’ve never been.

## Pick a place

**Working with a coding agent?** Give it this message. Change the place and palette to your own.

```text
Add https://github.com/lofinick/your-window to my homepage. Set the window in Seattle, use Evergreen and follow daylight there. Keep my layout. Show me a local preview.
```

**Editing your own site?** Save [your-window.js](dist/your-window.js) next to your page and add one line.

```html
<script defer src="./your-window.js" data-place="Seattle" data-theme="evergreen"></script>
```

Everyone sees Seattle’s light. The script updates the background, text and a soft projection of a window. Your typography and layout stay in place. No build, account, location prompt or weather request. [Use another place, a specific time zone or your existing CSS](docs/site.md).

## Five palettes, all day

![One winter day in Beijing. Each row tracks a palette from midnight to midnight. Each Aa shows the reading color for that moment.](images/day.svg)

The background changes gradually. For text there’s a moment when it’s time to switch. On this particular winter day, After Snow still uses dark letters at 17:17. A minute later the letters are white. [See the contrast calculation](docs/daylight.md).

| Palette · `data-theme` | Beijing at 12:11 | Beijing at 21:00 |
| --- | --- | --- |
| **Original** · `original`<br>Warm gray by day, charcoal by night. The first palette I used. | [![Original at noon](images/en-original-light.png)](images/en-original-light.png) | [![Original after dark](images/en-original-dark.png)](images/en-original-dark.png) |
| **Summer** · `summer`<br>Pale leaf green, apricot at dusk, deep teal after dark. | [![Summer at noon](images/en-summer-light.png)](images/en-summer-light.png) | [![Summer after dark](images/en-summer-dark.png)](images/en-summer-dark.png) |
| **Evergreen** · `evergreen`<br>Soft green-gray light with a wide, hazy edge. | [![Evergreen at noon](images/en-evergreen-light.png)](images/en-evergreen-light.png) | [![Evergreen after dark](images/en-evergreen-dark.png)](images/en-evergreen-dark.png) |
| **After Snow** · `snow`<br>Cold blue and a wash of white. The one on my homepage. | [![After Snow at noon](images/en-snow-light.png)](images/en-snow-light.png) | [![After Snow after dark](images/en-snow-dark.png)](images/en-snow-dark.png) |
| **Winter Sun** · `clear`<br>Warm sand, amber light and a sharper window frame. | [![Winter Sun at noon](images/en-clear-light.png)](images/en-clear-light.png) | [![Winter Sun after dark](images/en-clear-dark.png)](images/en-clear-dark.png) |

Same homepage, same December day. Open any screenshot at full size. The live site uses After Snow. I recorded the other palettes on a local copy of the page. [See all ten color roles](docs/colors.md).

## What changes the light?

The same instant, **December 18, 2026 at 09:00 UTC**, with three possible windows. All three use Original. A visitor’s own time zone leaves the selected window unchanged.

| Seattle · 01:00 | Beijing · 17:00 | Sydney · 20:00 |
| --- | --- | --- |
| [![Seattle · Original](images/en-seattle.png)](images/en-seattle.png) | [![Beijing · Original](images/en-beijing.png)](images/en-beijing.png) | [![Sydney · Original](images/en-sydney.png)](images/en-sydney.png) |

| Place | Latitude, longitude | Local time | Sunrise → sunset | Background |
| --- | --- | --- | --- | --- |
| Seattle | 47.61, −122.33 | 01:00 | 07:53 → 16:19 | `#181a1e` |
| Beijing | 39.90, 116.40 | 17:00 | 07:30 → 16:51 | `#998985` |
| Sydney | −33.87, 151.21 | 20:00 | 05:40 → 20:04 | `#a79994` |

The date, coordinates and time zone give an estimate of sunrise, sunset and twilight. They drive the position of the projected light. Its colors, strength and softness are design choices. [How it works](docs/daylight.md) · [Reproduce this table](examples/inspect.mjs)

| To change | Set on the script |
| --- | --- |
| Place | `data-place="Beijing"`, `"Seattle"` or `"Sydney"`. For any other place use [a name, coordinates and time zone](docs/site.md) |
| Time zone alone | `data-zone="Asia/Tokyo"` gives a shared clock without a solar estimate |
| Palette | Pick a name above. The default is `original` |
| Weather | `data-place="Seattle" data-weather="open-meteo"`. [Optional provider, data and credit](docs/weather.md). A fixed palette takes priority |
| A fixed moment | `data-time="2026-12-18T09:00:00Z"`, `"light"` or `"dark"` |
| Only colors | `data-light="off"` hides the projection. `data-tokens-only` returns CSS variables without restyling the page |

With no place, zone or time, you get a static daytime palette. The script never guesses where you or your visitors live.

## Design systems and agents

[Installation guide for coding agents](AGENTS.md) · [Local function and JSON schemas](docs/agents.md) · [Your own location or weather API](docs/weather.md)

```sh
node api/cli.mjs < examples/request.json
```

The [example](examples/response.json) returns ten CSS variables, the simulated light, local sunrise and sunset, and a record of the choices. Location, time, weather and palette each support automatic, manual and off modes.

The window light comes from the same renderer as [nickmu.com](https://www.nickmu.com/en). My navigation, fonts and draggable clock belong to the site. Homepage design inspired by [@raufan](https://x.com/raufan), with glass effects from [Liquid Glass](https://github.com/bilalgursen/liquid-glass).

## License

[MIT](LICENSE) © 2026 Nick Mu.
