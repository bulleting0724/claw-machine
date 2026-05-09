import { createTranslator, languages } from "./i18n.js";
import { SceneAdapter } from "./scene-adapter.js";
import { prizeTypes } from "./assets/prize-definitions.js";
import { collectionGoals } from "./core/collection-goals.js";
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
import { calculateRoundReward, getCollectionGoalProgress } from "./core/reward-rules.js";

const prizes = createPrizePool({
  count: PRIZE_COUNT,
  prizeTypes,
  playArea: PLAY_AREA,
  stackLayers: PRIZE_STACK_LAYERS,
});

const HOLD_MOVE_START_DELAY = 170;
const HOLD_MOVE_INTERVAL = 85;

const state = {
  balance: 30,
  claw: { x: 50, y: 38 },
  busy: false,
  language: localStorage.getItem("claw-arena-language") || "zh-CN",
  points: 0,
  collection: new Map(),
  machineState: createInitialMachineState(),
  status: { key: "status.ready", params: {} },
};

const heldMove = {
  button: null,
  direction: null,
  pointerId: null,
  delayId: null,
  intervalId: null,
};

const translator = createTranslator(state.language);

const nodes = {
  languageSelect: document.querySelector("#languageSelect"),
  balanceValue: document.querySelector("#balanceValue"),
  rechargeButton: document.querySelector("#rechargeButton"),
  pointsValue: document.querySelector("#pointsValue"),
  roundStatus: document.querySelector("#roundStatus"),
  selectedPrice: document.querySelector("#selectedPrice"),
  collectionSummary: document.querySelector("#collectionSummary"),
  collectionButton: document.querySelector("#collectionButton"),
  collectionModal: document.querySelector("#collectionModal"),
  collectionList: document.querySelector("#collectionList"),
  collectionGoals: document.querySelector("#collectionGoals"),
  winModal: document.querySelector("#winModal"),
  winPrizeIcon: document.querySelector("#winPrizeIcon"),
  winPrizeName: document.querySelector("#winPrizeName"),
  winPrizeRarity: document.querySelector("#winPrizeRarity"),
  winGoalProgress: document.querySelector("#winGoalProgress"),
  winPoints: document.querySelector("#winPoints"),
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
  renderCollectionSummary();
  bindEvents();
  syncText();
  syncState();
}

function bindEvents() {
  nodes.languageSelect.addEventListener("change", (event) => {
    state.language = event.target.value;
    localStorage.setItem("claw-arena-language", state.language);
    translator.setLanguage(state.language);
    syncText();
    renderCollectionSummary();
    syncState();
  });

  nodes.rechargeButton.addEventListener("click", () => recharge(30));

  document.querySelectorAll(".pack-button").forEach((button) => {
    button.addEventListener("click", () => recharge(Number(button.dataset.pack)));
  });

  nodes.collectionButton.addEventListener("click", openCollectionModal);
  nodes.grabButton.addEventListener("click", grab);

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.dataset.closeModal));
  });

  document.querySelectorAll("[data-move]").forEach((button) => {
    bindMoveButton(button);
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
      Escape: "close",
    };
    const action = keyMap[event.code];
    if (!action) return;
    event.preventDefault();
    if (action === "grab") grab();
    else if (action === "close") closeAllModals();
    else moveClaw(action);
  });

  window.addEventListener("blur", () => stopHeldMove());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopHeldMove();
  });
}

