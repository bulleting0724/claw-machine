# Claw Arena 概率模型与奖励系统设计

更新时间：2026-05-05

## 1. 目标

让抓取结果更像真实机器发生的结果，而不是一次固定概率抽签。用户即使失败，也应该能理解失败来自落点偏差、夹持不稳、娃娃大小、堆叠位置、运输距离或晃动，而不是觉得系统在硬控输赢。

本设计先作为后续实现依据，不直接改变当前运行代码。

## 2. 当前问题

当前模型主要由几个全局概率控制：

```js
catchProbability
liftDropProbability
carryDropProbability
carryDistanceDropFactor
```

这能快速调参，但有几个“不自然”的表现：

- 抓取成功主要像一次固定骰子，落点好坏的影响不够细。
- 抓住之后上升、运输和掉落之间缺少统一的“夹持稳定度”概念。
- 娃娃大小、层级、被挤压程度、离出口距离、移动晃动没有形成连续影响。
- 失败反馈只有 miss/drop，用户难以判断自己哪里做得更好或更差。
- 奖励只有抓到或没抓到，缺少轻量的进度感和安慰反馈。

## 3. 设计原则

1. 结果要由可感知因素主导  
   爪子是否对准、娃娃大小、离出口远近、晃动强弱都要真实影响结果。

2. 随机性只做自然波动  
   随机数用于模拟机械误差、娃娃软体变形和夹爪微弱力度差异，不作为唯一决定因素。

3. 不做明显强制输赢  
   不建议用“赢太多就强制掉落”这类硬控。若要运营调参，应通过公开的机器力度、难度档位和奖品权重实现。

4. 奖励要补充体验，不掩盖输赢  
   安慰奖励可以缓解挫败，但不能让用户觉得抓不到主奖只是为了发小奖励。

5. 核心逻辑与渲染分离  
   概率计算放到 `src/core`，Three.js 只负责表现。后续 Unity、Babylon 或真实物理引擎也应能复用核心模型。

## 4. 推荐核心概念

### 4.1 抓取质量 `aimQuality`

根据爪子闭合点与目标娃娃中心距离计算：

```text
distance = 爪子闭合点到娃娃中心距离
radius = 娃娃可抓半径
aimQuality = clamp(1 - distance / radius, 0, 1)
```

解释：

- `1.0` 表示几乎正中。
- `0.5` 表示擦边但仍可能夹住。
- `0` 表示没有覆盖，不应该抓到。

### 4.2 娃娃难度 `prizeDifficulty`

每种娃娃可以有独立难度，放在 `src/assets/prize-definitions.js` 或专门的玩法配置里：

```js
{
  kind: "bear",
  size: 1.24,
  weightClass: 1.12,
  slipperiness: 0.18,
  rarity: "common"
}
```

建议字段：

- `weightClass`：越大越重，运输中越容易掉。
- `slipperiness`：越大越滑，上升和晃动中越容易掉。
- `rarity`：用于奖励展示和库存，不直接硬控成功率。
- `shapeStability`：形状是否容易被夹住，例如圆形更滑，带耳朵/凸起更稳。

### 4.3 夹持稳定度 `gripStability`

夹持稳定度是贯穿整局的核心值。抓到之后不再每段独立掷骰，而是根据同一个稳定度推导上升、运输、出口释放。

推荐公式：

```text
baseGrip = machineStrength
aimBonus = smoothstep(0.25, 1.0, aimQuality)
sizeBonus = clamp((prize.catchRadius - minRadius) / radiusRange, 0, 1) * 0.12
layerPenalty = stackLayer * 0.06
weightPenalty = weightClass * 0.08
slipPenalty = slipperiness * 0.16
crowdingPenalty = nearbyPrizeCount * 0.025
noise = random(-machineVariance, machineVariance)

gripStability = clamp(
  baseGrip + aimBonus + sizeBonus + noise
  - layerPenalty - weightPenalty - slipPenalty - crowdingPenalty,
  0,
  1
)
```

自然效果：

- 落点越准，越容易夹住和运到出口。
- 较大娃娃可能更容易碰到，但更重更容易中途掉。
- 上层娃娃更容易被抓到，但也可能更不稳。
- 堆得很挤时，爪子容易被旁边娃娃干扰。
- 机器有细微波动，但不会盖过落点质量。

### 4.4 机器状态 `machineState`

为了减少“每次都一模一样”，可以让机器存在慢变化状态：

```js
machineState = {
  strengthDrift: -0.03 to 0.03,
  fatigue: 0 to 0.08,
  lastServiceAtRound: number
}
```

建议：

- `strengthDrift` 每局轻微变化，模拟机器力度浮动。
- `fatigue` 随连续抓取微升，过几局自然回落。
- 不建议按“用户快赢了/赢太多了”直接改强度。

## 5. 分段概率模型

### 5.1 阶段一：是否夹住

