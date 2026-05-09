export const languages = [
  { code: "zh-CN", label: "中文" },
  { code: "en-US", label: "English" },
];

export const messages = {
  "zh-CN": {
    "game.title": "抓娃娃竞技场",
    "game.subtitle": "真实 3D 体验 Demo",
    "settings.language": "语言",
    "wallet.balance": "余额",
    "wallet.coins": "币",
    "wallet.recharge": "充值",
    "wallet.quickPacks": "快捷套餐",
    "reward.pointsConverted": "积分已转币",
    "reward.banner.win": "抓到了！",
    "reward.banner.points": "积分已转为币",
    "reward.reason.noAim": "未夹准",
    "reward.reason.nearMiss": "擦边积分",
    "reward.reason.lift": "夹起积分",
    "reward.reason.carryDistance": "运输积分",
    "reward.reason.newPrize": "新奖品积分",
    "reward.reason.duplicatePrize": "重复奖品转积分",
    "collection.title": "我的收藏",
    "collection.open": "查看已抓到奖品",
    "collection.caughtPrizes": "已抓到奖品",
    "collection.goals": "收藏目标",
    "collection.empty": "还没有抓到奖品",
    "collection.goalProgress": "{{title}} {{current}}/{{required}}",
    "collection.goalComplete": "可兑换：{{reward}}",
    "collection.goalIncomplete": "达成后可兑换：{{reward}}",
    "collectionGoal.neonStarter": "Neon 入门收藏",
    "collectionGoal.longPrizeSet": "长条奖品收藏",
    "collectionGoal.capybaraFamily": "卡皮巴拉家族收藏",
    "collectionGoal.premiumCapybara": "卡皮巴拉全套收藏",
    "physicalReward.smallGift": "实物小礼品",
    "physicalReward.premiumGift": "高级实物礼品",
    "modal.close": "关闭",
    "modal.continue": "继续抓取",
    "control.grab": "抓取",
    "camera.front": "正面",
    "camera.top": "顶视",
    "status.ready": "移动夹子，余额足够即可抓取",
    "status.moving": "移动夹子中",
    "status.grabbing": "抓取中...",
    "status.win": "抓到了 {{prize}}，积分 +{{points}} 已转为币",
    "status.winDuplicate": "又抓到 {{prize}}，重复奖励 +{{points}} 已转为币",
    "status.miss": "差一点，再试一次",
    "status.missLowQuality": "没夹准，没有获得积分",
    "status.missNear": "碰到边缘但没夹牢，积分 +{{points}} 已转为币",
    "status.drop": "夹住了但途中掉落了",
    "status.liftDrop": "刚夹起来就有点松，积分 +{{points}} 已转为币",
    "status.carryDropFar": "路程太远，晃动中掉下来了，积分 +{{points}} 已转为币",
    "status.carryDropSway": "夹住了，但摆动太大掉下来了，积分 +{{points}} 已转为币",
    "status.needCoins": "余额不足，请先充值",
    "status.empty": "奖品已抓空",
    "rarity.common": "普通",
    "rarity.rare": "稀有",
    "rarity.epic": "史诗",
    "prize.bunny": "奶油兔",
    "prize.dino": "薄荷恐龙",
    "prize.bear": "星星熊",
    "prize.cat": "霓虹猫",
    "prize.stripeBolster": "条纹长抱枕",
    "prize.mintLong": "薄荷长条娃娃",
    "prize.starRoll": "星星长卷",
    "prize.neonStick": "霓虹长条",
    "prize.classicCapybara": "经典卡皮巴拉",
    "prize.sleepyCapybara": "眯眼卡皮巴拉",
    "prize.greenBagCapybara": "绿包卡皮巴拉",
    "prize.goldenCapybara": "金色卡皮巴拉",
  },
  "en-US": {
    "game.title": "Claw Arena",
    "game.subtitle": "Realistic 3D Experience Demo",
    "settings.language": "Language",
    "wallet.balance": "Balance",
    "wallet.coins": "coins",
    "wallet.recharge": "Recharge",
    "wallet.quickPacks": "Quick packs",
    "reward.pointsConverted": "Points to coins",
    "reward.banner.win": "Caught!",
    "reward.banner.points": "Points converted",
    "reward.reason.noAim": "No-aim miss",
    "reward.reason.nearMiss": "Edge-touch points",
    "reward.reason.lift": "Lift points",
    "reward.reason.carryDistance": "Carry points",
    "reward.reason.newPrize": "New prize points",
    "reward.reason.duplicatePrize": "Duplicate prize points",
    "collection.title": "My Collection",
    "collection.open": "View caught prizes",
    "collection.caughtPrizes": "Caught prizes",
    "collection.goals": "Collection goals",
    "collection.empty": "No prizes caught yet",
    "collection.goalProgress": "{{title}} {{current}}/{{required}}",
    "collection.goalComplete": "Redeemable: {{reward}}",
    "collection.goalIncomplete": "Reward when complete: {{reward}}",
    "collectionGoal.neonStarter": "Neon Starter Collection",
    "collectionGoal.longPrizeSet": "Long Prize Collection",
    "collectionGoal.capybaraFamily": "Capybara Family Collection",
    "collectionGoal.premiumCapybara": "Premium Capybara Collection",
    "physicalReward.smallGift": "Small physical gift",
    "physicalReward.premiumGift": "Premium physical gift",
    "modal.close": "Close",
    "modal.continue": "Keep grabbing",
    "control.grab": "Grab",
    "camera.front": "Front",
    "camera.top": "Top",
    "status.ready": "Move the claw. Grab when you have enough coins",
    "status.moving": "Moving claw",
    "status.grabbing": "Grabbing...",
    "status.win": "Caught {{prize}}. +{{points}} points converted to coins",
    "status.winDuplicate": "Caught {{prize}} again. +{{points}} duplicate points converted",
    "status.miss": "So close. Try again",
    "status.missLowQuality": "Aim closer to the center. No points earned",
    "status.missNear": "Touched the edge, but it slipped. +{{points}} points converted",
    "status.drop": "Caught, then dropped on the way",
    "status.liftDrop": "It lifted, then slipped loose. +{{points}} points converted",
    "status.carryDropFar": "Long carry, too much swing. +{{points}} points converted",
    "status.carryDropSway": "Caught, but the swing shook it loose. +{{points}} points converted",
    "status.needCoins": "Not enough coins. Recharge first",
    "status.empty": "No prizes left",
    "rarity.common": "Common",
    "rarity.rare": "Rare",
    "rarity.epic": "Epic",
    "prize.bunny": "Cream Bunny",
    "prize.dino": "Mint Dino",
    "prize.bear": "Star Bear",
    "prize.cat": "Neon Cat",
    "prize.stripeBolster": "Stripe Bolster",
    "prize.mintLong": "Mint Long Plush",
    "prize.starRoll": "Star Roll",
    "prize.neonStick": "Neon Stick Plush",
    "prize.classicCapybara": "Classic Capybara",
    "prize.sleepyCapybara": "Sleepy Capybara",
    "prize.greenBagCapybara": "Green Bag Capybara",
    "prize.goldenCapybara": "Golden Capybara",
  },
};

export function createTranslator(initialLanguage = "zh-CN") {
  let language = messages[initialLanguage] ? initialLanguage : "zh-CN";

  const t = (key, params = {}) => {
    const template = messages[language]?.[key] ?? messages["zh-CN"][key] ?? key;
    return Object.entries(params).reduce(
      (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
      template,
    );
  };

  const setLanguage = (nextLanguage) => {
    if (messages[nextLanguage]) {
      language = nextLanguage;
    }
  };

  const getLanguage = () => language;

  return { t, setLanguage, getLanguage };
}

export async function loadRemoteMessages(language) {
  // Placeholder for backend-driven configuration:
  // return fetch(`/api/i18n?lang=${language}`).then((res) => res.json());
  return messages[language] ?? messages["zh-CN"];
}
