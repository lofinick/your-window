# Color reference · 颜色表

[Your Window](../README.md) · [中文说明](../README.zh-CN.md) · [themes.css](../themes.css)

Start with the background and text. Add a stronger color for names, links or titles. Keep the same variable names when you change themes.

先选底色和正文色，再决定希望读者先看到哪几个词。换主题时，组件仍然引用同一组变量。

## Day · 日间

| Role · 用途 | Variable | Original | Summer | After Snow | Winter Sun | Evergreen |
| --- | --- | --- | --- | --- | --- | --- |
| Page · 页面 | `--yw-bg` | `#cfd1cc` | `#d8e2b8` | `#d8e3ec` | `#d5cabb` | `#a6b9bd` |
| Panel · 面板 | `--yw-surface` | `#d9dbd7` | `#e0e8c7` | `#e0e9f0` | `#ded5c9` | `#b9c8cb` |
| Field · 输入区 | `--yw-field` | `#dddfdb` | `#e4ebcd` | `#e4ebf2` | `#e2dacf` | `#c1ced1` |
| Intro · 简介 | `--yw-text` | `#565756` | `#5b5f50` | `#5b5f62` | `#57544f` | `#414647` |
| Long read · 长文 | `--yw-reading` | `#313130` | `#32342d` | `#323435` | `#32302e` | `#282b2b` |
| Emphasis · 重点 | `--yw-strong` | `#151515` | `#151515` | `#151515` | `#151515` | `#151515` |
| Action · 操作 | `--yw-accent` | `#4d4f6b` | `#42590e` | `#355e82` | `#82401f` | `#164c4c` |
| On action · 按钮上的文字 | `--yw-on-accent` | `#cfd1cc` | `#d8e2b8` | `#d8e3ec` | `#d5cabb` | `#a6b9bd` |
| Error · 错误 | `--yw-danger` | `#752c32` | `#752c32` | `#752c32` | `#752c32` | `#752c32` |
| Divider · 装饰线 | `--yw-line` | `#acada9` | `#b3bb99` | `#b3bcc3` | `#b1a89b` | `#8a9a9d` |

## Night · 夜间

| Role · 用途 | Variable | Original | Summer | After Snow | Winter Sun | Evergreen |
| --- | --- | --- | --- | --- | --- | --- |
| Page · 页面 | `--yw-bg` | `#181a1e` | `#19383a` | `#293649` | `#231f22` | `#15272a` |
| Panel · 面板 | `--yw-surface` | `#2c2d31` | `#2d494b` | `#3b4758` | `#363235` | `#29393c` |
| Field · 输入区 | `--yw-field` | `#343539` | `#355052` | `#434e5f` | `#3d3a3d` | `#314144` |
| Intro · 简介 | `--yw-text` | `#a7a8aa` | `#b7c0c0` | `#bdc1c6` | `#abaaab` | `#a6adae` |
| Long read · 长文 | `--yw-reading` | `#d6d7d7` | `#e5e8e8` | `#eaeaec` | `#d8d7d8` | `#d6d9d9` |
| Emphasis · 重点 | `--yw-strong` | `#f8f8f8` | `#f8f8f8` | `#f8f8f8` | `#f8f8f8` | `#f8f8f8` |
| Action · 操作 | `--yw-accent` | `#d5ccf5` | `#e6ed98` | `#a8d4f5` | `#ffc594` | `#9fe3d4` |
| On action · 按钮上的文字 | `--yw-on-accent` | `#181a1e` | `#19383a` | `#293649` | `#231f22` | `#15272a` |
| Error · 错误 | `--yw-danger` | `#fcb8ae` | `#fcb8ae` | `#fcb8ae` | `#fcb8ae` | `#fcb8ae` |
| Divider · 装饰线 | `--yw-line` | `#494b4e` | `#4a6264` | `#576170` | `#524f51` | `#475557` |

## Make it yours · 保留自己的风格

On the homepage, links use the strong ink and small icons. The accents are additions for sites with buttons. Pair each accent with its foreground. Leave links underlined if color alone would be the only cue.

首页用重点字色和小图标标出链接。为其他网站增加的强调色用于按钮，和按钮文字一起换。若链接只靠颜色辨认，建议保留下划线。

```css
.newsletter {
  background: var(--yw-surface);
  color: var(--yw-reading);
}
.newsletter input {
  background: var(--yw-field);
  color: var(--yw-strong);
  border: 1px solid var(--yw-text);
}
.newsletter button {
  background: var(--yw-accent);
  color: var(--yw-on-accent);
}
```

If you already have a design system, map its roles once. Apply the mapping to each themed container so a nested theme gets its own values.

如果网站已有一套变量，把下面的名称换成你用的即可。每个主题容器都要声明这组映射，方便局部换色。

```css
[data-window] {
  --background: var(--yw-bg);
  --foreground: var(--yw-reading);
  --muted-foreground: var(--yw-text);
  --primary: var(--yw-accent);
  --primary-foreground: var(--yw-on-accent);
}
```

To change a brand color for both modes, edit the light and dark pair in [theme.mjs](../src/theme.mjs), run `node build-css.mjs` and check `node --test tests/*.test.mjs`. The generator moves a low-contrast accent toward the strongest ink. A direct CSS override skips this check.

改品牌色时，在 [theme.mjs](../src/theme.mjs) 的 `accents` 中填入日间、夜间两个颜色，依次运行 `node build-css.mjs` 和 `node --test tests/*.test.mjs`。如果对比度不够，生成器会让强调色逐步接近重点字色。直接改 CSS 会跳过这项检查。

Use `--yw-line` for decoration. For focus and input boundaries use a stronger color. Test overlays and translucent text in your own layout.

`--yw-line` 只用来做装饰性分隔。键盘焦点和输入框边界请用更清楚的颜色。文字叠在图片上或有透明度时，要在自己的页面上再检查。
