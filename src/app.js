import { createTranslator, languages } from "./i18n.js";
import { SceneAdapter } from "./scene-adapter.js";
import { prizeTypes } from "./assets/prize-definitions.js";
import {
  EXIT_BOARD_POSITION,
  MOVE_STEP,
  PLAY_AREA,
  PLAY_COST,
  PROBABILITY_CONFIG,
  PRIZE_COUNT,
  PRIZE_STACK_LAYERS,
  REWARD_CONFIG,
} from "./core/game-config.js";
import {
  completeRoundContext,
  createInitialMachineState,
  createRoundContext,
  resolveCarryDrop,
  resolveLiftDrop,
  updateMachineStateAfterRound,
} from "./core/probability-model.js";
import {
  clamp,
  createPrizePool,
  getNearestAvailablePrize,
} from "./core/prize-rules.js";
import { calculateRoundReward } from "./core/reward-rules.js";

const prizes = createPrizePool({
  count: PRIZE_COUNT,
  prizeTypes,
  playArea: PLAY_AREA,
  stackLayers: PRIZE_STACK_LAYERS,
});

const state = {
  balance: 30,
  coinInserted: false,
  claw: { x: 50, y: 38 },
  busy: false,
  language: localStorage.getItem("claw-demo-language") || "zh-CN",
  tickets: 0,
  collection: new Set(),
  machineState: createInitialMachineState(),
  status: { key: "status.ready", params: {} },
};

const translator = createTranslator(state.language);

const nodes = {
  languageSelect: document.querySelector("#languageSelect"),
  balanceValue: document.querySelector("#balanceValue"),
  rechargeButton: document.querySelector("#rechargeButton"),
  ticketValue: document.querySelector("#ticketValue"),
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
    if (node === nodes.roundStatus) return;
    node.textContent = translator.t(node.dataset.i18n);
  });
  renderStatus();
}

function syncState() {
  const target = state.coinInserted ? getNearestAvailablePrize(prizes, state.claw) : null;
  nodes.balanceValue.textContent = state.balance;
  if (nodes.ticketValue) nodes.ticketValue.textContent = state.tickets;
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

  const next = { ...state.claw };
  if (direction === "up") next.y -= MOVE_STEP;
  if (direction === "down") next.y += MOVE_STEP;
  if (direction === "left") next.x -= MOVE_STEP;
  if (direction === "right") next.x += MOVE_STEP;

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

  let roundContext = null;

  const result = await scene.playGrab({
    pickPrize: (dropPosition) => {
      const target = getNearestAvailablePrize(prizes, dropPosition);
      roundContext = createRoundContext({
        targetPrize: target,
        prizes,
        closePosition: dropPosition,
        playArea: PLAY_AREA,
        exitPosition: EXIT_BOARD_POSITION,
        config: PROBABILITY_CONFIG,
        machineState: state.machineState,
      });
      return roundContext.caught ? target.id : null;
    },
    shouldDropOnLift: () => resolveLiftDrop(roundContext),
    shouldDropPrize: () => {
      return resolveCarryDrop(roundContext, {
        swayMagnitude: PROBABILITY_CONFIG.carry.defaultSwayMagnitude,
      });
    },
    getMissImpact: () => roundContext?.missImpact ?? null,
  });

  const outcome = getOutcome(result);
  completeRoundContext(roundContext, outcome);
  const target = result.prizeId ? prizes.find((prize) => prize.id === result.prizeId) : roundContext?.targetPrize;
  const reward = calculateRoundReward({
    outcome,
    context: roundContext,
    prize: target,
    collection: state.collection,
    config: REWARD_CONFIG,
  });
  state.tickets += reward.tickets;
  state.machineState = updateMachineStateAfterRound(state.machineState, outcome, PROBABILITY_CONFIG);

  if (result.success) {
    if (target) target.caught = true;
    if (target && reward.prizeAdded) {
      state.collection.add(target.kind);
    }
    setStatus(reward.feedbackKey, {
      prize: target ? translator.t(target.nameKey) : "",
      tickets: reward.tickets,
    });
  } else if (result.dropped) {
    if (target && result.dropPosition) {
      syncPrizeBoardState(target, result.dropPosition);
    }
    setStatus(reward.feedbackKey, { tickets: reward.tickets });
  } else {
    (result.missImpactPositions ?? []).forEach(({ prizeId, position }) => {
      const impactedPrize = prizes.find((prize) => prize.id === prizeId);
      if (impactedPrize) syncPrizeBoardState(impactedPrize, position);
    });
    setStatus(reward.feedbackKey, { tickets: reward.tickets });
  }

  state.coinInserted = false;
  state.busy = false;
  renderPrizes();
  syncState();
}

function hasAvailablePrize() {
  return prizes.some((prize) => !prize.caught);
}

function getOutcome(result) {
  if (result.success) return "win";
  if (result.dropped && result.dropStage === "lift") return "lift_drop";
  if (result.dropped && result.dropStage === "carry") return "carry_drop";
  return "miss";
}

function syncPrizeBoardState(prize, boardState) {
  prize.position = {
    x: clamp(boardState.x, PLAY_AREA.minX, PLAY_AREA.maxX),
    y: clamp(boardState.y, PLAY_AREA.minY, PLAY_AREA.maxY),
  };
  prize.stackLayer = boardState.stackLayer ?? prize.stackLayer ?? 0;
  prize.compression = boardState.compression ?? prize.compression ?? 0;
  prize.pileHeight = boardState.pileHeight ?? prize.pileHeight ?? prize.stackLayer ?? 0;
  prize.restingTilt = boardState.restingTilt ?? prize.restingTilt ?? { x: 0, y: 0, z: 0 };
  prize.floatAmount = boardState.floatAmount ?? prize.floatAmount ?? 0.012;
  scene.updatePrizePosition(prize.id, prize);
}

function setStatus(key, params) {
  state.status = { key, params: params ?? {} };
  renderStatus();
}

function renderStatus() {
  const { key, params } = state.status;
  nodes.roundStatus.dataset.i18n = key;
  nodes.roundStatus.textContent = translator.t(key, params);
}
