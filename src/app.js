import { createTranslator, languages } from "./i18n.js";
import { SceneAdapter } from "./scene-adapter.js";

const PLAY_COST = 3;
const PRIZE_COUNT = 24;
const GAME_CONFIG = {
  catchProbability: 0.82,
  liftDropProbability: 0.12,
  carryDropProbability: 0.45,
  carryDistanceDropFactor: 0.32,
};
const PLAY_AREA = {
  minX: 12,
  maxX: 88,
  minY: 20,
  maxY: 72,
};
const EXIT_BOARD_POSITION = {
  x: PLAY_AREA.minX,
  y: PLAY_AREA.maxY,
};

const prizeTypes = [
  {
    kind: "bunny",
    nameKey: "prize.bunny",
    rarityKey: "rarity.common",
    icon: "兔",
    color: "#ff9fbd",
    size: 1.08,
  },
  {
    kind: "dino",
    nameKey: "prize.dino",
    rarityKey: "rarity.rare",
    icon: "龙",
    color: "#62e6c4",
    size: 1.18,
  },
  {
    kind: "bear",
    nameKey: "prize.bear",
    rarityKey: "rarity.common",
    icon: "熊",
    color: "#ffc857",
    size: 1.24,
  },
  {
    kind: "cat",
    nameKey: "prize.cat",
    rarityKey: "rarity.epic",
    icon: "猫",
    color: "#8f7cff",
    size: 1.02,
  },
];

const prizes = createPrizePool(PRIZE_COUNT);

const state = {
  balance: 30,
  coinInserted: false,
  claw: { x: 50, y: 38 },
  busy: false,
  language: localStorage.getItem("claw-demo-language") || "zh-CN",
};

const translator = createTranslator(state.language);

const nodes = {
  languageSelect: document.querySelector("#languageSelect"),
  balanceValue: document.querySelector("#balanceValue"),
  rechargeButton: document.querySelector("#rechargeButton"),
  roundStatus: document.querySelector("#roundStatus"),
  selectedPrice: document.querySelector("#selectedPrice"),
  prizeList: document.querySelector("#prizeList"),
  prizeTemplate: document.querySelector("#prizeTemplate"),
  coinButton: document.querySelector("#coinButton"),
  grabButton: document.querySelector("#grabButton"),
  sceneRoot: document.querySelector("#sceneRoot"),
  prizeFloor: document.querySelector("#prizeFloor"),
  clawRig: document.querySelector("#clawRig"),
  clawHead: document.querySelector("#clawHead"),
};

const scene = new SceneAdapter({
  root: nodes.sceneRoot,
  prizeFloor: nodes.prizeFloor,
  clawRig: nodes.clawRig,
  clawHead: nodes.clawHead,
});

init();

function init() {
  scene.mountPrizes(prizes);
  renderLanguageOptions();
  renderPrizes();
  bindEvents();
  syncText();
  syncState();
}

function bindEvents() {
  nodes.languageSelect.addEventListener("change", (event) => {
    state.language = event.target.value;
    localStorage.setItem("claw-demo-language", state.language);
    translator.setLanguage(state.language);
    syncText();
    renderPrizes();
    syncState();
  });

  nodes.rechargeButton.addEventListener("click", () => recharge(30));

  document.querySelectorAll(".pack-button").forEach((button) => {
    button.addEventListener("click", () => recharge(Number(button.dataset.pack)));
  });

  nodes.coinButton.addEventListener("click", insertCoin);
  nodes.grabButton.addEventListener("click", grab);

  document.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => moveClaw(button.dataset.move));
  });

  document.querySelectorAll("[data-camera]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-camera]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      scene.setCamera(button.dataset.camera);
    });
  });

  window.addEventListener("keydown", (event) => {
    const keyMap = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      Space: "grab",
    };
    const action = keyMap[event.code];
    if (!action) return;
    event.preventDefault();
    if (action === "grab") grab();
    else moveClaw(action);
  });
}

function renderLanguageOptions() {
  nodes.languageSelect.innerHTML = "";
  languages.forEach((language) => {
    const option = document.createElement("option");
    option.value = language.code;
    option.textContent = language.label;
    option.selected = language.code === state.language;
    nodes.languageSelect.append(option);
  });
}

function renderPrizes() {
  nodes.prizeList.innerHTML = "";
  prizeTypes.forEach((type) => {
    const count = prizes.filter((prize) => prize.kind === type.kind && !prize.caught).length;
    const item = nodes.prizeTemplate.content.firstElementChild.cloneNode(true);
    item.dataset.prizeKind = type.kind;
    item.classList.add("inventory");
    item.querySelector(".prize-emoji").textContent = type.icon;
    item.querySelector("strong").textContent = translator.t(type.nameKey);
    item.querySelector("small").textContent = translator.t(type.rarityKey);
    item.querySelector(".prize-cost").textContent = `x${count}`;
    nodes.prizeList.append(item);
  });
}

function syncText() {
  document.documentElement.lang = state.language;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = translator.t(node.dataset.i18n);
  });
}

