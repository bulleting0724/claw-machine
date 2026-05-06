# Electron PC Packaging

更新时间：2026-05-05

## 目标

本文档说明如何将当前 Claw Arena 静态 Three.js Demo 快速打包为 PC 桌面应用。当前方案使用 Electron 直接打开项目根目录的 `index.html`，适合快速验证 Windows/macOS/Linux 桌面运行效果。

## 当前结构

```text
electron/
  main.cjs
package.json
index.html
styles.css
manifest.webmanifest
src/
```

`electron/main.cjs` 是 Electron 主进程入口，负责创建桌面窗口并加载 `index.html`。`package.json` 包含开发运行和打包脚本。

## 安装依赖

首次使用前需要安装 Node.js，然后在项目根目录执行：

```powershell
npm install
```

## 开发运行

```powershell
npm run electron:dev
```

或：

```powershell
npm run start
```

运行后会打开一个桌面窗口加载当前游戏。开发模式会打开 DevTools，方便排查资源加载和 WebGL 问题。

## Windows 打包

快速生成免安装目录包：

```powershell
npm run pack:win
```

打包结果会输出到：

```text
dist/win-unpacked/
```

直接运行：

```text
dist/win-unpacked/Claw Arena Demo.exe
```

生成 NSIS 安装包：

```powershell
npm run dist:win
```

打包结果会输出到：

```text
dist/
```

默认 Windows 目标为 NSIS 安装包。

当前快速 PC 包关闭了 Windows 签名和 exe 资源编辑，以避免首次构建时下载 `winCodeSign` 工具失败。后续正式发布时应重新启用图标、资源信息和代码签名。

## macOS 和 Linux 打包

通用命令：

```bash
npm run dist
```

注意：跨平台打包有系统限制。通常 Windows 上适合打 Windows 包，macOS 上适合打 macOS 包，Linux 上适合打 Linux 包。macOS 签名、公证和 Windows 代码签名需要后续单独配置。

## 当前限制

- 当前 `index.html` 仍通过 CDN 加载 Three.js：`https://unpkg.com`。因此 Electron 快速包在离线环境下可能无法显示 3D 场景。
- 后续正式 PC/Steam 包建议把 Three.js 和 addons 改为本地 npm/Vite 构建依赖。
- 当前没有配置应用图标、代码签名、自动更新、Steam SDK、崩溃收集或本地存档。

## 后续建议

1. 本地化 Three.js 依赖，移除运行时 CDN 依赖。
2. 增加应用图标和安装包品牌信息。
3. 增加全屏、窗口大小记忆、退出确认和本地存档。
4. Windows 发布前配置代码签名，减少系统安全提示。
5. Steam 发布前增加 Steamworks depot/build 流程。
