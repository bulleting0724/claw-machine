# Android Google Play 上架流程文档

更新时间：2026-05-04

## 1. 目标

本文档用于指导 Claw Arena 3D Demo 后续发布到 Google Play。当前项目是 Three.js 静态 Web Demo，上架 Android 前需要打包为 Android App，推荐路线是 Capacitor、Cordova、原生 Android WebView，或后续迁移到 Unity Android 构建。

## 2. 费用与分成

| 项目 | 费用 |
| --- | --- |
| Google Play Console 开发者注册费 | 25 美元，一次性 |
| 应用上架费用 | 无单 App 上架费 |
| Google Play 服务费 | 数字商品、订阅和应用销售通常需要通过 Google Play Billing，服务费按 Google Play 结算政策执行 |

常见商业成本口径：

- 付费下载、应用内数字商品、订阅一般需要走 Google Play Billing。
- Google Play 服务费存在 15% 或 30% 等不同档位，具体取决于收入规模、订阅、媒体类目和政策资格。
- 实物商品或线下服务不一定适用同一计费规则，但必须确认 Google Play Payments policy。

官方参考：
- [Create a Google Play Developer Account](https://support.google.com/googleplay/android-developer/answer/6112435)
- [Google Play Service Fee](https://support.google.com/googleplay/android-developer/answer/112622)
- [Google Play Payments Policy](https://support.google.com/googleplay/android-developer/answer/9858738)

## 3. 上架前准备

### 3.1 账号与身份

1. 创建 Google Play Developer Account。
2. 支付 25 美元注册费。
3. 完成开发者身份验证、联系信息、付款资料和税务信息。
4. 如果是组织账号，准备公司主体、D-U-N-S 或所在地要求的企业信息。

### 3.2 Android 包体

Google Play 当前主流程使用 Android App Bundle：

- 输出 `.aab` 文件。
- 配置 `applicationId`、版本号、版本名。
- 使用 release keystore 签名。
- 建议开启 Play App Signing。
- 目标 SDK 版本必须满足 Google Play 当前政策要求。

Claw Arena 当前是 Web Demo，建议路线：

- 短期：用 Capacitor 包装 Web 代码，复用 `src/core`、`src/assets` 和 Three.js 渲染。
- 中期：把输入、震动、屏幕方向、沉浸式状态栏放到 Android 平台层。
- 长期：如果迁移 Unity，核心概率和资产描述继续作为平台无关配置迁移。

## 4. Google Play Console 流程

1. 创建应用：
   - 应用名称。
   - 默认语言。
   - 应用/游戏类型。
   - 免费或付费。
2. 填写商店资料：
   - 简短说明、完整说明。
   - 图标、置顶大图、截图、宣传视频。
   - 分类、标签、联系邮箱。
3. 填写政策表单：
   - App Content。
   - Data Safety。
   - Ads。
   - Content Rating。
   - Target Audience。
   - Privacy Policy。
   - Financial features 或 gambling-like content 相关声明，如适用。
4. 配置版本：
   - Internal testing。
   - Closed testing。
   - Open testing，可选。
   - Production。
5. 上传 `.aab`。
6. 填写 release notes。
7. 处理预发布报告中的崩溃、兼容性、无障碍和安全问题。
8. 提交审核。
9. 审核通过后发布到生产环境。

官方参考：
- [Create and set up your app](https://support.google.com/googleplay/android-developer/answer/9859152)
- [Prepare and roll out a release](https://support.google.com/googleplay/android-developer/answer/9859348)
- [App bundle explorer](https://support.google.com/googleplay/android-developer/answer/9844279)

## 5. 测试要求

Google Play 对新开发者账号、尤其个人账号，可能要求更严格的测试流程。近年的常见要求包括在生产发布前完成一定人数和一定天数的封闭测试。实际要求以 Play Console 当时显示为准。

建议执行：

1. Internal testing：开发团队快速验证安装、启动、输入和渲染。
2. Closed testing：邀请真实测试用户，覆盖不同 Android 版本、芯片和屏幕比例。
3. Pre-launch report：处理自动化测试发现的崩溃和兼容问题。
4. Production staged rollout：先 5%-20% 灰度，再逐步放量。

官方参考：
- [Test your app or game](https://support.google.com/googleplay/android-developer/answer/9845334)
- [Google Play Console testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

## 6. Claw Arena 特定改造清单

| 模块 | Android 前建议 |
| --- | --- |
| 核心玩法 | `src/core` 保持纯逻辑，避免依赖 DOM 或 Three.js |
| 资源定义 | `src/assets` 继续保持形状、颜色、材质和模型描述独立 |
| 渲染 | 测试 WebView WebGL 性能，必要时降级特效 |
| 输入 | 增加移动端虚拟摇杆、触摸按钮、手势视角控制 |
| 布局 | 适配刘海屏、安全区、横竖屏和小屏幕 |
| 性能 | 控制娃娃数量、阴影、抗锯齿、像素比和帧率 |
| 网络 | 本地化 Three.js，避免运行时依赖 CDN |
| 隐私 | 若无账号和数据采集，Data Safety 应清楚声明 |

## 7. 合规重点

- 如果只是单机 Demo，合规压力较小，但仍需要隐私政策。
- 如果加入虚拟币、付费抓取、抽奖、真实奖品兑换，需要评估 Google Play 的 Payments、Gambling、Real-money Games 和随机奖励政策。
- 如果面向儿童或可能吸引儿童，需要遵守 Families Policy 和更严格的数据收集限制。
- 概率参数如 `catchProbability`、`liftDropProbability`、`carryDropProbability` 如用于商业化，需要考虑展示和审计。

## 8. 建议时间线

| 阶段 | 工作 | 预估 |
| --- | --- | --- |
| P0 | Capacitor/Android 壳、依赖本地化、基础 AAB | 2-5 天 |
| P1 | Android 输入、布局、安全区、横竖屏 | 3-7 天 |
| P2 | Play Console 资料、隐私政策、Data Safety | 1-3 天 |
| P3 | 内测、封测、兼容性修复 | 2-4 周 |
| P4 | 生产灰度发布 | 1-2 周 |

