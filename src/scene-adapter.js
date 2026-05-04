import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  cabinetDefinition,
  clawDefinition,
  exitDefinition,
  physicsTuning,
  softPileDefinition,
} from "./assets/machine-definitions.js";
import { materialTokens } from "./assets/material-tokens.js";
import { PLAY_AREA } from "./core/game-config.js";

const CABINET_WIDTH = cabinetDefinition.width;
const CABINET_DEPTH = cabinetDefinition.depth;
const CABINET_HEIGHT = cabinetDefinition.height;
const FLOOR_Y = cabinetDefinition.floorY;
const BOARD_X_HALF = CABINET_WIDTH * cabinetDefinition.boardMapping.xHalfRatio;
const BOARD_Z_HALF = CABINET_DEPTH * cabinetDefinition.boardMapping.zHalfRatio;
const CLAW_ANCHOR_Y = clawDefinition.anchorY;
const CLAW_HOME_Y = clawDefinition.homeY;
const CLAW_DROP_Y = clawDefinition.dropY;
const EXIT_POSITION = new THREE.Vector3(-CABINET_WIDTH * 0.35, CLAW_HOME_Y, CABINET_DEPTH * 0.36);
EXIT_POSITION.set(CABINET_WIDTH * exitDefinition.xRatio, CLAW_HOME_Y, CABINET_DEPTH * exitDefinition.zRatio);
const EXIT_DROP_Y = FLOOR_Y + exitDefinition.dropYOffset;

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

export class SceneAdapter {
  constructor({ root, prizeFloor, clawRig, clawHead }) {
    this.root = root;
    this.prizeFloor = prizeFloor;
    this.clawRig = clawRig;
    this.clawHead = clawHead;
    this.prizeGroups = new Map();
    this.prizeNodes = new Map();
    this.selectedPrizeId = null;
    this.currentClawPosition = { x: 50, y: 38 };
    this.cameraMode = "front";
    this.clock = new THREE.Clock();
    this.tmpVector = new THREE.Vector3();
    this.clawGoal = new THREE.Vector3();
    this.clawVelocity = new THREE.Vector3();
    this.clawBoardPosition = { x: 50, y: 38 };
    this.isGrabbing = false;

    this.createRenderer();
    this.createScene();
    this.createControls();
    this.createCabinet();
    this.createExit();
    this.createClaw();
    this.bindResize();
    this.animate();

    this.prizeFloor.hidden = true;
    this.clawRig.hidden = true;
  }

  mountPrizes(prizes) {
    this.prizeGroups.forEach((group) => this.scene.remove(group));
    this.prizeGroups.clear();
    this.prizeNodes.clear();
    this.prizes = prizes;

    prizes.forEach((prize) => {
      const group = this.createPrize(prize);
      group.position.copy(this.positionToWorld(prize.position, prize));
      group.userData.home = group.position.clone();
      group.userData.baseY = group.position.y;
      group.userData.stackLayer = prize.stackLayer ?? 0;
      group.userData.compression = prize.compression ?? 0;
      this.scene.add(group);
      this.prizeGroups.set(prize.id, group);
      this.prizeNodes.set(prize.id, group);
    });

    this.setSelectedPrize(this.selectedPrizeId);
  }

  setSelectedPrize(prizeId) {
    this.selectedPrizeId = prizeId;
    this.prizeGroups.forEach((group, id) => {
      const selected = id === prizeId;
      if (group.userData.caught) return;
      group.traverse((child) => {
        if (!child.material) return;
        child.material.emissive?.set(selected ? 0x193d4a : 0x000000);
        child.material.emissiveIntensity = selected ? 0.6 : 0;
      });
      group.scale.setScalar(selected ? 1.08 : 1);
    });
  }

  setClawPosition(position) {
    this.currentClawPosition = position;
    const target = this.positionToWorld(position);
    this.clawGoal.set(target.x, CLAW_HOME_Y, target.z);
  }

