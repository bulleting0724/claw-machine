# Reward System Design

更新时间：2026-05-09

## 1. Scope Update

The reward system is now scoped around two reward types:

- Prize: the physical or virtual object caught by the player. It is added to the player's collection. A prize is not necessarily a doll.
- Points: the immediate reward currently represented by tickets. Points convert directly into the user's total coin balance.

This change intentionally excludes tasks, achievements, decoration exchanges, and a full shop for now. Collection goals remain in scope, because reaching a collection goal can unlock a physical-prize redemption state later.

## 2. 目标

本设计用于把当前的“奖券反馈”调整为更清晰的双奖励系统：奖品和积分。

- 奖品：玩家实际夹起来的东西就是奖品。奖品可以是娃娃，也可以是其他类型物体。成功抓到后进入收藏。
- 积分：对应当前实现里的奖券。积分不再作为独立奖券展示，而是直接转为用户总币数，可继续用于游玩。

核心目标：

- 取消单独投币步骤，让用户只要总币数大于等于单局成本就可以直接抓取。
- 保留单局成本，当前仍按 `PLAY_COST = 3` 理解。
- 当总币数不足一局时，引导用户充值购买。
- 每局失败或中途掉落时仍给少量积分回流，降低挫败感。
- 成功抓到奖品时进入收藏，并展示强获得感弹窗。
- 奖励计算保持在核心业务层，不绑定 Three.js 对象，方便未来替换 Unity 3D 或真实物理引擎。

## 3. 当前状态

当前项目已经有可复用基础：

- `src/core/reward-rules.js` 根据 `win`、`lift_drop`、`carry_drop`、`miss` 计算奖券。
- `src/core/game-config.js` 中的 `REWARD_CONFIG` 配置参与、掉落、落点、夹持和距离奖励。
- `src/core/probability-model.js` 提供 `aimQuality`、`gripStability`、`distanceFactor`、`transportProgress` 等结算输入。
- `src/assets/prize-definitions.js` 已有 `ticketValue`、`duplicateValue`、`collectionSet` 和 `rarityKey`，可迁移为积分与收藏目标字段。

需要调整的地方：

- “奖券”概念需要改名为“积分”，并直接累积到用户总币数。
- 当前投币流程需要改为“抓取时直接扣除单局成本”。
- 当前奖品列表/奖池库存展示不符合目标，需要改成“已抓到奖品收藏弹窗”。
- 成功抓到奖品时，反馈需要从状态栏升级为近似全屏获得效果。
- 奖品类型需要泛化，不再假设所有奖品都是娃娃。

## 4. 奖励模型

```text
用户总币数 >= 单局成本
  |
  v
点击抓取，扣除单局成本
  |
  v
抓取过程
  |
  +--> 未抓到 / 掉落：获得少量积分
  |                     积分直接加入总币数
  |
  +--> 成功抓到：获得奖品
                    奖品加入收藏
                    可获得成功积分或重复积分
                    展示获得弹窗
```

这个模型让积分成为“继续游玩的缓冲”，而不是独立的二级奖励货币。用户失败时能得到一点回流，成功时得到明确奖品。

## 5. 奖品

奖品是玩家夹起来的实体。

奖品规则：

- 成功抓到的对象就是奖品。
- 奖品进入收藏。
- 奖品可以是娃娃、长条玩具、球、盒子、电子小物、盲盒等。
- 奖品资源描述应继续保持引擎无关，不绑定 Three.js mesh。
- 奖品可以拥有收藏目标信息，例如系列、稀有度、目标兑换分组。

建议奖品字段：

```js
{
  kind: "mint-long",
  displayType: "plush",
  nameKey: "prize.mintLong",
  rarityKey: "rarity.rare",
  collectionSet: "neon",
  collectionGoalId: "neon-starter",
  pointValue: 36,
  duplicatePointValue: 16
}
```

## 6. 积分

积分对应当前“即时奖券”，但结算后直接转为总币数。

结算规则：

| 结果 | 积分来源 | 作用 |
|---|---|---|
| 完全没对准 | 无积分 | 强化积分来自有效表现 |
| 擦边没夹牢 | 参与 + 擦边积分 | 认可接近目标 |
| 上升掉落 | 参与 + 夹起积分 | 认可抓起过程 |
| 运输掉落 | 参与 + 夹起 + 运输积分 | 认可接近出口 |
| 成功抓到 | 奖品入收藏 + 成功积分或重复积分 | 形成主奖励 |

积分必须直接加入 `balance` 或未来的总币数字段：

```text
balance = balance - playCost + earnedPoints
```

当 `balance < playCost` 时：

- 禁止抓取。
- 显示余额不足。
- 引导充值购买。

## 7. 收藏目标

本阶段只做收藏奖励，不做任务、成就、装饰兑换或商店系统。

收藏目标用于让玩家知道“抓这些奖品有什么长期意义”。

示例：

```js
{
  id: "neon-starter",
  titleKey: "collectionGoal.neonStarter",
  requiredPrizeKinds: ["mint-long", "neon-stick"],
  physicalRewardKey: "physicalReward.smallGift",
  status: "in_progress"
}
```

规则：

- 抓到新奖品后更新收藏目标进度。
- 达到收藏目标后，显示可兑换实物奖品。
- 兑换实物奖品只做目标状态和入口设计，不在本阶段实现真实发货。
- 如果未来接入真实兑换，需要账号、地址、订单、库存、风控和服务端校验。

## 8. UI 设计

### 8.1 去掉奖池库存展示

当前“奖池库存”展示会让用户更像在看库存表，不像在玩抓取。

建议改为：

- 主界面保留当前可抓区域和余额。
- 去掉显眼的奖池库存列表。
- 增加“我的收藏”按钮。
- 点击后弹出收藏窗口，查看已抓到奖品、重复数量和收藏目标进度。