function syncState() {
  const target = state.coinInserted ? getNearestAvailablePrize(state.claw) : null;
  nodes.balanceValue.textContent = state.balance;
  nodes.selectedPrice.textContent = `${PLAY_COST} ${translator.t("wallet.coins")}`;
  nodes.grabButton.disabled = !state.coinInserted || state.busy || !hasAvailablePrize();
  nodes.coinButton.disabled = state.busy || state.coinInserted || !hasAvailablePrize();
  scene.setSelectedPrize(target?.id ?? null);
  scene.setClawPosition(state.claw);
}

function recharge(amount) {
  state.balance += amount;
  syncState();
}

function insertCoin() {
  if (!hasAvailablePrize()) {
    setStatus("status.empty");
    return;
  }

  if (state.balance < PLAY_COST) {
    setStatus("status.needCoins");
    return;
  }

  state.balance -= PLAY_COST;
  state.coinInserted = true;
  setStatus("status.coinInserted");
  syncState();
}

function moveClaw(direction) {
  if (!state.coinInserted || state.busy) {
    setStatus("status.needCoin");
    return;
  }

  const step = 6;
  const next = { ...state.claw };
  if (direction === "up") next.y -= step;
  if (direction === "down") next.y += step;
  if (direction === "left") next.x -= step;
  if (direction === "right") next.x += step;

  state.claw = {
    x: clamp(next.x, PLAY_AREA.minX, PLAY_AREA.maxX),
    y: clamp(next.y, PLAY_AREA.minY, PLAY_AREA.maxY),
  };

  setStatus("status.moving");
  syncState();
}

async function grab() {
  if (!state.coinInserted || state.busy) {
    setStatus("status.needCoin");
    return;
  }

  state.busy = true;
  setStatus("status.grabbing");
  syncState();

  const result = await scene.playGrab({
    pickPrize: (dropPosition) => {
      const target = getNearestAvailablePrize(dropPosition);
      if (!target) return null;
      const isCovered = getPrizeDistance(dropPosition, target) <= target.catchRadius;
      const isCaught = Math.random() <= GAME_CONFIG.catchProbability;
      return isCovered && isCaught ? target.id : null;
    },
    shouldDropOnLift: () => Math.random() <= GAME_CONFIG.liftDropProbability,
    shouldDropPrize: ({ closePosition }) => {
      const distance = getBoardDistanceToExit(closePosition);
      const maxDistance = Math.hypot(PLAY_AREA.maxX - PLAY_AREA.minX, PLAY_AREA.maxY - PLAY_AREA.minY);
      const distanceFactor = clamp(distance / maxDistance, 0, 1);
      const probability = clamp(
        GAME_CONFIG.carryDropProbability + distanceFactor * GAME_CONFIG.carryDistanceDropFactor,
        0,
        1,
      );
      return Math.random() <= probability;
    },
  });

  if (result.success) {
    const target = prizes.find((prize) => prize.id === result.prizeId);
    target.caught = true;
    setStatus("status.win");
  } else if (result.dropped) {
    const target = prizes.find((prize) => prize.id === result.prizeId);
    if (target && result.dropPosition) {
      target.position = {
        x: clamp(result.dropPosition.x, PLAY_AREA.minX, PLAY_AREA.maxX),
        y: clamp(result.dropPosition.y, PLAY_AREA.minY, PLAY_AREA.maxY),
      };
    }
    setStatus("status.drop");
  } else {
    setStatus("status.miss");
  }

  state.coinInserted = false;
  state.busy = false;
  renderPrizes();
  syncState();
}

function getNearestAvailablePrize(position) {
  const nearest = prizes
    .filter((prize) => !prize.caught)
    .reduce((nearest, prize) => {
      const distance = getPrizeDistance(position, prize);
      return !nearest || distance < nearest.distance ? { prize, distance } : nearest;
    }, null);

  return nearest?.prize ?? null;
}

function getPrizeDistance(position, prize) {
  return Math.hypot(position.x - prize.position.x, position.y - prize.position.y);
}

function getBoardDistanceToExit(position) {
  return Math.hypot(position.x - EXIT_BOARD_POSITION.x, position.y - EXIT_BOARD_POSITION.y);
}

function hasAvailablePrize() {
  return prizes.some((prize) => !prize.caught);
}

function setStatus(key) {
  nodes.roundStatus.dataset.i18n = key;
  nodes.roundStatus.textContent = translator.t(key);
}

function createPrizePool(count) {
  const random = seededRandom(20260503);
  const columns = Math.ceil(Math.sqrt(count * 1.25));
  const rows = Math.ceil(count / columns);

  return Array.from({ length: count }, (_, index) => {
    const type = prizeTypes[index % prizeTypes.length];
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = 16 + ((col + 0.5) / columns) * 68 + (random() - 0.5) * 7;
    const y = 30 + ((row + 0.5) / rows) * 34 + (random() - 0.5) * 6;

    return {
      ...type,
      id: `${type.kind}-${index + 1}`,
      catchRadius: 4.2 + type.size * 2.2,
      position: {
        x: clamp(x, PLAY_AREA.minX, PLAY_AREA.maxX),
        y: clamp(y, PLAY_AREA.minY, PLAY_AREA.maxY),
      },
      caught: false,
    };
  });
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