  updatePrizePosition(prizeId, prizeData) {
    const prize = this.prizeGroups.get(prizeId);
    if (!prize) return;

    const world = this.boardToWorldPosition(prizeData.position, prizeData);
    prize.position.copy(world);
    prize.userData.home = world.clone();
    prize.userData.baseY = world.y;
    prize.userData.stackLayer = prizeData.stackLayer ?? 0;
    prize.userData.compression = prizeData.compression ?? 0;
  }

  setCamera(camera) {
    this.cameraMode = camera;
    this.root.classList.toggle("camera-front", camera === "front");
    this.root.classList.toggle("camera-top", camera === "top");
    this.applyCamera(true);
  }

  async playGrab({ pickPrize, shouldDropOnLift, shouldDropPrize }) {
    const dropWorld = this.clawTarget.position.clone();
    this.isGrabbing = true;
    this.clawVelocity.set(0, 0, 0);

    await this.tween(1080, (t) => {
      const eased = easeInOut(t);
      this.clawTarget.position.y = THREE.MathUtils.lerp(CLAW_HOME_Y, CLAW_DROP_Y, eased);
      this.applyGrabSway(t, 0.24);
      this.updateGrabRig();
    });

    this.setClawOpen(false);
    await wait(240);

    const closePosition = this.worldToBoardPosition(this.clawTarget.position);
    const prizeId = pickPrize?.(closePosition);
    const success = Boolean(prizeId);
    const prize = this.prizeGroups.get(prizeId);
    const liftDropped = success && Boolean(shouldDropOnLift?.({ prizeId, closePosition }));
    const carryDropped = success && !liftDropped && Boolean(shouldDropPrize?.({ prizeId, closePosition }));
    const dropped = liftDropped || carryDropped;

    let prizeStart = null;

    if (success && prize) {
      prizeStart = prize.position.clone();
      prize.userData.caught = true;
    }

    const liftDropAt = 0.28 + Math.random() * 0.44;
    let liftHasDropped = false;

    await this.tween(1080, (t) => {
      const eased = easeInOut(t);
      this.clawTarget.position.y = THREE.MathUtils.lerp(CLAW_DROP_Y, CLAW_HOME_Y, eased);
      this.applyGrabSway(t, success ? 0.34 : 0.2);
      this.updateGrabRig();
      if (success && prize) {
        if (liftDropped && t >= liftDropAt) {
          liftHasDropped = true;
        }

        if (liftHasDropped) {
          if (!prize.userData.dropStarted) {
            prize.userData.dropStarted = true;
            prize.userData.dropPromise = this.playPrizeDrop(prize, FLOOR_Y + 0.52);
          }
        } else {
          const hangOffset = 0.74 + Math.sin(t * Math.PI * 5) * 0.05;
          const easedPull = easeInOut(t);
          const target = this.getPrizeHangPosition(hangOffset);
          prize.position.lerpVectors(prizeStart, target, easedPull);
          prize.rotation.x = THREE.MathUtils.lerp(0, this.clawTarget.rotation.x * 0.55, easedPull);
          prize.rotation.z = THREE.MathUtils.lerp(0, this.clawTarget.rotation.z * 0.55, easedPull);
        }
      }
    });

    if (liftDropped && prize) {
      await prize.userData.dropPromise;
      prize.userData.dropStarted = false;
      prize.userData.dropPromise = null;
      prize.userData.caught = false;
      this.clampPrizeToPlayArea(prize);
      prize.scale.setScalar(1);
    } else if (success && prize) {
      const start = this.clawTarget.position.clone();
      const dropAt = 0.35 + Math.random() * 0.32;
      let hasDropped = false;

      await this.tween(1480, async (t) => {
        const eased = easeInOut(t);
        this.clawTarget.position.lerpVectors(start, EXIT_POSITION, eased);
        this.applyGrabSway(t, 0.48);
        this.updateGrabRig();

        if (carryDropped && t >= dropAt) {
          hasDropped = true;
        }

        if (hasDropped) {
          if (!prize.userData.dropStarted) {
            prize.userData.dropStarted = true;
            prize.userData.dropPromise = this.playPrizeDrop(prize, FLOOR_Y + 0.52);
          }
        } else {
          this.attachPrizeToClaw(prize, 1.06 + Math.sin(t * Math.PI * 8) * 0.1);
        }
      });

      if (carryDropped) {
        await prize.userData.dropPromise;
        prize.userData.dropStarted = false;
        prize.userData.dropPromise = null;
        prize.userData.caught = false;
        this.clampPrizeToPlayArea(prize);
        prize.scale.setScalar(1);
      } else {
        this.setClawOpen(true);
        await wait(180);
        await this.playPrizeDrop(prize, EXIT_DROP_Y, {
          driftX: -0.28,
          driftZ: 0.24,
          settleScale: 0.001,
        });
        prize.visible = false;

        await this.tween(260, (t) => {
          this.applyGrabSway(t, 0.12);
          this.updateGrabRig();
        });
      }
    }

    this.setClawOpen(true);
    this.clawTarget.position.y = CLAW_HOME_Y;
    this.clawGoal.copy(this.clawTarget.position);
    this.updateGrabRig();
    this.isGrabbing = false;
    await wait(160);
    return {
      success: success && !dropped,
      prizeId,
      dropped,
      dropStage: liftDropped ? "lift" : carryDropped ? "carry" : null,
      dropPosition: dropped && prize ? this.getPrizeBoardState(prize) : null,
    };
  }

  createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = "three-canvas";
    this.root.prepend(this.renderer.domElement);
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111923);
    this.scene.fog = new THREE.Fog(0x111923, 12, 26);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    this.cameraTarget = new THREE.Vector3(0, 0.2, 0);
    this.applyCamera(false);

    const ambient = new THREE.HemisphereLight(0xb6eaff, 0x18202c, 1.7);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(-4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.scene.add(key);

    const cyan = new THREE.PointLight(0x38d6ff, 24, 11);
    cyan.position.set(-3.7, 2.4, 1.8);
    this.scene.add(cyan);

    const amber = new THREE.PointLight(0xffc857, 18, 10);
    amber.position.set(3.6, 1.8, -2.2);
    this.scene.add(amber);
  }

  createControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 17;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.target.copy(this.cameraTarget);
    this.controls.update();
  }

  createCabinet() {
    const frameMaterial = createStandardMaterial(materialTokens.cabinetFrame);
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      ...materialTokens.glass,
      side: THREE.DoubleSide,
    });

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(CABINET_WIDTH, 0.18, CABINET_DEPTH),
      createStandardMaterial(materialTokens.cabinetFloor),
    );
    floor.position.y = FLOOR_Y;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(CABINET_WIDTH, CABINET_HEIGHT, 0.16),
      createStandardMaterial(materialTokens.cabinetBack),
    );
    back.position.set(0, 0.95, -CABINET_DEPTH / 2);
    back.receiveShadow = true;
    this.scene.add(back);

    const railGeometry = new THREE.BoxGeometry(0.22, CABINET_HEIGHT, 0.22);
    [
      [-CABINET_WIDTH / 2, 0, -CABINET_DEPTH / 2],
      [CABINET_WIDTH / 2, 0, -CABINET_DEPTH / 2],
      [-CABINET_WIDTH / 2, 0, CABINET_DEPTH / 2],
      [CABINET_WIDTH / 2, 0, CABINET_DEPTH / 2],
    ].forEach(([x, y, z]) => {
      const post = new THREE.Mesh(railGeometry, frameMaterial);
      post.position.set(x, y + 1.05, z);
      post.castShadow = true;
      this.scene.add(post);
    });

    this.addBeam(0, 4.45, -CABINET_DEPTH / 2, CABINET_WIDTH + 0.25, 0.24, 0.28, frameMaterial);
    this.addBeam(0, 4.45, CABINET_DEPTH / 2, CABINET_WIDTH + 0.25, 0.24, 0.28, frameMaterial);
    this.addBeam(-CABINET_WIDTH / 2, 4.45, 0, 0.28, 0.24, CABINET_DEPTH + 0.25, frameMaterial);
    this.addBeam(CABINET_WIDTH / 2, 4.45, 0, 0.28, 0.24, CABINET_DEPTH + 0.25, frameMaterial);

    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(CABINET_WIDTH, CABINET_HEIGHT), glassMaterial);
    frontGlass.position.set(0, 1.05, CABINET_DEPTH / 2 + 0.02);
    this.scene.add(frontGlass);

    const sideGlass = new THREE.PlaneGeometry(CABINET_DEPTH, CABINET_HEIGHT);
    [-1, 1].forEach((side) => {
      const glass = new THREE.Mesh(sideGlass, glassMaterial);
      glass.position.set((CABINET_WIDTH / 2 + 0.02) * side, 1.05, 0);
      glass.rotation.y = Math.PI / 2;
      this.scene.add(glass);
    });

    this.crossRail = new THREE.Group();
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(CABINET_WIDTH * 0.72, 0.13, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xb9c6d5, metalness: 0.55, roughness: 0.26 }),
    );
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.13, CABINET_DEPTH * 0.65),
      cross.material,
    );
    this.crossRail.add(cross, runner);
    this.crossRail.position.y = 3.35;
    this.scene.add(this.crossRail);
  }

  createExit() {
    const baseMaterial = createStandardMaterial(materialTokens.exitBase);
    const trimMaterial = createStandardMaterial(materialTokens.exitTrim);

    const chute = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.2, 1.05), baseMaterial);
    chute.position.set(EXIT_POSITION.x, FLOOR_Y + 0.02, EXIT_POSITION.z);
    chute.receiveShadow = true;
    this.scene.add(chute);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 10, 36), trimMaterial);
    rim.position.set(EXIT_POSITION.x, FLOOR_Y + 0.19, EXIT_POSITION.z);
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.72;
    rim.castShadow = true;
    this.scene.add(rim);

    const marker = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.08), trimMaterial);
    marker.position.set(EXIT_POSITION.x, FLOOR_Y + 0.34, EXIT_POSITION.z - 0.62);
    marker.castShadow = true;
    this.scene.add(marker);
  }

  createClaw() {
    this.clawTarget = new THREE.Group();
    this.scene.add(this.clawTarget);

    this.cable = new THREE.Mesh(
      new THREE.CylinderGeometry(clawDefinition.cableRadiusTop, clawDefinition.cableRadiusBottom, 1, 18),
      createStandardMaterial(materialTokens.cable),
    );
    this.cable.castShadow = true;
    this.scene.add(this.cable);

    const headMaterial = createStandardMaterial(materialTokens.metalLight);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 32, 18),
      headMaterial,
    );
    head.position.y = 0.62;
    head.scale.set(1, 0.72, 1);
    head.castShadow = true;
    this.clawTarget.add(head);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.045, 12, 32),
      headMaterial,
    );
    collar.position.y = 0.37;
    collar.rotation.x = Math.PI / 2;
    collar.castShadow = true;
    this.clawTarget.add(collar);

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.28, 0.18, 28),
      createStandardMaterial(materialTokens.metalLight),
    );
    socket.position.y = 0.22;
    socket.castShadow = true;
    this.clawTarget.add(socket);

    this.fingers = [];
    for (let i = 0; i < 3; i += 1) {
      const pivot = new THREE.Group();
      pivot.position.y = 0.32;
      pivot.rotation.y = (i / 3) * Math.PI * 2;

      const upper = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.46, 4, 12),
        headMaterial,
      );
      upper.position.set(0, -0.32, 0.31);
      upper.rotation.x = 0.82;
      upper.castShadow = true;

      const hook = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.047, 0.28, 4, 12),
        headMaterial,
      );
      hook.position.set(0, -0.74, 0.43);
      hook.rotation.x = -0.82;
      hook.castShadow = true;

      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.16, 16),
        createStandardMaterial({ color: 0xf0f6ff, metalness: 0.62, roughness: 0.2 }),
      );
      tip.position.set(0, -0.91, 0.31);
      tip.rotation.x = Math.PI;
      tip.castShadow = true;

      pivot.add(upper, hook, tip);
      this.clawTarget.add(pivot);
      this.fingers.push(pivot);
    }

    this.setClawPosition(this.currentClawPosition);
    this.clawTarget.position.copy(this.clawGoal);
    this.updateRailPosition(this.clawGoal.x, this.clawGoal.z);
    this.updateCable();
    this.setClawOpen(true);
  }

  createPrize(prize) {
    const color = new THREE.Color(prize.color);
    const bodyMaterial = createStandardMaterial({
      color,
      roughness: 0.62,
      metalness: 0.04,
    });
    const accentMaterial = createStandardMaterial(materialTokens.plushAccent);
    const darkMaterial = createStandardMaterial(materialTokens.plushDark);
    const group = new THREE.Group();

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 24), bodyMaterial);
    const size = prize.size ?? 1;
    const compression = Math.min(prize.compression ?? 0, softPileDefinition.maxCompression);
    body.scale.set(size * (1 + compression * 0.45), size * (1.08 - compression), size * (0.92 + compression * 0.3));
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    if (prize.shape === "bunny") {
      this.addEar(group, -0.22, bodyMaterial);
      this.addEar(group, 0.22, bodyMaterial);
    } else if (prize.shape === "dino") {
      [-0.25, 0, 0.25].forEach((x) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 4), accentMaterial);
        spike.position.set(x, 0.57, -0.12);
        spike.rotation.x = -0.4;
        spike.castShadow = true;
        group.add(spike);
      });
    } else if (prize.shape === "bear" || prize.shape === "cat") {
      this.addRoundEar(group, -0.34, bodyMaterial);
      this.addRoundEar(group, 0.34, bodyMaterial);
    }

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), accentMaterial);
    belly.position.set(0, -0.1, 0.36);
    belly.scale.set(1.1, 0.85, 0.35);
    group.add(belly);

    [-0.15, 0.15].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), darkMaterial);
      eye.position.set(x, 0.18, 0.42);
      group.add(eye);
    });

    group.position.y = this.getPrizeFloorY(prize);
    return group;
  }

  addEar(group, x, material) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.48, 8, 14), material);
    ear.position.set(x, 0.64, 0.02);
    ear.rotation.z = x > 0 ? -0.28 : 0.28;
    ear.castShadow = true;
    group.add(ear);
  }

  addRoundEar(group, x, material) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), material);
    ear.position.set(x, 0.42, 0.02);
    ear.castShadow = true;
    group.add(ear);
  }

  addBeam(x, y, z, width, height, depth, material) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    beam.position.set(x, y, z);
    beam.castShadow = true;
    this.scene.add(beam);
  }

  positionToWorld(position, prizeData = null) {
    return this.tmpVector.set(
      THREE.MathUtils.mapLinear(position.x, 0, 100, -BOARD_X_HALF, BOARD_X_HALF),
      prizeData ? this.getPrizeFloorY(prizeData) : FLOOR_Y + 0.52,
      THREE.MathUtils.mapLinear(position.y, 0, 100, -BOARD_Z_HALF, BOARD_Z_HALF),
    ).clone();
  }

  worldToBoardPosition(world) {
    return {
      x: THREE.MathUtils.mapLinear(world.x, -BOARD_X_HALF, BOARD_X_HALF, 0, 100),
      y: THREE.MathUtils.mapLinear(world.z, -BOARD_Z_HALF, BOARD_Z_HALF, 0, 100),
    };
  }

  boardToWorldPosition(position, prizeData = null) {
    return new THREE.Vector3(
      THREE.MathUtils.mapLinear(position.x, 0, 100, -BOARD_X_HALF, BOARD_X_HALF),
      prizeData ? this.getPrizeFloorY(prizeData) : FLOOR_Y + 0.52,
      THREE.MathUtils.mapLinear(position.y, 0, 100, -BOARD_Z_HALF, BOARD_Z_HALF),
    );
  }

  getPrizeFloorY(prizeData) {
    const stackLayer = prizeData.stackLayer ?? 0;
    const compression = Math.min(prizeData.compression ?? 0, softPileDefinition.maxCompression);
    return FLOOR_Y + 0.52 + stackLayer * softPileDefinition.layerHeight - compression;
  }

  clampPrizeToPlayArea(prize) {
    const board = this.worldToBoardPosition(prize.position);
    const clamped = {
      x: clamp(board.x, PLAY_AREA.minX, PLAY_AREA.maxX),
      y: clamp(board.y, PLAY_AREA.minY, PLAY_AREA.maxY),
    };
    prize.userData.stackLayer = 0;
    prize.userData.compression = 0.05;
    const world = this.boardToWorldPosition(clamped, prize.userData);
    prize.position.x = world.x;
    prize.position.z = world.z;
    prize.position.y = world.y;
    prize.userData.baseY = world.y;
  }

  getPrizeBoardState(prize) {
    const position = this.worldToBoardPosition(prize.position);
    return {
      x: position.x,
      y: position.y,
      stackLayer: prize.userData.stackLayer ?? 0,
      compression: prize.userData.compression ?? 0,
    };
  }

  updateRailPosition(x, z) {
    this.crossRail.position.x = x;
    this.crossRail.children[1].position.z = z - this.crossRail.position.z;
  }

  updateCable() {
    const lowerY = this.clawTarget.position.y + 0.78;
    const length = Math.max(0.25, CLAW_ANCHOR_Y - lowerY);
    this.cable.scale.y = length;
    this.cable.position.set(this.clawTarget.position.x, lowerY + length * 0.5, this.clawTarget.position.z);
  }

  updateGrabRig() {
    this.updateRailPosition(this.clawTarget.position.x, this.clawTarget.position.z);
    this.updateCable();
    this.clawBoardPosition = this.worldToBoardPosition(this.clawTarget.position);
  }

  attachPrizeToClaw(prize, hangOffset) {
    prize.position.copy(this.getPrizeHangPosition(hangOffset));
    prize.rotation.x = this.clawTarget.rotation.x * 0.55;
    prize.rotation.z = this.clawTarget.rotation.z * 0.55;
  }

  getPrizeHangPosition(hangOffset) {
    return new THREE.Vector3(
      this.clawTarget.position.x + Math.sin(performance.now() * 0.012) * 0.06,
      this.clawTarget.position.y - hangOffset,
      this.clawTarget.position.z + Math.cos(performance.now() * 0.01) * 0.06,
    );
  }

  playPrizeDrop(prize, floorY, options = {}) {
    const start = prize.position.clone();
    const velocity = new THREE.Vector3(options.driftX ?? 0.16, 0, options.driftZ ?? -0.08);
    const gravity = physicsTuning.dropGravity;
    const bounce = physicsTuning.dropBounce;
    let elapsed = 0;
    let bounces = 0;

    return new Promise((resolve) => {
      const tick = () => {
        const dt = 1 / 60;
        elapsed += dt;
        velocity.y -= gravity * dt;

        prize.position.x += velocity.x * dt;
        prize.position.y += velocity.y * dt;
        prize.position.z += velocity.z * dt;
        prize.rotation.x += (0.12 + Math.abs(velocity.y) * 0.01);
        prize.rotation.z += 0.08;

        if (prize.position.y <= floorY) {
          prize.position.y = floorY;
          velocity.y = Math.abs(velocity.y) * bounce;
          velocity.x *= 0.62;
          velocity.z *= 0.62;
          bounces += 1;
        }

        if (options.settleScale) {
          prize.scale.setScalar(THREE.MathUtils.lerp(1.08, options.settleScale, Math.min(1, elapsed / 0.95)));
        }

        const settled = bounces >= 2 && Math.abs(velocity.y) < 0.9;
        if (settled || elapsed > 1.55) {
          prize.position.y = floorY;
          resolve();
          return;
        }

        window.requestAnimationFrame(tick);
      };

      prize.position.copy(start);
      window.requestAnimationFrame(tick);
    });
  }

  setClawOpen(open) {
    const spread = open ? clawDefinition.openSpread : clawDefinition.closedSpread;
    this.fingers.forEach((finger, index) => {
      finger.rotation.x = spread;
      finger.rotation.z = index === 2 ? -spread * 0.35 : spread * 0.35;
    });
  }

  applyGrabSway(t, amount) {
    const swing = Math.sin(t * Math.PI * 5) * amount;
    const secondary = Math.sin(t * Math.PI * 9 + 0.8) * amount * 0.38;
    this.clawTarget.rotation.x = swing;
    this.clawTarget.rotation.z = secondary;
    this.clawTarget.rotation.y = Math.sin(t * Math.PI * 6) * amount * 0.18;
  }

  updateClawPhysics(delta) {
    if (this.isGrabbing) return;

    const stiffness = physicsTuning.clawSpringStiffness;
    const damping = physicsTuning.clawSpringDamping;
    const accelerationX = (this.clawGoal.x - this.clawTarget.position.x) * stiffness - this.clawVelocity.x * damping;
    const accelerationZ = (this.clawGoal.z - this.clawTarget.position.z) * stiffness - this.clawVelocity.z * damping;

    this.clawVelocity.x += accelerationX * delta;
    this.clawVelocity.z += accelerationZ * delta;
    this.clawTarget.position.x += this.clawVelocity.x * delta;
    this.clawTarget.position.z += this.clawVelocity.z * delta;
    this.clawTarget.position.y = CLAW_HOME_Y;

    const speed = Math.hypot(this.clawVelocity.x, this.clawVelocity.z);
    const swayX = THREE.MathUtils.clamp(-this.clawVelocity.z * 0.18, -0.58, 0.58);
    const swayZ = THREE.MathUtils.clamp(this.clawVelocity.x * 0.18, -0.58, 0.58);
    const tremble = Math.sin(performance.now() * 0.03) * Math.min(speed * 0.035, 0.16);

    this.clawTarget.rotation.x = THREE.MathUtils.lerp(this.clawTarget.rotation.x, swayX + tremble, 0.22);
    this.clawTarget.rotation.z = THREE.MathUtils.lerp(this.clawTarget.rotation.z, swayZ - tremble, 0.22);
    this.clawTarget.rotation.y = Math.sin(performance.now() * 0.0012) * 0.03;

    this.crossRail.position.x = this.clawTarget.position.x;
    this.crossRail.children[1].position.z = this.clawTarget.position.z - this.crossRail.position.z;
    this.updateCable();
    this.clawBoardPosition = this.worldToBoardPosition(this.clawTarget.position);
  }

  applyCamera(animated) {
    const front = {
      position: new THREE.Vector3(0, 2.1, 12.4),
      target: new THREE.Vector3(0, 0.5, 0),
    };
    const top = {
      position: new THREE.Vector3(0, 10.8, 0.8),
      target: new THREE.Vector3(0, -0.5, 0),
    };
    const next = this.cameraMode === "top" ? top : front;

    if (!animated) {
      this.camera.position.copy(next.position);
      this.cameraTarget.copy(next.target);
      this.camera.lookAt(this.cameraTarget);
      this.controls?.target.copy(this.cameraTarget);
      this.controls?.update();
      return;
    }

    const startPosition = this.camera.position.clone();
    const startTarget = this.cameraTarget.clone();
    this.tween(320, (t) => {
      const eased = easeInOut(t);
      this.camera.position.lerpVectors(startPosition, next.position, eased);
      this.cameraTarget.lerpVectors(startTarget, next.target, eased);
      this.controls.target.copy(this.cameraTarget);
      this.controls.update();
    });
  }

  bindResize() {
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.root);
    this.resize();
  }

  resize() {
    const { width, height } = this.root.getBoundingClientRect();
    this.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    this.camera.aspect = Math.max(1, width) / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  animate() {
    const delta = Math.min(this.clock.getDelta(), 0.033);
    const elapsed = this.clock.getElapsedTime();
    this.prizeGroups.forEach((group, id) => {
      if (group.userData.caught) return;
      group.rotation.y = Math.sin(elapsed * 0.8 + id.length) * 0.08;
      group.position.y = group.userData.baseY + Math.sin(elapsed * 1.4 + id.length) * 0.035;
    });
    this.updateClawPhysics(delta);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = window.requestAnimationFrame(() => this.animate());
  }

  tween(duration, update) {
    const start = performance.now();
    return new Promise((resolve) => {
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        update(t);
        if (t < 1) {
          window.requestAnimationFrame(tick);
        } else {
          resolve();
        }
      };
      window.requestAnimationFrame(tick);
    });
  }
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeIn(t) {
  return t * t;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function createStandardMaterial(definition) {
  return new THREE.MeshStandardMaterial(definition);
}
