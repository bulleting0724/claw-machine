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
    "prize.select": "奖池库存",
    "coin.insert": "投币",
    "control.grab": "抓取",
    "camera.front": "正面",
    "camera.top": "顶视",
    "status.ready": "投币后移动夹子，抓到哪个出哪个",
    "status.coinInserted": "已投币，可以移动夹子",
    "status.moving": "移动夹子中",
    "status.grabbing": "抓取中...",
    "status.win": "抓到了！奖品已加入背包",
    "status.miss": "差一点，再试一次",
    "status.drop": "夹住了但途中掉落了",
    "status.needCoins": "余额不足，请先充值",
    "status.needCoin": "请先投币",
    "status.empty": "奖池已抓空",
    "rarity.common": "普通",
    "rarity.rare": "稀有",
    "rarity.epic": "史诗",
    "prize.bunny": "奶油兔",
    "prize.dino": "薄荷恐龙",
    "prize.bear": "星星熊",
    "prize.cat": "霓虹猫",
  },
  "en-US": {
    "game.title": "Claw Arena",
    "game.subtitle": "Realistic 3D Experience Demo",
    "settings.language": "Language",
    "wallet.balance": "Balance",
    "wallet.coins": "coins",
    "wallet.recharge": "Recharge",
    "wallet.quickPacks": "Quick packs",
    "prize.select": "Prize Pool",
    "coin.insert": "Insert Coin",
    "control.grab": "Grab",
    "camera.front": "Front",
    "camera.top": "Top",
    "status.ready": "Insert a coin, move the claw, and catch by position",
    "status.coinInserted": "Coin inserted. Move the claw",
    "status.moving": "Moving claw",
    "status.grabbing": "Grabbing...",
    "status.win": "Prize caught and added to bag",
    "status.miss": "So close. Try again",
    "status.drop": "Caught, then dropped on the way",
    "status.needCoins": "Not enough coins. Recharge first",
    "status.needCoin": "Insert a coin first",
    "status.empty": "Prize pool is empty",
    "rarity.common": "Common",
    "rarity.rare": "Rare",
    "rarity.epic": "Epic",
    "prize.bunny": "Cream Bunny",
    "prize.dino": "Mint Dino",
    "prize.bear": "Star Bear",
    "prize.cat": "Neon Cat",
  },
};

export function createTranslator(initialLanguage = "zh-CN") {
  let language = messages[initialLanguage] ? initialLanguage : "zh-CN";

  const t = (key) => messages[language]?.[key] ?? messages["zh-CN"][key] ?? key;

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
