# 抓娃娃 Demo

这是一个无依赖静态 Demo，覆盖 Web、移动 Web，并按 PWA/移动端壳集成思路组织。

## 运行

直接打开 `index.html` 即可运行。也可以用任意静态服务器托管当前目录。

## 架构重点

- `src/i18n.js`：多语言配置入口，后续可替换为后台接口。
- `src/scene-adapter.js`：3D 场景适配层，当前用 CSS 3D 实现，后续可替换为 Three.js/Babylon.js。
- `src/app.js`：业务状态、充值、投币、选择奖品、移动和抓取流程。

后续接真实 3D 时，保留 `app.js` 的业务状态和事件，只替换 `SceneAdapter` 的实现。