```text
catchChance = clamp(
  minCatchChance
  + aimQuality ^ aimCurve * catchQualityWeight
  + shapeStability * 0.12
  + machineStrength * 0.18
  - slipperiness * 0.12
  - stackLayerPenalty,
  0,
  maxCatchChance
)
```

建议默认：

```js
minCatchChance: 0.02
maxCatchChance: 0.96
aimCurve: 1.65
catchQualityWeight: 0.72
```

效果：

- 没对准时几乎不会抓到。
- 对得很准时成功率明显提高，但仍有机械误差。
- 不同娃娃手感不同。

### 5.2 阶段二：上升掉落

上升阶段主要看刚夹住时是否稳。

```text
liftDropChance = clamp(
  baseLiftDrop
  + (1 - gripStability) * 0.42
  + slipperiness * 0.14
  + stackLayer * 0.04
  - aimQuality * 0.12,
  minLiftDrop,
  maxLiftDrop
)
```

自然解释：

- 正中夹住时，上升掉落明显更少。
- 擦边夹住时，很容易刚提起来就掉。

### 5.3 阶段三：运输掉落

运输阶段综合距离和晃动。

```text
distanceFactor = distance(closePosition, exitPosition) / boardDiagonal
swayRisk = carrySwayMagnitude * 0.18

carryDropChance = clamp(
  baseCarryDrop
  + distanceFactor * distanceDropFactor
  + (1 - gripStability) * stabilityDropFactor
  + weightClass * 0.08
  + swayRisk
  - aimQuality * 0.08,
  minCarryDrop,
  maxCarryDrop
)
```

建议默认：

```js
baseCarryDrop: 0.08
distanceDropFactor: 0.32
stabilityDropFactor: 0.38
minCarryDrop: 0.02
maxCarryDrop: 0.78
```

自然效果：

- 离出口越远，运输越危险。
- 抓得不稳，即使夹住也容易路上掉。
- 重娃娃、滑娃娃更容易掉。
- 晃动越明显，掉落风险越高。

### 5.4 阶段四：出口释放

到了出口后不建议再随机失败。否则用户会觉得“明明到了还被系统吞了”。

建议：

- 到达出口后必定释放。
- 释放掉落过程只影响视觉，不影响是否到账。
- 若未来要做真实出货口卡住，应作为明确异常事件并有补偿，不作为常规概率。

## 6. 奖励系统设计

### 6.1 主奖励

抓到娃娃后进入背包或库存。

每个娃娃可以扩展：

```js
{
  kind: "cat",
  rarity: "epic",
  ticketValue: 80,
  duplicateValue: 35,
  collectionSet: "neon"
}
```

### 6.2 安慰奖励

为了降低失败挫败感，可以增加“奖券/星星/经验”，但要跟用户表现有关：

```text
missReward = round(baseTryReward + aimQuality * 4)
dropReward = round(baseDropReward + gripStability * 6 + distanceProgress * 4)
winReward = prize.ticketValue
```

示例：

- 完全没对准：少量参与奖励。
- 擦边没夹住：略多一点。
- 夹住但路上掉：比普通 miss 更多。
- 成功抓到：获得娃娃和对应奖券。

这样用户会感觉“我这次确实更接近了”，而不是只有生硬的输赢。

### 6.3 重复奖励

如果后续有背包和收藏系统：

- 第一次抓到：加入收藏。
- 重复抓到：转换为奖券或碎片。
- 集齐同系列：解锁展示皮肤、机器贴纸、爪子材质等非强数值奖励。

### 6.4 连续失败保护

可以设计为“体验保护”，但要谨慎，避免变成暗箱控制。

推荐做法：

- 连续失败只增加小额奖券，不直接保证主奖。
- 若要提升成功率，提升幅度很小，并且上限透明可控。
- 更推荐通过任务奖励或免费练习券缓解挫败，而不是暗改抓取概率。

示例：

```text
lossStreakBonus = clamp(lossStreak * 0.015, 0, 0.08)
```

该 bonus 只加入 `machineStrength`，并在成功后清零。

## 7. 配置建议

建议把概率配置拆成更语义化的结构：

```js
export const PROBABILITY_CONFIG = {
  machineStrength: 0.42,
  machineVariance: 0.045,
  minCatchChance: 0.02,
  maxCatchChance: 0.96,
  aimCurve: 1.65,
  lift: {
    baseDrop: 0.06,
    stabilityWeight: 0.42,
    minDrop: 0.02,
    maxDrop: 0.62
  },
  carry: {
    baseDrop: 0.08,
    distanceWeight: 0.32,
    stabilityWeight: 0.38,
    swayWeight: 0.18,
    minDrop: 0.02,
    maxDrop: 0.78
  },
  reward: {
    baseTryTickets: 1,
    baseDropTickets: 3,
    aimTicketBonus: 4,
    gripTicketBonus: 6,
    distanceTicketBonus: 4
  }
};
```