function bindMoveButton(button) {
  button.addEventListener("pointerdown", (event) => startHeldMove(event, button));
  button.addEventListener("pointerup", stopHeldMove);
  button.addEventListener("pointercancel", stopHeldMove);
  button.addEventListener("lostpointercapture", stopHeldMove);
  button.addEventListener("click", (event) => {
    if (event.detail === 0) moveClaw(button.dataset.move);
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}

function startHeldMove(event, button) {
  if (event.button !== undefined && event.button !== 0) return;

  event.preventDefault();
  stopHeldMove();

  const direction = button.dataset.move;
  button.setPointerCapture?.(event.pointerId);
  button.classList.add("is-pressing");

  heldMove.button = button;
  heldMove.direction = direction;
  heldMove.pointerId = event.pointerId;

  if (!moveClaw(direction)) {
    stopHeldMove();
    return;
  }

  heldMove.delayId = window.setTimeout(() => {
    heldMove.delayId = null;
    heldMove.intervalId = window.setInterval(() => {
      if (!heldMove.direction || !moveClaw(heldMove.direction)) {
        stopHeldMove();
      }
    }, HOLD_MOVE_INTERVAL);
  }, HOLD_MOVE_START_DELAY);
}

function stopHeldMove(event) {
  if (event && heldMove.pointerId !== null && event.pointerId !== heldMove.pointerId) return;

  if (event) event.preventDefault();
  if (heldMove.delayId) window.clearTimeout(heldMove.delayId);
  if (heldMove.intervalId) window.clearInterval(heldMove.intervalId);
  heldMove.button?.classList.remove("is-pressing");
  if (
    heldMove.button &&
    heldMove.pointerId !== null &&
    heldMove.button.hasPointerCapture?.(heldMove.pointerId)
  ) {
    heldMove.button.releasePointerCapture?.(heldMove.pointerId);
  }

  heldMove.button = null;
  heldMove.direction = null;
  heldMove.pointerId = null;
  heldMove.delayId = null;
  heldMove.intervalId = null;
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

function renderCollectionSummary() {
  nodes.collectionSummary.innerHTML = "";
  const progress = getCollectionGoalProgress(state.collection, collectionGoals);
  progress.slice(0, 2).forEach((goal) => {
    nodes.collectionSummary.append(createGoalCard(goal));
  });
}

function renderCollectionModal() {
  nodes.collectionList.innerHTML = "";
  const caughtTypes = prizeTypes.filter((type) => getCollectionCount(type.kind) > 0);
  if (caughtTypes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "collection-empty";
    empty.textContent = translator.t("collection.empty");
    nodes.collectionList.append(empty);
  } else {
    caughtTypes.forEach((type) => {
      const card = document.createElement("div");
      card.className = "collection-card";
      card.innerHTML = `
        <span class="collection-icon">${type.icon}</span>
        <span class="collection-meta">
          <strong>${translator.t(type.nameKey)}</strong>
          <small>${translator.t(type.rarityKey)}</small>
        </span>
        <span class="collection-count">x${getCollectionCount(type.kind)}</span>
      `;
      nodes.collectionList.append(card);
    });
  }

  nodes.collectionGoals.innerHTML = "";
  getCollectionGoalProgress(state.collection, collectionGoals).forEach((goal) => {
    nodes.collectionGoals.append(createGoalCard(goal));
  });
}

function createGoalCard(goal) {
  const card = document.createElement("div");
  card.className = "goal-card";
  const title = translator.t(goal.titleKey);
  const reward = translator.t(goal.physicalRewardKey);
  const stateKey = goal.completed ? "collection.goalComplete" : "collection.goalIncomplete";
  card.innerHTML = `
    <span class="goal-meta">
      <strong>${translator.t("collection.goalProgress", {
        title,
        current: goal.current,
        required: goal.required,
      })}</strong>
      <small>${translator.t(stateKey, { reward })}</small>
    </span>
    <span class="goal-state">${goal.completed ? "✓" : `${goal.current}/${goal.required}`}</span>
  `;
  return card;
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
  const target = getNearestAvailablePrize(prizes, state.claw);
  nodes.balanceValue.textContent = state.balance;
  if (nodes.pointsValue) nodes.pointsValue.textContent = state.points;
  nodes.selectedPrice.textContent = `${PLAY_COST} ${translator.t("wallet.coins")}`;
  nodes.grabButton.disabled = state.busy || !hasAvailablePrize();
  scene.setSelectedPrize(target?.id ?? null);
  scene.setClawPosition(state.claw);
}

function recharge(amount) {
  state.balance += amount;
  setStatus("status.ready");
  syncState();
}

function moveClaw(direction) {
  if (state.busy) {
    return false;
  }

  if (!hasAvailablePrize()) {
    setStatus("status.empty");
    return false;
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
  return true;
}

async function grab() {
  if (state.busy) return;

  if (!hasAvailablePrize()) {
    setStatus("status.empty");
    return;
  }

  if (state.balance < PLAY_COST) {
    setStatus("status.needCoins");
    syncState();
    return;
  }

  state.balance -= PLAY_COST;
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
    collectionGoals,
    config: REWARD_CONFIG,
  });

  state.points += reward.points;
  state.balance += reward.coinDelta;
  state.machineState = updateMachineStateAfterRound(state.machineState, outcome, PROBABILITY_CONFIG);

  if (result.success) {
    if (target) {
      target.caught = true;
      addPrizeToCollection(target.kind);
    }
    setStatus(reward.feedbackKey, {
      prize: target ? translator.t(target.nameKey) : "",
      points: reward.points,
    });
    if (target && reward.presentation.mode === "win_modal") {
      showWinModal(target, reward);
    }
  } else if (result.dropped) {
    if (target && result.dropPosition) {
      syncPrizeBoardState(target, result.dropPosition);
    }
    (result.dropImpactPositions ?? []).forEach(({ prizeId, position }) => {
      const impactedPrize = prizes.find((prize) => prize.id === prizeId);
      if (impactedPrize) syncPrizeBoardState(impactedPrize, position);
    });
    setStatus(reward.feedbackKey, { points: reward.points });
  } else {
    (result.missImpactPositions ?? []).forEach(({ prizeId, position }) => {
      const impactedPrize = prizes.find((prize) => prize.id === prizeId);
      if (impactedPrize) syncPrizeBoardState(impactedPrize, position);
    });
    setStatus(reward.feedbackKey, { points: reward.points });
  }

  state.busy = false;
  renderCollectionSummary();
  syncState();
}

function showWinModal(prize, reward) {
  const goal = reward.collectionDelta?.goalProgress ?? null;
  nodes.winPrizeIcon.textContent = prize.icon;
  nodes.winPrizeIcon.style.background = `linear-gradient(135deg, ${prize.color}, rgba(255,255,255,0.1))`;
  nodes.winPrizeName.textContent = translator.t(prize.nameKey);
  nodes.winPrizeRarity.textContent = translator.t(prize.rarityKey);
  nodes.winGoalProgress.textContent = goal
    ? translator.t("collection.goalProgress", {
      title: translator.t(goal.titleKey),
      current: goal.current,
      required: goal.required,
    })
    : "";
  nodes.winPoints.textContent = translator.t(reward.feedbackKey, {
    prize: translator.t(prize.nameKey),
    points: reward.points,
  });
  openModal("win");
}

function openCollectionModal() {
  renderCollectionModal();
  openModal("collection");
}

function openModal(name) {
  const modal = name === "win" ? nodes.winModal : nodes.collectionModal;
  modal.classList.remove("hidden");
}

function closeModal(name) {
  const modal = name === "win" ? nodes.winModal : nodes.collectionModal;
  modal.classList.add("hidden");
}

function closeAllModals() {
  nodes.winModal.classList.add("hidden");
  nodes.collectionModal.classList.add("hidden");
}

function addPrizeToCollection(kind) {
  state.collection.set(kind, getCollectionCount(kind) + 1);
}

function getCollectionCount(kind) {
  return state.collection.get(kind) ?? 0;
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
