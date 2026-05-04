# iOS App Store 上架流程文档

更新时间：2026-05-04

## 1. 目标

本文档用于指导 Claw Arena 3D Demo 后续发布到 Apple App Store。当前项目是 Three.js 静态 Web Demo，上架 iOS 前需要打包为 iOS App，推荐路线是 Capacitor、原生 WKWebView 壳，或后续迁移到 Unity iOS 构建。

## 2. 费用与分成

| 项目 | 费用 |
| --- | --- |
| Apple Developer Program | 99 美元/年 |
| App Store 上架费 | 无单 App 上架费 |
| Apple 平台佣金 | 数字商品、订阅和付费 App 以 Apple 的 App Store 商业条款为准 |

常见商业成本口径：

- App 内数字商品、虚拟币、订阅一般必须使用 Apple In-App Purchase。
- 标准佣金通常按 Apple 当前商业条款执行。
- 符合 App Store Small Business Program 条件时，佣金可降至 15%。
- 实物商品或现实服务的付款规则不同，需要按 App Review Guidelines 和商业模式确认。

官方参考：
- [Apple Developer Program](https://developer.apple.com/programs/)
- [App Store Small Business Program](https://developer.apple.com/app-store/small-business-program/)
- [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

## 3. 上架前准备

### 3.1 账号与主体

1. 注册 Apple Developer Program。
2. 支付 99 美元年费。
3. 完成个人或组织身份验证。
4. 组织账号需要准备公司主体信息，通常需要 D-U-N-S Number。
5. 在 App Store Connect 中创建 App。

### 3.2 iOS 包体

iOS 上架需要 Xcode 归档并上传：

- Bundle ID。
- App version 和 build number。
- 证书、Profiles、Signing 配置。
- iOS deployment target。
- App Icon、Launch Screen。
- 隐私清单和权限说明，如适用。
- 通过 Xcode Organizer 或 Transporter 上传。

Claw Arena 当前是 Web Demo，建议路线：

- 短期：用 Capacitor 或 WKWebView 壳复用 Web 代码。
- 中期：把触摸输入、安全区、横屏锁定、震动反馈、音频策略封装到 iOS 平台层。
- 长期：如迁移 Unity，保留核心概率和资源描述作为跨引擎配置参考。

## 4. App Store Connect 流程

1. 创建 App：
   - 平台选择 iOS。
   - 名称、Bundle ID、SKU、默认语言。
2. 填写 App Information：
   - 类别。
   - 年龄分级。
   - 内容权利。
3. 填写版本信息：
   - 截图和预览视频。
   - App 描述、关键词、推广文本。
   - 支持 URL、营销 URL、隐私政策 URL。
4. 填写 App Privacy：
   - 数据收集类型。
   - 数据用途。
   - 是否关联用户。
   - 是否用于追踪。
5. 上传 build：
   - Xcode Archive。
   - 上传到 App Store Connect。
   - 等待处理完成。
6. TestFlight 测试：
   - 内部测试。
   - 外部测试，如需要。
7. 选择 build 并提交 App Review。
8. 处理审核反馈。
9. 审核通过后手动发布或自动发布。

官方参考：
- [App Store Connect Help](https://developer.apple.com/help/app-store-connect/)
- [Submit for review](https://developer.apple.com/help/app-store-connect/submit-for-review/submit-for-review-overview)
- [TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview)

## 5. Claw Arena 特定改造清单

| 模块 | iOS 前建议 |
| --- | --- |
| 核心玩法 | 保持 `src/core` 与浏览器、WKWebView、Unity 解耦 |
| 资源定义 | 保持 `src/assets` 引擎中立，便于未来替换物理引擎 |
| 渲染 | 测试 iOS Safari/WKWebView WebGL 限制、内存和发热 |
| 输入 | 优先触摸按钮、虚拟摇杆、拖拽视角、双指缩放 |
| 布局 | 适配 Safe Area、横竖屏、刘海屏和动态岛 |
| 性能 | 控制像素比、阴影、娃娃数量和动画粒度 |
| 依赖 | 本地化 Three.js，不依赖运行时 CDN |
| 隐私 | 如果不采集数据，也要在 App Privacy 中准确声明 |

## 6. 审核风险

抓娃娃玩法在 iOS 上尤其需要关注随机性、虚拟币和奖品价值：

- 如果只是单机娱乐 Demo，审核重点主要是稳定性、隐私、性能和最低功能完整度。
- 如果加入付费币或数字道具，通常需要 Apple In-App Purchase。
- 如果提供真实奖品、现金价值兑换或概率中奖机制，需要额外评估 App Review Guidelines 中关于抽奖、博彩、真钱游戏和付费随机机制的条款。
- 如果面向儿童，需要额外符合 Kids Category、隐私和广告限制。

## 7. 测试建议

1. iPhone 小屏和大屏各至少一台。
2. iPad 横屏测试，如计划支持。
3. 低电量模式、后台切换、来电中断。
4. 横竖屏旋转或锁定策略。
5. 长时间运行后的发热、掉帧和内存。
6. TestFlight 外部测试收集崩溃和体验反馈。

## 8. 建议时间线

| 阶段 | 工作 | 预估 |
| --- | --- | --- |
| P0 | Capacitor/WKWebView 壳、Xcode 工程、基础 IPA | 2-5 天 |
| P1 | iOS 触摸、布局、安全区、性能调优 | 3-10 天 |
| P2 | App Store Connect 资料、隐私政策、截图 | 1-5 天 |
| P3 | TestFlight 内外测 | 1-3 周 |
| P4 | App Review 与发布 | 2 天-2 周 |

