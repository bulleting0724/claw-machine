# Steam 上架流程文档

更新时间：2026-05-04

## 1. 目标

本文档用于指导 Claw Arena 3D Demo 后续发布到 Steam。当前项目是 Three.js 静态 Web Demo，上架 Steam 前需要先封装成 Windows、macOS 或 Linux 可执行客户端，例如 Electron、Tauri、Unity WebView 壳，或未来直接迁移到 Unity/Babylon/其他引擎客户端。

## 2. 费用与分成

| 项目 | 费用 |
| --- | --- |
| Steam Direct Fee | 每个要发布的应用 100 美元 |
| 费用返还 | 应用达到 1,000 美元 adjusted gross revenue 后，该应用的 Steam Direct Fee 可返还 |
| 平台分成 | Steam 商店分成以 Steamworks 合同和后台条款为准，商业计划阶段应按平台抽成预留成本 |

注意：Steam Direct Fee 是按应用收取，不是一次性开发者账号费用。每新增一个游戏或应用，通常都需要为该 App 支付一次。

官方参考：
- [Steam Direct Product Submission Fee](https://partner.steamgames.com/doc/gettingstarted/appfee)
- [Steamworks Documentation](https://partner.steamgames.com/doc/home)

## 3. 上架前准备

### 3.1 公司与账号

1. 注册 Steamworks Partner。
2. 完成开发者身份、公司信息、税务信息和收款信息。
3. 支付对应应用的 Steam Direct Fee。
4. 在 Steamworks 后台创建 App。

### 3.2 包体准备

当前 Claw Arena 是浏览器静态应用。上架 Steam 时不建议只依赖远程 CDN，需要准备本地完整包体：

- 本地化 Three.js 和 addons 依赖，移除对 `unpkg.com` 的运行时依赖。
- 准备 PC 客户端壳：
  - Electron：实现速度快，包体较大。
  - Tauri：包体更轻，但 WebView 差异需要测试。
  - Unity：若后续替换为 Unity 3D 物理/渲染，可直接走 Unity PC 构建。
- 确认键鼠、手柄、全屏、窗口大小、音量和退出行为。
- 准备 Windows x64 包体；如支持 macOS/Linux，需要分别构建和测试。

### 3.3 合规与内容

抓娃娃玩法容易被平台关注概率、付费、奖品和抽取机制。当前 Demo 只是本地模拟，没有真实支付、真实奖品和服务器库存。如果后续加入商业闭环，需要额外准备：

- 概率说明和用户可理解的规则展示。
- 虚拟币、内购、掉落概率、奖品价值说明。
- 退款政策、客服入口和隐私政策。
- 如果涉及真实商品、现金价值奖品或赌博相似机制，需要做法务评估。

## 4. Steamworks 配置流程

1. 创建 App 后填写基础信息：名称、类型、支持平台、发行商、开发商、分类、标签。
2. 配置 Store Page：
   - 短描述、长描述。
   - 截图、宣传图、胶囊图、Logo。
   - 语言支持。
   - 系统需求。
   - 年龄分级和内容描述。
3. 配置价格和发售地区。
4. 创建 Depot：
   - 按平台建立 Windows/macOS/Linux depot。
   - 配置安装目录和启动 exe。
5. 使用 SteamPipe 上传 build。
6. 在 Steamworks 中设置默认分支和测试分支。
7. 本地安装测试：
   - 启动、退出、窗口切换。
   - 离线模式。
   - 分辨率和高 DPI。
   - 控制输入。
   - 资源是否完全本地加载。
8. 提交 Store Page 审核。
9. 提交 Build 审核。
10. 审核通过后设置 Coming Soon 页面或正式发售。

官方参考：
- [Steamworks Store Application](https://partner.steamgames.com/doc/store/application)
- [SteamPipe Documentation](https://partner.steamgames.com/doc/sdk/uploading)

## 5. Claw Arena 特定改造清单

| 模块 | Steam 前建议 |
| --- | --- |
| 核心玩法 | 保持 `src/core` 的概率、位置、奖品逻辑可复用 |
| 资源定义 | 保持 `src/assets` 引擎中立，便于迁移到 Unity 或本地渲染管线 |
| Three.js 渲染 | 本地化依赖，避免 Steam 客户端运行时请求 CDN |
| 输入 | 增加键鼠、手柄和可配置键位 |
| UI | 增加 PC 全屏、窗口模式、暂停、退出确认 |
| 存档 | 增加本地存档或 Steam Cloud 对接 |
| 成就 | 可选接入 Steam Achievements |
| 商业化 | 若保留概率抓取和付费币，需要增加概率披露与合规文案 |

## 6. 建议时间线

| 阶段 | 工作 | 预估 |
| --- | --- | --- |
| P0 | 本地化依赖、PC 壳选型、基础构建 | 2-5 天 |
| P1 | Steamworks App、Depot、Store Page 配置 | 1-3 天 |
| P2 | PC 输入、全屏、存档、退出流程 | 3-7 天 |
| P3 | 美术物料、截图、宣传素材 | 3-10 天 |
| P4 | 内部测试、Steam Build 审核 | 1-2 周 |
| P5 | Coming Soon、愿望单积累、正式发布 | 2 周以上 |

## 7. 风险

- 当前项目依赖 CDN，必须在 Steam 包体中改为本地依赖。
- WebGL 在不同 WebView 或 GPU 驱动上表现不一致，需要覆盖 Windows 主流设备测试。
- 如果未来接入真实付费和奖品，抓取概率和掉落概率可能触发更严格的平台与地区法规要求。
- Steam 上架需要商店素材质量，不能只提交开发 Demo 截图。