收藏弹窗内容：

```text
我的收藏

已抓到奖品
  薄荷长条 x1
  星星抱枕 x2

收藏目标
  Neon 入门收藏 1/2
  达成后可兑换：实物小礼品
```

### 8.2 成功获得弹窗

当用户抓到奖品时，需要弹出近似全屏获得效果。

内容：

```text
横幅：抓到了！

奖品图案 / 3D 截图 / 类型图标
奖品名称
稀有度

收藏目标
Neon 入门收藏 1/2
达成后可兑换：实物小礼品

积分 +36，已转入总币数
```

设计要求：

- 成功奖品是第一视觉重点。
- 弹窗不可依赖 Three.js 对象引用，应使用奖品资源描述、图标、截图 URL 或渲染适配层提供的普通图片数据。
- 弹窗可以使用当前奖品的 `kind`、`nameKey`、`rarityKey`、`collectionGoalId`。
- 近全屏效果需要适配手机竖屏、横屏、PC 和 Electron。
- 关闭后回到主抓取界面。

### 8.3 单局失败反馈

失败时不使用近全屏弹窗，避免节奏过重。完全没夹准时不发积分；擦边、上升掉落和运输掉落才发积分。使用轻量状态反馈：

```text
没夹准，没有获得积分
```

```text
碰到了边缘，积分 +2，已转为币
```

或：

```text
路程太远，晃动中掉下来了。积分 +6，已转为币
```

## 9. 核心结算对象

建议未来把奖励结果改为：

```js
{
  outcome: "miss" | "lift_drop" | "carry_drop" | "win",
  prize: {
    id: "prize-12",
    kind: "mint-long",
    isNew: true
  },
  points: 6,
  coinDelta: 6,
  collectionDelta: {
    added: true,
    duplicate: false,
    goalProgress: {
      goalId: "neon-starter",
      current: 1,
      required: 2,
      completed: false
    }
  },
  events: [
    {
      type: "near_miss",
      points: 2,
      reasonKey: "reward.reason.nearMiss"
    }
  ],
  presentation: {
    mode: "toast" | "win_modal",
    bannerKey: "reward.banner.win"
  }
}
```

兼容策略：

- 第一阶段可以让 `tickets` 和 `points` 共存。
- UI 优先展示积分和总币数。
- 旧字段逐步迁移，避免一次性破坏现有流程。

## 10. 配置建议

```js
export const REWARD_CONFIG = {
  playCost: 3,
  points: {
    noAim: 0,
    nearMissMinAimQuality: 0.42,
    nearMissBase: 2,
    liftBase: 3,
    carryBase: 4,
    aimBonus: 4,
    gripBonus: 6,
    distanceBonus: 5
  },
  collection: {
    duplicateMode: "points",
    showGoalProgressOnWin: true
  },
  economy: {
    pointsConvertToCoins: true,
    requireCoinsForRound: true,
    rechargeWhenBelowCost: true
  }
};
```

## 11. 平台与引擎适配

奖励系统应完全属于核心业务层。

核心层负责：

- 根据 `roundContext` 和奖品数据计算积分。
- 更新收藏状态和收藏目标进度。
- 返回引擎无关的结算对象。

平台层负责：

- 展示余额、充值入口、收藏弹窗和成功获得弹窗。
- 在 Web、Android、iOS、PC/Electron 上分别适配布局和交互。

渲染/物理层负责：

- 提供抓取结果、掉落阶段、运输进度、最终奖品 id。
- 不直接计算积分。
- 不直接更新收藏。
- 不把 Three.js mesh 传给奖励系统。

未来替换物理引擎时，只要继续提供：

```text
roundContext + prizeId + outcome + physicalProgress
```

奖励系统就不需要重写。

## 12. 实物兑换风险

收藏目标兑换实物奖品会引入合规和运营风险。

本阶段只设计入口和状态：

- 达成收藏目标。
- 显示“可兑换实物奖品”。
- 保留兑换按钮或占位说明。

真实上线前必须补充：

- 账号系统。
- 兑换记录。
- 收货地址。
- 实物库存。
- 风控与防刷。
- 服务端结算和校验。
- 平台政策和地区法规评估。

## 13. 分阶段落地

### P1：积分回流与抓取流程调整

- 取消投币按钮或投币状态。
- 抓取时直接检查 `balance >= PLAY_COST`。
- 抓取开始扣除 `PLAY_COST`。
- 结算积分直接加回 `balance`。
- 不足一局时显示充值入口。

### P2：奖品与收藏

- 将成功抓到的奖品加入收藏。
- 支持奖品类型泛化，不再只写“娃娃”。
- 增加收藏弹窗。
- 去掉主界面奖池库存展示。

### P3：成功获得弹窗

- 成功抓到后展示近全屏弹窗。
- 展示横幅、奖品图案、名称、稀有度、收藏目标进度和积分转币。
- 保持移动端和 PC 端布局可用。

### P4：收藏目标与实物兑换占位

- 增加收藏目标配置。
- 达成目标后展示可兑换实物奖品状态。
- 只做状态和入口，不做真实发货。

## 14. 验收标准

- 用户无需先投币，只要总币数不少于单局成本即可抓取。
- 抓取开始会扣除单局成本，结算积分会直接回到总币数。
- 总币数不足时不能抓取，并提示充值购买。
- 成功抓到的对象进入收藏，且奖品不被限定为娃娃。
- 主界面不再展示奖池库存，已抓到奖品通过弹窗查看。
- 成功抓到奖品时出现近似全屏获得效果。
- 成功弹窗展示奖品、横幅、收藏目标进度和积分转币结果。
- 奖励系统不依赖 Three.js 对象，未来可替换物理或渲染引擎。