奖品资源增加：

```js
{
  kind: "bear",
  rarity: "common",
  weightClass: 1.12,
  slipperiness: 0.12,
  shapeStability: 0.08,
  ticketValue: 30,
  duplicateValue: 12
}
```

## 8. 推荐文件结构

```text
src/
  core/
    game-config.js
    probability-model.js
    reward-rules.js
    prize-rules.js
  assets/
    prize-definitions.js
```

职责：

- `probability-model.js`：计算 aimQuality、gripStability、catchChance、liftDropChance、carryDropChance。
- `reward-rules.js`：根据结果计算奖券、重复奖励、进度反馈。
- `game-config.js`：存放默认概率参数和奖励参数。
- `app.js`：只编排流程，不直接写复杂公式。
- `scene-adapter.js`：返回必要的物理表现数据，例如 closePosition、swayMagnitude、dropStage。

## 9. 结果对象建议

抓取流程最终返回：

```js
{
  outcome: "win" | "miss" | "lift_drop" | "carry_drop",
  prizeId,
  targetKind,
  aimQuality,
  gripStability,
  catchChance,
  liftDropChance,
  carryDropChance,
  distanceFactor,
  reward: {
    tickets,
    prizeAdded,
    duplicateConverted
  }
}
```

这有两个好处：

- UI 可以显示更自然的反馈，例如“差一点夹稳”“路程太远晃掉了”。
- 后续可以做调参面板和日志分析。

## 10. 用户反馈文案建议

不要只说“失败”。根据结果给出轻量反馈：

- `miss_low_quality`：差一点，对准娃娃中心会更稳。
- `miss_near`：碰到了边缘，但没有夹牢。
- `lift_drop`：夹起来了，但上升时没有夹稳。
- `carry_drop_far`：路程太远，晃动中掉下来了。
- `carry_drop_sway`：夹住了，但摆动太大。
- `win`：抓到了，已加入背包。

这些反馈要短，不要像教程，也不要暴露过多公式。

## 11. 验证指标

实现后建议记录每局调试数据：

```js
{
  aimQuality,
  gripStability,
  distanceFactor,
  outcome,
  targetKind,
  stackLayer
}
```

观察指标：

- 高 `aimQuality` 的成功率应明显高于低 `aimQuality`。
- `carry_drop` 应随距离增加而增加。
- `lift_drop` 应主要发生在低 `gripStability`。
- 不同娃娃之间有手感差异，但不能差到用户觉得某类必输。
- 连续 20 局内应出现足够多“差一点”和“夹住但掉落”的中间态。

## 12. 分阶段落地计划

### P1：核心模型

- 新增 `src/core/probability-model.js`。
- 新增 `src/core/reward-rules.js`。
- 扩展 `GAME_CONFIG` 为 `PROBABILITY_CONFIG`。
- 扩展 `prizeTypes` 的重量、滑度、稳定性和奖励值。
- `app.js` 改为调用核心模型，不直接使用固定全局概率。

### P2：UI 反馈

- 增加细分状态文案。
- 抓取结果展示奖券和背包变化。
- 可选增加本局调试面板，仅开发模式显示。

### P3：调参与验证

- 做 200 到 1000 次模拟测试，检查概率分布。
- 根据实际视觉手感调 `machineStrength`、`aimCurve`、距离权重和稳定度权重。
- 在移动端和 PC 端分别测试，确保操作精度差异不会让移动端明显更难。

### P4：商业化前置审查

如果未来接入真实付费、真实奖品或可兑换价值奖励，需要：

- 明确概率披露策略。
- 加入服务端结算和日志。
- 避免客户端单独决定真实奖励。
- 做平台政策和地区法规评估。
## 13. 实现补充：本局上下文

编码落地时需要新增一个本局上下文对象 `roundContext`。该对象在夹爪闭合瞬间创建，并在上升、运输、结算、奖励反馈阶段复用，避免每个阶段各自独立随机导致结果割裂。

建议字段：

```js
{
  targetPrize,
  closePosition,
  aimQuality,
  gripStability,
  catchChance,
  liftDropChance,
  carryDropChance,
  distanceFactor,
  transportProgress,
  outcome,
  reward
}
```

实现原则：

- `pickPrize` 负责选择目标、计算落点质量和夹持稳定度，并决定是否夹住。
- `shouldDropOnLift` 只读取同一份 `roundContext` 中的上升掉落概率。
- `shouldDropPrize` 只读取同一份 `roundContext` 中的运输掉落概率。
- 结算阶段根据 `roundContext` 生成自然反馈和奖励，不在渲染层计算业务概率。
- Three.js 只返回必要的表现结果，如 `dropStage`、`dropPosition` 和运输进度；未来 Unity 或其他物理引擎可复用同一套核心模型。

