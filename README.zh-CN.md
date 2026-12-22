# Your Window

一套给网站用的动态色彩系统。选一个地方，让来访的人看见那里的天色。

[看我在北京的窗](https://www.nickmu.com/zh) · [接入网站](docs/site.md) · [给编程 Agent 的说明](AGENTS.md) · [English](README.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/zh-snow-light.png">
  <img alt="在我官网首页最后一段拖动时间，页面的窗光和字色从北京正午变到夜里，再到清晨。" width="1050" src="images/zh-day.webp">
</picture>

我在北京。傍晚天慢慢暗下来的时候，我的网站也会一点点变成深蓝。哪怕你那边刚吃早饭，打开网页，也能看见我这边的傍晚。在[官网首页](https://www.nickmu.com/zh)最后一段，悬停或轻点 **Your Window**，左右拖动，就能看完一天。

你可以把这扇窗开在自己住的地方，也可以开在一座很想念的城市。

## 用到自己的网站上

**平时用 Agent 写网站？** 把下面这句话发给它，换成你喜欢的地点和配色就行。

```text
用 https://github.com/lofinick/your-window 给我的首页开一扇西雅图的窗。用常青配色，跟随西雅图的日照，保留原排版。先给我看本地效果。
```

**自己改网页？** 把 [your-window.js](dist/your-window.js) 放到网页旁，加入这一行。

```html
<script defer src="./your-window.js" data-place="Seattle" data-theme="evergreen"></script>
```

这样，所有人看到的都是西雅图的天色。脚本负责背景、字色和投在页面上的窗光，字体和排版留给你。无需构建、注册或授权定位，默认不查天气。[其他地点、时区和已有网站的接法](docs/site.md)。

## 五套配色，从早到晚

![北京冬天的一天。每行是一套配色，底色每十分钟取样一次。每个 Aa 都用了当时的长文字色。](images/day.svg)

背景可以慢慢变，字色要在合适的那一刻换。图中这个北京冬日，「雪后初霁」在 17:17 还用深色字，一分钟后就换成了白字。[为什么偏偏是这一分钟？](docs/daylight.md)

| 配色 · `data-theme` | 北京 12:11 | 北京 21:00 |
| --- | --- | --- |
| **原色** · `original`<br>最初的那套。白天是微微泛绿的暖灰，入夜收成炭黑。 | [![原色，日间](images/zh-original-light.png)](images/zh-original-light.png) | [![原色，夜间](images/zh-original-dark.png)](images/zh-original-dark.png) |
| **夏至** · `summer`<br>午后像被太阳晒透的嫩叶，傍晚是杏色，夜里转深青。 | [![夏至，日间](images/zh-summer-light.png)](images/zh-summer-light.png) | [![夏至，夜间](images/zh-summer-dark.png)](images/zh-summer-dark.png) |
| **常青** · `evergreen`<br>灰绿的底色，窗格的边缘很柔。 | [![常青，日间](images/zh-evergreen-light.png)](images/zh-evergreen-light.png) | [![常青，夜间](images/zh-evergreen-dark.png)](images/zh-evergreen-dark.png) |
| **雪后初霁** · `snow`<br>蓝灰里透一点白。我的首页现在用这一套。 | [![雪后初霁，日间](images/zh-snow-light.png)](images/zh-snow-light.png) | [![雪后初霁，夜间](images/zh-snow-dark.png)](images/zh-snow-dark.png) |
| **冬日暖阳** · `clear`<br>暖沙色，光偏金，窗框的轮廓更清楚。 | [![冬日暖阳，日间](images/zh-clear-light.png)](images/zh-clear-light.png) | [![冬日暖阳，夜间](images/zh-clear-dark.png)](images/zh-clear-dark.png) |

同一张官网首页，同一个冬日。点图可以看原图。线上用「雪后初霁」，其余配色用同版首页在本地取景。[看十个颜色变量](docs/colors.md)。

## 窗光是怎么算的？

**同一瞬间，把窗开在三个地方。** 固定为 2026 年 12 月 18 日 09:00 UTC，三扇窗都选「原色」。读者在哪个时区，不影响你选定的这扇窗。

| 西雅图 · 01:00 | 北京 · 17:00 | 悉尼 · 20:00 |
| --- | --- | --- |
| [![西雅图 · Original](images/zh-seattle.png)](images/zh-seattle.png) | [![北京 · Original](images/zh-beijing.png)](images/zh-beijing.png) | [![悉尼 · Original](images/zh-sydney.png)](images/zh-sydney.png) |

| 地点 | 纬度，经度 | 当地时间 | 日出 → 日落 | 底色 |
| --- | --- | --- | --- | --- |
| 西雅图 | 47.61，−122.33 | 01:00 | 07:53 → 16:19 | `#181a1e` |
| 北京 | 39.90，116.40 | 17:00 | 07:30 → 16:51 | `#998985` |
| 悉尼 | −33.87，151.21 | 20:00 | 05:40 → 20:04 | `#a79994` |

用当地日期、时区和经纬度估算日出、日落和暮光，再模拟光投在墙上的位置。配色决定光的颜色、强弱和边缘的柔和程度。[看计算过程](docs/daylight.md) · [复算这张表](examples/inspect.mjs)。

| 想改变什么 | 在脚本上加什么 |
| --- | --- |
| 地点 | `data-place="Beijing"`、`"Seattle"` 或 `"Sydney"`。其他地方[填地名、经纬度和时区](docs/site.md) |
| 只跟随一个时区 | `data-zone="Asia/Tokyo"`。所有人看到同一个钟点，不估算日出日落 |
| 配色 | 用上表中的英文代号。默认是 `original` |
| 让天气选配色 | `data-place="Seattle" data-weather="open-meteo"`。手选配色优先。[查看数据来源和隐私说明](docs/weather.md) |
| 固定时刻 | `data-time="2026-12-18T09:00:00Z"`。也可用 `"light"` 或 `"dark"` |
| 只要颜色 | `data-light="off"` 关掉窗光。`data-tokens-only` 只写入颜色变量，页面样式由你决定 |

没给地点、时区和时间时，显示固定的日间色。脚本不会猜测你或访客住在哪里。

## 已有设计系统，或者要让 Agent 调用？

[给编程 Agent 的安装说明](AGENTS.md) · [本地接口与输入输出格式](docs/agents.md) · [接入自有地点和天气服务](docs/weather.md)

```sh
node api/cli.mjs < examples/request.json
```

[这份结果](examples/response.json)给出了十个 CSS 颜色变量、窗光参数、当地日出日落和选择依据。地点、时间、天气、风格可以分别关闭、手动指定或自动获取。

窗光和 [nickmu.com](https://www.nickmu.com/zh) 共用绘制代码。导航、字体和可以拖动的时钟属于官网。官网设计灵感来自 [@raufan](https://x.com/raufan)，玻璃效果使用了 [Liquid Glass](https://github.com/bilalgursen/liquid-glass)。

## 许可

[MIT](LICENSE) © 2026 Nick Mu。
