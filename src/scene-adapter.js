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
    this.clawOpenAmount = 1;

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
      group.userData.pileHeight = prize.pileHeight ?? prize.stackLayer ?? 0;
      this.applyPrizeRestingState(group, prize);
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
    prize.userData.pileHeight = prizeData.pileHeight ?? prizeData.stackLayer ?? 0;
    this.applyPrizeRestingState(prize, prizeData);
  }

  setCamera(camera) {
    this.cameraMode = camera;
    this.root.classList.toggle("camera-front", camera === "front");
    this.root.classList.toggle("camera-top", camera === "top");
    this.applyCamera(true);
  }

  async playGrab({ pickPrize, shouldDropOnLift, shouldDropPrize, getMissImpact }) {
    const dropWorld = this.clawTarget.position.clone();
    this.isGrabbing = true;
    this.clawVelocity.set(0, 0, 0);

    await this.tween(1080, (t) => {
      const eased = easeInOut(t);
      this.clawTarget.position.y = THREE.MathUtils.lerp(CLAW_HOME_Y, CLAW_DROP_Y, eased);
      this.applyGrabSway(t, 0.24);
      this.updateGrabRig();
    });

    await this.animateClawOpen(false, 360);

    const closePosition = this.worldToBoardPosition(this.clawTarget.position);
    const prizeId = pickPrize?.(closePosition);
    const success = Boolean(prizeId);
    const prize = this.prizeGroups.get(prizeId);
    const missImpact = success ? null : (getMissImpact?.({ closePosition }) ?? null);
    const liftDropped = success && Boolean(shouldDropOnLift?.({ prizeId, closePosition }));
    const carryDropped = success && !liftDropped && Boolean(shouldDropPrize?.({ prizeId, closePosition }));
    const dropped = liftDropped || carryDropped;

    let prizeStart = null;
    let missImpactPositions = [];
    let dropImpactPositions = [];

    if (success && prize) {
      prizeStart = prize.position.clone();
      prize.userData.caught = true;
      this.preparePrizeGrip(prize, closePosition);
      this.setClawHeldGrip(prize);
      this.showGripContact(prize, true);
    }

    if (!success && missImpact) {
      missImpactPositions = await this.playMissImpact(missImpact);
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
          const hangOffset = clawDefinition.liftPrizeOffsetY + Math.sin(t * Math.PI * 5) * 0.04;
          const easedPull = easeInOut(t);
          const target = this.getPrizeHangPosition(hangOffset);
          prize.position.lerpVectors(prizeStart, target, easedPull);
          this.applyHeldPrizeRotation(prize, easedPull);
          this.updateGripTethers(prize);
        }
      }
    });

    if (liftDropped && prize) {
      this.showGripContact(prize, false);
      await prize.userData.dropPromise;
      dropImpactPositions = await this.playDropImpact(prize, { strength: 0.82 });
      prize.userData.dropStarted = false;
      prize.userData.dropPromise = null;
      prize.userData.caught = false;
      prize.userData.gripProfile = null;
      this.activeGripPrize = null;
      this.clampPrizeToPlayArea(prize);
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
          this.attachPrizeToClaw(prize, clawDefinition.carryPrizeOffsetY + Math.sin(t * Math.PI * 8) * 0.055);
        }
      });

      if (carryDropped) {
        this.showGripContact(prize, false);
        await prize.userData.dropPromise;
        dropImpactPositions = await this.playDropImpact(prize, { strength: 1 });
        prize.userData.dropStarted = false;
        prize.userData.dropPromise = null;
        prize.userData.caught = false;
        prize.userData.gripProfile = null;
        this.activeGripPrize = null;
        this.clampPrizeToPlayArea(prize);
      } else {
        await this.animateClawOpen(true, 260);
        this.showGripContact(prize, false);
        await this.playPrizeDrop(prize, EXIT_DROP_Y, {
          driftX: -0.28,
          driftZ: 0.24,
          settleScale: 0.001,
        });
        prize.visible = false;
        prize.userData.gripProfile = null;
        this.activeGripPrize = null;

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
      dropImpactPositions,
      missImpactPositions,
      missImpactPosition: missImpactPositions.find((item) => item.prizeId === missImpact?.targetPrizeId)?.position ?? null,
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

    const shellMaterial = createStandardMaterial(materialTokens.clawShell);
    const headMaterial = shellMaterial;
    const edgeMaterial = createStandardMaterial(materialTokens.clawEdgeLight);
    const jointMaterial = createStandardMaterial(materialTokens.clawJointDark);
    const gripPadMaterial = createStandardMaterial(materialTokens.clawGripPad);
    this.createClawCarriage(shellMaterial, jointMaterial);

    const mast = new THREE.Group();
    mast.position.y = 0.76;
    [0, 1, 2, 3].forEach((index) => {
      const segment = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - index * 0.022, 0.22 - index * 0.02, 0.19, 28),
        index % 2 === 0 ? shellMaterial : edgeMaterial,
      );
      segment.position.y = 0.14 + index * 0.16;
      segment.castShadow = true;
      mast.add(segment);
    });
    this.clawTarget.add(mast);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 36, 20),
      headMaterial,
    );
    head.position.y = 0.55;
    head.scale.set(1, 0.52, 1);
    head.castShadow = true;
    this.clawTarget.add(head);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.038, 12, 40),
      edgeMaterial,
    );
    collar.position.y = 0.27;
    collar.rotation.x = Math.PI / 2;
    collar.castShadow = true;
    this.clawTarget.add(collar);

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.2, 32),
      headMaterial,
    );
    socket.position.y = 0.14;
    socket.castShadow = true;
    this.clawTarget.add(socket);

    this.fingers = [];
    for (let i = 0; i < 3; i += 1) {
      const fingerBase = new THREE.Group();
      fingerBase.position.y = 0.18;
      fingerBase.rotation.y = (i / 3) * Math.PI * 2;

      const hinge = new THREE.Group();
      const finger = this.createContinuousClawFinger({
        shellMaterial,
        edgeMaterial,
        jointMaterial,
        gripPadMaterial,
      });
      hinge.add(finger.group);
      fingerBase.add(hinge);
      this.clawTarget.add(fingerBase);
      fingerBase.userData.hinge = hinge;
      fingerBase.userData.pad = finger.pad;
      this.fingers.push(fingerBase);
    }

    this.setClawPosition(this.currentClawPosition);
    this.clawTarget.position.copy(this.clawGoal);
    this.updateRailPosition(this.clawGoal.x, this.clawGoal.z);
    this.updateCable();
    this.setClawOpen(true);
  }

  createContinuousClawFinger({ shellMaterial, edgeMaterial, jointMaterial, gripPadMaterial }) {
    const group = new THREE.Group();
    group.position.set(0, -0.04, 0.28);

    const rootJoint = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 12), jointMaterial);
    rootJoint.castShadow = true;
    group.add(rootJoint);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, 0.02),
      new THREE.Vector3(0, -0.4, 0.22),
      new THREE.Vector3(0, -0.78, 0.2),
      new THREE.Vector3(0, -1.03, 0.06),
    ]);
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 28, 0.04, 12, false),
      shellMaterial,
    );
    arm.castShadow = true;
    group.add(arm);

    const highlightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.035, -0.08, 0.035),
      new THREE.Vector3(0.035, -0.42, 0.23),
      new THREE.Vector3(0.035, -0.76, 0.19),
      new THREE.Vector3(0.035, -0.96, 0.08),
    ]);
    const highlight = new THREE.Mesh(
      new THREE.TubeGeometry(highlightCurve, 22, 0.012, 8, false),
      edgeMaterial,
    );
    highlight.castShadow = true;
    group.add(highlight);

    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 12), jointMaterial);
    knuckle.position.set(0, -0.68, 0.18);
    knuckle.castShadow = true;
    group.add(knuckle);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.2), gripPadMaterial);
    pad.position.set(0, -1.08, 0.02);
    pad.rotation.x = -0.28;
    pad.castShadow = true;
    group.add(pad);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 18), edgeMaterial);
    tip.position.set(0, -1.14, -0.01);
    tip.rotation.x = Math.PI;
    tip.castShadow = true;
    group.add(tip);

    return { group, pad };
  }

  createClawCarriage(shellMaterial, jointMaterial) {
    this.clawCarriage = new THREE.Group();
    this.scene.add(this.clawCarriage);

    const carriage = new THREE.Mesh(
      new THREE.BoxGeometry(
        clawDefinition.carriageWidth,
        clawDefinition.carriageHeight,
        clawDefinition.carriageDepth,
      ),
      shellMaterial,
    );
    carriage.castShadow = true;
    carriage.receiveShadow = true;
    this.clawCarriage.add(carriage);

    const underside = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.14, 28),
      jointMaterial,
    );
    underside.position.y = -clawDefinition.carriageHeight * 0.56;
    underside.castShadow = true;
    this.clawCarriage.add(underside);

    const sideCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.08, 24),
      jointMaterial,
    );
    sideCap.position.set(clawDefinition.carriageWidth * 0.51, 0.04, 0);
    sideCap.rotation.z = Math.PI / 2;
    this.clawCarriage.add(sideCap);

    [-0.28, 0.28].forEach((z) => {
      const roller = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.42, 18),
        jointMaterial,
      );
      roller.position.set(0, clawDefinition.carriageHeight * 0.45, z);
      roller.rotation.x = Math.PI / 2;
      roller.castShadow = true;
      this.clawCarriage.add(roller);
    });

    this.updateClawCarriagePosition(this.clawGoal.x, this.clawGoal.z);
  }

  createPrize(prize) {
    const color = new THREE.Color(prize.color);
    color.offsetHSL(0, 0, getPrizeColorVariant(prize.id));
    const bodyMaterial = createStandardMaterial({
      color,
      roughness: 0.62,
      metalness: 0.04,
    });
    const accentMaterial = createStandardMaterial(materialTokens.plushAccent);
    const outlineMaterial = createOutlineMaterial(materialTokens.plushBoundary);
    const contactShadowMaterial = createContactShadowMaterial({
      ...materialTokens.plushContactShadow,
      opacity: isLongPrize(prize) ? softPileDefinition.longContactShadowOpacity : softPileDefinition.contactShadowOpacity,
    });
    const darkMaterial = createStandardMaterial(materialTokens.plushDark);
    const muzzleMaterial = createStandardMaterial(materialTokens.capybaraMuzzle);
    const strapMaterial = createStandardMaterial(materialTokens.capybaraStrap);
    const packMaterial = createStandardMaterial(materialTokens.capybaraPack);
    const seamColor = color.clone().multiplyScalar(0.5).lerp(new THREE.Color(materialTokens.plushSeam.color), 0.18);
    const seamMaterial = createStandardMaterial({
      ...materialTokens.plushSeam,
      color: seamColor,
    });
    const group = new THREE.Group();
    const visualRoot = new THREE.Group();
    const visualScale = softPileDefinition.prizeVisualScale ?? 1;
    visualRoot.scale.setScalar(visualScale);
    group.add(visualRoot);
    group.userData.visualRoot = visualRoot;
    group.userData.baseScale = (prize.size ?? 1) * visualScale;

    const longPrize = isLongPrize(prize);
    const capybaraPrize = isCapybaraPrize(prize);
    const bodyGeometry = longPrize
      ? new THREE.CapsuleGeometry(0.3, 0.95, 10, 24)
      : new THREE.SphereGeometry(0.46, 32, 24);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    const bodyOutline = new THREE.Mesh(bodyGeometry, outlineMaterial);
    const size = prize.size ?? 1;
    const compression = Math.min(prize.compression ?? 0, softPileDefinition.maxCompression);
    if (longPrize) {
      body.rotation.z = Math.PI / 2;
      bodyOutline.rotation.copy(body.rotation);
      body.scale.set(size * (0.82 + compression * 0.12), size * (1.16 - compression * 0.38), size * (0.84 + compression * 0.16));
    } else if (capybaraPrize) {
      body.scale.set(size * (1.05 + compression * 0.12), size * (1.18 - compression * 0.52), size * (0.86 + compression * 0.14));
    } else {
      body.scale.set(size * (1 + compression * 0.22), size * (1.08 - compression), size * (0.92 + compression * 0.18));
    }
    bodyOutline.scale.copy(body.scale).multiplyScalar(longPrize ? softPileDefinition.longOutlineScale : softPileDefinition.outlineScale);
    bodyOutline.renderOrder = -1;
    body.castShadow = true;
    body.receiveShadow = true;
    visualRoot.add(bodyOutline);
    visualRoot.add(body);

    const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), contactShadowMaterial);
    contactShadow.position.set(0, -0.44, 0.02);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.scale.set(
      size * (longPrize ? 2.25 : capybaraPrize ? 1.35 : 1.18),
      size * (longPrize ? 0.66 : capybaraPrize ? 0.96 : 0.88),
      1,
    );
    contactShadow.renderOrder = -2;
    visualRoot.add(contactShadow);

    if (longPrize) {
      this.addLongPrizeDetails(visualRoot, prize, bodyMaterial, accentMaterial, outlineMaterial, darkMaterial, seamMaterial);
    } else if (capybaraPrize) {
      this.addCapybaraPrizeDetails(
        visualRoot,
        prize,
        bodyMaterial,
        muzzleMaterial,
        strapMaterial,
        packMaterial,
        outlineMaterial,
        darkMaterial,
        seamMaterial,
      );
    } else if (prize.shape === "bunny") {
      this.addEar(visualRoot, -0.22, bodyMaterial, outlineMaterial);
      this.addEar(visualRoot, 0.22, bodyMaterial, outlineMaterial);
    } else if (prize.shape === "dino") {
      [-0.25, 0, 0.25].forEach((x) => {
        const spikeGeometry = new THREE.ConeGeometry(0.12, 0.32, 4);
        const spikeOutline = new THREE.Mesh(spikeGeometry, outlineMaterial);
        spikeOutline.position.set(x, 0.57, -0.12);
        spikeOutline.rotation.x = -0.4;
        spikeOutline.scale.setScalar(softPileDefinition.outlineScale);
        visualRoot.add(spikeOutline);

        const spike = new THREE.Mesh(spikeGeometry, accentMaterial);
        spike.position.set(x, 0.57, -0.12);
        spike.rotation.x = -0.4;
        spike.castShadow = true;
        visualRoot.add(spike);
      });
    } else if (prize.shape === "bear" || prize.shape === "cat") {
      this.addRoundEar(visualRoot, -0.34, bodyMaterial, outlineMaterial);
      this.addRoundEar(visualRoot, 0.34, bodyMaterial, outlineMaterial);
    }

    if (!capybaraPrize) {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), accentMaterial);
      belly.position.set(0, longPrize ? -0.02 : -0.1, 0.36);
      belly.scale.set(longPrize ? 2.2 : 1.1, longPrize ? 0.42 : 0.85, longPrize ? 0.22 : 0.35);
      visualRoot.add(belly);

      [-0.15, 0.15].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), darkMaterial);
        eye.position.set(longPrize ? 0.52 + x * 0.32 : x, longPrize ? 0.08 : 0.18, 0.42);
        visualRoot.add(eye);
      });
    }

    group.position.y = this.getPrizeFloorY(prize);
    return group;
  }

  addEar(group, x, material, outlineMaterial) {
    const geometry = new THREE.CapsuleGeometry(0.1, 0.48, 8, 14);
    const earOutline = new THREE.Mesh(geometry, outlineMaterial);
    earOutline.position.set(x, 0.64, 0.02);
    earOutline.rotation.z = x > 0 ? -0.28 : 0.28;
    earOutline.scale.setScalar(softPileDefinition.outlineScale);
    group.add(earOutline);

    const ear = new THREE.Mesh(geometry, material);
    ear.position.set(x, 0.64, 0.02);
    ear.rotation.z = x > 0 ? -0.28 : 0.28;
    ear.castShadow = true;
    group.add(ear);
  }

  addRoundEar(group, x, material, outlineMaterial) {
    const geometry = new THREE.SphereGeometry(0.16, 20, 14);
    const earOutline = new THREE.Mesh(geometry, outlineMaterial);
    earOutline.position.set(x, 0.42, 0.02);
    earOutline.scale.setScalar(softPileDefinition.outlineScale);
    group.add(earOutline);

    const ear = new THREE.Mesh(geometry, material);
    ear.position.set(x, 0.42, 0.02);
    ear.castShadow = true;
    group.add(ear);
  }

  addLongPrizeDetails(group, prize, bodyMaterial, accentMaterial, outlineMaterial, darkMaterial, seamMaterial) {
    this.addLongSeamBands(group, seamMaterial);

    const stripeGeometry = new THREE.BoxGeometry(0.055, 0.56, 0.06);
    [-0.42, 0, 0.42].forEach((x) => {
      const stripe = new THREE.Mesh(stripeGeometry, accentMaterial);
      stripe.position.set(x, 0.02, 0.455);
      stripe.rotation.z = 0.08;
      stripe.castShadow = true;
      group.add(stripe);
    });

    const endGeometry = new THREE.SphereGeometry(0.2, 18, 12);
    [-0.78, 0.78].forEach((x) => {
      const endOutline = new THREE.Mesh(endGeometry, outlineMaterial);
      endOutline.position.set(x, 0, 0.02);
      endOutline.scale.set(0.86, 1.05, 0.74).multiplyScalar(softPileDefinition.outlineScale);
      group.add(endOutline);

      const end = new THREE.Mesh(endGeometry, accentMaterial);
      end.position.set(x, 0, 0.02);
      end.scale.set(0.86, 1.05, 0.74);
      end.castShadow = true;
      group.add(end);
    });

    if (prize.shape === "long-eared") {
      this.addLongTab(group, 0.64, 0.22, bodyMaterial, outlineMaterial);
      this.addLongTab(group, 0.64, -0.22, bodyMaterial, outlineMaterial);
    } else if (prize.shape === "long-tipped") {
      this.addLongTip(group, -0.86, accentMaterial, outlineMaterial);
      this.addLongTip(group, 0.86, accentMaterial, outlineMaterial);
    } else if (prize.shape === "long-roll") {
      const star = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.06, 5), darkMaterial);
      star.position.set(0.6, 0.2, 0.46);
      star.rotation.z = Math.PI / 5;
      group.add(star);
    }
  }

  addLongSeamBands(group, seamMaterial) {
    const ringGeometry = new THREE.TorusGeometry(0.255, 0.009, 6, 36);
    [-0.54, 0.54].forEach((x) => {
      const ring = new THREE.Mesh(ringGeometry, seamMaterial);
      ring.position.set(x, 0, 0.045);
      ring.rotation.y = Math.PI / 2;
      ring.castShadow = true;
      group.add(ring);
    });

    const ridgeGeometry = new THREE.CapsuleGeometry(0.01, 1.3, 5, 12);
    const ridge = new THREE.Mesh(ridgeGeometry, seamMaterial);
    ridge.position.set(0, 0.25, 0.32);
    ridge.rotation.z = Math.PI / 2;
    ridge.castShadow = true;
    group.add(ridge);

    const undersideGeometry = new THREE.BoxGeometry(1.32, 0.025, 0.026);
    const underside = new THREE.Mesh(undersideGeometry, seamMaterial);
    underside.position.set(0, -0.28, 0.18);
    underside.castShadow = true;
    group.add(underside);
  }

  addLongTab(group, x, y, material, outlineMaterial) {
    const geometry = new THREE.CapsuleGeometry(0.055, 0.22, 6, 10);
    const tabOutline = new THREE.Mesh(geometry, outlineMaterial);
    tabOutline.position.set(x, y, 0.2);
    tabOutline.rotation.z = Math.PI / 2;
    tabOutline.scale.setScalar(softPileDefinition.outlineScale);
    group.add(tabOutline);

    const tab = new THREE.Mesh(geometry, material);
    tab.position.copy(tabOutline.position);
    tab.rotation.copy(tabOutline.rotation);
    tab.castShadow = true;
    group.add(tab);
  }

  addLongTip(group, x, material, outlineMaterial) {
    const geometry = new THREE.ConeGeometry(0.13, 0.26, 16);
    const tipOutline = new THREE.Mesh(geometry, outlineMaterial);
    tipOutline.position.set(x, 0, 0.02);
    tipOutline.rotation.z = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    tipOutline.scale.setScalar(softPileDefinition.outlineScale);
    group.add(tipOutline);

    const tip = new THREE.Mesh(geometry, material);
    tip.position.copy(tipOutline.position);
    tip.rotation.copy(tipOutline.rotation);
    tip.castShadow = true;
    group.add(tip);
  }

  addCapybaraPrizeDetails(group, prize, bodyMaterial, muzzleMaterial, strapMaterial, packMaterial, outlineMaterial, darkMaterial, seamMaterial) {
    const headGeometry = new THREE.SphereGeometry(0.3, 28, 18);
    const headOutline = new THREE.Mesh(headGeometry, outlineMaterial);
    headOutline.position.set(0, 0.16, 0.4);
    headOutline.scale.set(1.08, 0.9, 0.72).multiplyScalar(softPileDefinition.outlineScale);
    group.add(headOutline);

    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.copy(headOutline.position);
    head.scale.set(1.08, 0.9, 0.72);
    head.castShadow = true;
    group.add(head);

    const muzzleGeometry = new THREE.SphereGeometry(0.18, 24, 14);
    const muzzle = new THREE.Mesh(muzzleGeometry, muzzleMaterial);
    muzzle.position.set(0, 0.13, 0.62);
    muzzle.scale.set(1.34, 1.06, 0.42);
    muzzle.castShadow = true;
    group.add(muzzle);

    const noseLine = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.18, 0.012), darkMaterial);
    noseLine.position.set(0, 0.11, 0.706);
    group.add(noseLine);

    [-0.07, 0.07].forEach((x) => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), darkMaterial);
      nostril.position.set(x, 0.22, 0.72);
      nostril.scale.set(1, 0.65, 0.32);
      group.add(nostril);
    });

    [-0.15, 0.15].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), darkMaterial);
      eye.position.set(x, 0.31, 0.59);
      eye.scale.set(1.15, 0.65, 0.5);
      group.add(eye);
    });

    [-0.25, 0.25].forEach((x) => {
      const earOutline = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 10), outlineMaterial);
      earOutline.position.set(x, 0.48, 0.18);
      earOutline.scale.set(0.82, 1.08, 0.72).multiplyScalar(softPileDefinition.outlineScale);
      group.add(earOutline);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 10), muzzleMaterial);
      ear.position.copy(earOutline.position);
      ear.scale.set(0.82, 1.08, 0.72);
      ear.castShadow = true;
      group.add(ear);
    });

    this.addCapybaraStrap(group, strapMaterial, seamMaterial);
    if (prize.accessory === "leaf-backpack") {
      this.addCapybaraPack(group, packMaterial, outlineMaterial);
    }
    this.addCapybaraFeet(group, muzzleMaterial, outlineMaterial);
    this.addCapybaraFurLines(group, seamMaterial);
  }

  addCapybaraStrap(group, strapMaterial, seamMaterial) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 0.2, 0.42),
      new THREE.Vector3(-0.22, 0.34, 0.52),
      new THREE.Vector3(0.22, 0.18, 0.55),
      new THREE.Vector3(0.5, -0.08, 0.34),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 32, 0.035, 10, false), strapMaterial);
    strap.castShadow = true;
    group.add(strap);

    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, -0.08, 0.38),
      new THREE.Vector3(-0.16, 0.03, 0.48),
      new THREE.Vector3(0.24, -0.08, 0.5),
      new THREE.Vector3(0.48, -0.28, 0.28),
    ]);
    const lowerStrap = new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 32, 0.032, 10, false), strapMaterial);
    lowerStrap.castShadow = true;
    group.add(lowerStrap);

    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.018), seamMaterial);
    stitch.position.set(-0.08, 0.17, 0.555);
    stitch.rotation.z = -0.16;
    group.add(stitch);
  }

  addCapybaraPack(group, packMaterial, outlineMaterial) {
    const packGeometry = new THREE.SphereGeometry(0.22, 20, 14);
    const packOutline = new THREE.Mesh(packGeometry, outlineMaterial);
    packOutline.position.set(0.52, 0.02, -0.02);
    packOutline.scale.set(0.68, 1.18, 0.8).multiplyScalar(softPileDefinition.outlineScale);
    group.add(packOutline);

    const pack = new THREE.Mesh(packGeometry, packMaterial);
    pack.position.copy(packOutline.position);
    pack.scale.set(0.68, 1.18, 0.8);
    pack.castShadow = true;
    group.add(pack);

    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 18), packMaterial);
    leaf.position.set(0.48, 0.25, 0.05);
    leaf.rotation.z = -0.5;
    leaf.castShadow = true;
    group.add(leaf);
  }

  addCapybaraFeet(group, footMaterial, outlineMaterial) {
    [
      [-0.24, -0.42, 0.34],
      [0.24, -0.42, 0.34],
      [-0.28, -0.42, -0.2],
      [0.28, -0.42, -0.2],
    ].forEach(([x, y, z]) => {
      const footGeometry = new THREE.SphereGeometry(0.09, 14, 10);
      const footOutline = new THREE.Mesh(footGeometry, outlineMaterial);
      footOutline.position.set(x, y, z);
      footOutline.scale.set(1.05, 0.58, 0.78).multiplyScalar(softPileDefinition.outlineScale);
      group.add(footOutline);

      const foot = new THREE.Mesh(footGeometry, footMaterial);
      foot.position.copy(footOutline.position);
      foot.scale.set(1.05, 0.58, 0.78);
      foot.castShadow = true;
      group.add(foot);
    });
  }

  addCapybaraFurLines(group, seamMaterial) {
    [-0.22, 0, 0.22].forEach((x, index) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.18, 0.012), seamMaterial);
      line.position.set(x, 0.42 - index * 0.04, 0.25);
      line.rotation.z = 0.18 - index * 0.18;
      group.add(line);
    });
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
    const pileHeight = Number.isFinite(prizeData.pileHeight) ? prizeData.pileHeight : stackLayer;
    return FLOOR_Y + 0.52 + pileHeight * softPileDefinition.layerHeight - compression;
  }

  applyPrizeRestingState(prize, prizeData) {
    const tilt = prizeData.restingTilt ?? { x: 0, y: 0, z: 0 };
    const baseRotation = new THREE.Euler(tilt.x ?? 0, tilt.y ?? 0, tilt.z ?? 0);
    prize.userData.baseRotation = baseRotation;
    prize.userData.floatAmount = prizeData.floatAmount ?? ((prizeData.stackLayer ?? 0) > 0 ? 0.006 : 0.016);
    prize.rotation.copy(baseRotation);
  }

  clampPrizeToPlayArea(prize) {
    const board = this.worldToBoardPosition(prize.position);
    const clamped = {
      x: clamp(board.x, PLAY_AREA.minX, PLAY_AREA.maxX),
      y: clamp(board.y, PLAY_AREA.minY, PLAY_AREA.maxY),
    };
    prize.userData.stackLayer = 0;
    prize.userData.compression = Math.min(
      softPileDefinition.maxCompression,
      0.04 + Math.random() * 0.05,
    );
    prize.userData.pileHeight = 0;
    const world = this.boardToWorldPosition(clamped, prize.userData);
    prize.position.x = world.x;
    prize.position.z = world.z;
    prize.position.y = world.y;
    prize.userData.home = world.clone();
    prize.userData.baseY = world.y;
    this.capturePrizeRestingPose(prize, {
      floatAmount: 0.006 + Math.random() * 0.006,
    });
  }

  getPrizeBoardState(prize) {
    const position = this.worldToBoardPosition(prize.position);
    const restingTilt = this.getPrizeRestingTilt(prize);
    return {
      x: position.x,
      y: position.y,
      stackLayer: prize.userData.stackLayer ?? 0,
      compression: prize.userData.compression ?? 0,
      pileHeight: prize.userData.pileHeight ?? 0,
      restingTilt,
      floatAmount: prize.userData.floatAmount ?? 0.012,
    };
  }

  capturePrizeRestingPose(prize, options = {}) {
    const restingTilt = {
      x: normalizeAngle(prize.rotation.x),
      y: normalizeAngle(prize.rotation.y),
      z: normalizeAngle(prize.rotation.z),
    };
    prize.userData.baseRotation = new THREE.Euler(restingTilt.x, restingTilt.y, restingTilt.z);
    prize.userData.floatAmount = options.floatAmount ?? prize.userData.floatAmount ?? 0.012;
    prize.rotation.copy(prize.userData.baseRotation);
    return restingTilt;
  }

  getPrizeRestingTilt(prize) {
    const rotation = prize.userData.baseRotation ?? prize.rotation ?? { x: 0, y: 0, z: 0 };
    return {
      x: normalizeAngle(rotation.x ?? 0),
      y: normalizeAngle(rotation.y ?? 0),
      z: normalizeAngle(rotation.z ?? 0),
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
    this.updateClawCarriagePosition(this.clawTarget.position.x, this.clawTarget.position.z);
  }

  updateClawCarriagePosition(x, z) {
    if (!this.clawCarriage) return;
    this.clawCarriage.position.set(x, CLAW_ANCHOR_Y + 0.16, z);
  }

  updateGrabRig() {
    this.updateRailPosition(this.clawTarget.position.x, this.clawTarget.position.z);
    this.updateCable();
    this.clawBoardPosition = this.worldToBoardPosition(this.clawTarget.position);
  }

  attachPrizeToClaw(prize, hangOffset) {
    prize.position.copy(this.getPrizeHangPosition(hangOffset));
    this.applyHeldPrizeRotation(prize, 1);
    this.updateGripTethers(prize);
  }

  getPrizeHangPosition(hangOffset) {
    const grip = this.getActiveGripProfile();
    const contact = grip?.contactLocal ?? { x: 0, y: 0, z: 0 };
    const prize = this.activeGripPrize;
    const visualScale = prize?.userData?.visualRoot?.scale?.y ?? 1;
    const swayAmount = clawDefinition.heldPrizeSway ?? 0.04;
    const swayX = Math.sin(performance.now() * 0.012) * swayAmount;
    const swayZ = Math.cos(performance.now() * 0.01) * swayAmount;
    const contactPullUp = contact.y * visualScale * 0.34;
    return new THREE.Vector3(
      this.clawTarget.position.x - contact.x * 0.82 + swayX,
      this.clawTarget.position.y - hangOffset + contactPullUp,
      this.clawTarget.position.z - contact.z * 0.82 + swayZ,
    );
  }

  preparePrizeGrip(prize, closePosition) {
    const closeWorld = this.boardToWorldPosition(closePosition);
    const maxOffset = clawDefinition.contactPointMaxOffset;
    const contactLocal = new THREE.Vector3(
      THREE.MathUtils.clamp(closeWorld.x - prize.position.x, -maxOffset, maxOffset),
      getPrizeGripContactHeight(prize),
      THREE.MathUtils.clamp(closeWorld.z - prize.position.z, -maxOffset, maxOffset),
    );
    const angle = Math.atan2(contactLocal.z, contactLocal.x);

    prize.userData.gripProfile = {
      contactLocal,
      contactAngle: Number.isFinite(angle) ? angle : 0,
      tiltX: THREE.MathUtils.clamp(-contactLocal.z * 1.35, -0.42, 0.42),
      tiltZ: THREE.MathUtils.clamp(contactLocal.x * 1.35, -0.42, 0.42),
    };
    this.activeGripPrize = prize;
    this.createGripContactMarks(prize);
  }

  createGripContactMarks(prize) {
    const grip = prize.userData.gripProfile;
    if (!grip) return;

    if (prize.userData.gripMarks) {
      prize.userData.gripMarks.parent?.remove(prize.userData.gripMarks);
    }

    const marks = new THREE.Group();
    const markLocalPositions = [];
    const material = createStandardMaterial({
      ...materialTokens.clawContactMark,
      transparent: true,
      opacity: clawDefinition.contactMarkOpacity,
    });
    const radius = clawDefinition.contactMarkRadius;

    for (let i = 0; i < 3; i += 1) {
      const angle = grip.contactAngle + i * (Math.PI * 2 / 3);
      const mark = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 10), material);
      mark.position.set(
        grip.contactLocal.x + Math.cos(angle) * 0.24,
        grip.contactLocal.y + (i === 0 ? 0.02 : -0.1),
        0.34 + grip.contactLocal.z * 0.32 + Math.sin(angle) * 0.1,
      );
      markLocalPositions.push(mark.position.clone());
      mark.scale.set(1.25, 0.38, 0.7);
      mark.castShadow = true;
      marks.add(mark);
    }

    grip.markLocalPositions = markLocalPositions;
    marks.visible = false;
    prize.userData.gripMarks = marks;
    (prize.userData.visualRoot ?? prize).add(marks);
    this.createGripTethers(prize);
  }

  showGripContact(prize, visible) {
    if (prize?.userData.gripMarks) {
      prize.userData.gripMarks.visible = visible;
    }
    if (prize?.userData.gripTethers) {
      prize.userData.gripTethers.visible = visible;
    }
  }

  createGripTethers(prize) {
    if (prize.userData.gripTethers) {
      prize.userData.gripTethers.parent?.remove(prize.userData.gripTethers);
    }

    const tethers = new THREE.Group();
    const material = createStandardMaterial({
      ...materialTokens.clawGripPad,
      roughness: 0.62,
    });
    const radius = clawDefinition.gripTetherRadius ?? 0.018;
    for (let i = 0; i < 3; i += 1) {
      const tether = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8), material);
      tether.castShadow = true;
      tethers.add(tether);
    }
    tethers.visible = false;
    prize.userData.gripTethers = tethers;
    this.scene.add(tethers);
  }

  updateGripTethers(prize) {
    const grip = prize?.userData?.gripProfile;
    const tethers = prize?.userData?.gripTethers;
    const visualRoot = prize?.userData?.visualRoot ?? prize;
    if (!grip || !tethers || !visualRoot || !tethers.visible) return;

    const markLocalPositions = grip.markLocalPositions ?? [];
    const up = new THREE.Vector3(0, 1, 0);
    const clawY = clawDefinition.gripTetherClawY ?? -1.02;
    const clawRadius = clawDefinition.gripTetherRadiusFromCenter ?? 0.22;
    const minLength = clawDefinition.gripTetherMinLength ?? 0.04;
    tethers.children.forEach((tether, index) => {
      const angle = grip.contactAngle + index * (Math.PI * 2 / 3);
      const clawPoint = this.clawTarget.localToWorld(new THREE.Vector3(
        Math.cos(angle) * clawRadius,
        clawY,
        Math.sin(angle) * clawRadius,
      ));
      const markLocal = markLocalPositions[index] ?? grip.contactLocal;
      const prizePoint = visualRoot.localToWorld(markLocal.clone());
      const delta = prizePoint.clone().sub(clawPoint);
      const length = delta.length();
      if (length < minLength) {
        tether.visible = false;
        return;
      }

      tether.visible = true;
      tether.position.copy(clawPoint).add(prizePoint).multiplyScalar(0.5);
      tether.scale.set(1, length, 1);
      tether.quaternion.setFromUnitVectors(up, delta.normalize());
    });
  }

  getActiveGripProfile() {
    return this.activeGripPrize?.userData?.gripProfile ?? null;
  }

  applyHeldPrizeRotation(prize, intensity) {
    const grip = prize.userData.gripProfile;
    prize.rotation.x = THREE.MathUtils.lerp(
      prize.rotation.x,
      this.clawTarget.rotation.x * 0.48 + (grip?.tiltX ?? 0) * intensity,
      0.36,
    );
    prize.rotation.z = THREE.MathUtils.lerp(
      prize.rotation.z,
      this.clawTarget.rotation.z * 0.48 + (grip?.tiltZ ?? 0) * intensity,
      0.36,
    );
    prize.rotation.y = THREE.MathUtils.lerp(
      prize.rotation.y,
      this.clawTarget.rotation.y * 0.35 + Math.sin(performance.now() * 0.006) * 0.08,
      0.28,
    );
  }

  async playMissImpact(impact) {
    const impacts = [
      {
        prizeId: impact.targetPrizeId,
        direction: impact.direction,
        impulse: impact.impulse,
        intensity: impact.intensity,
      },
      ...(impact.neighborImpacts ?? []),
    ];
    const impactedPrizes = impacts
      .map((item) => {
        const prize = this.prizeGroups.get(item.prizeId);
        if (!prize) return null;
        const startBoard = this.worldToBoardPosition(prize.position);
        const endBoard = {
          x: clamp(startBoard.x + item.direction.x * item.impulse, PLAY_AREA.minX, PLAY_AREA.maxX),
          y: clamp(startBoard.y + item.direction.y * item.impulse, PLAY_AREA.minY, PLAY_AREA.maxY),
        };
        return {
          prizeId: item.prizeId,
          prize,
          start: prize.position.clone(),
          end: this.boardToWorldPosition(endBoard, prize.userData),
          startRotation: prize.rotation.clone(),
          endBoard,
          intensity: item.intensity,
          direction: item.direction,
        };
      })
      .filter(Boolean);

    if (!impactedPrizes.length) return [];

    impactedPrizes.forEach(({ prize }) => {
      prize.userData.bumping = true;
    });

    await this.tween(460, (t) => {
      const move = easeOut(t);
      const rebound = Math.sin(t * Math.PI) * (1 - t);
      impactedPrizes.forEach(({ prize, start, end, startRotation, intensity, direction }) => {
        prize.position.lerpVectors(start, end, move);
        prize.position.y += rebound * 0.18 * intensity;
        prize.rotation.x = startRotation.x + direction.y * rebound * 0.55 * intensity;
        prize.rotation.z = startRotation.z - direction.x * rebound * 0.55 * intensity;
        prize.rotation.y = startRotation.y + rebound * 0.35 * intensity;
      });
    });

    return impactedPrizes.map(({ prizeId, prize, end, endBoard }) => {
      prize.position.copy(end);
      prize.userData.home = end.clone();
      prize.userData.baseY = end.y;
      prize.userData.bumping = false;
      prize.userData.compression = Math.min(
        softPileDefinition.maxCompression,
        (prize.userData.compression ?? 0) + (prizeId === impact.targetPrizeId ? 0.02 : 0.01),
      );
      return {
        prizeId,
        position: {
          x: endBoard.x,
          y: endBoard.y,
          stackLayer: prize.userData.stackLayer ?? 0,
          compression: prize.userData.compression ?? 0,
          pileHeight: prize.userData.pileHeight ?? prize.userData.stackLayer ?? 0,
          restingTilt: prize.userData.baseRotation ?? { x: 0, y: 0, z: 0 },
          floatAmount: prize.userData.floatAmount ?? 0.012,
        },
      };
    });
  }

  async playDropImpact(droppedPrize, options = {}) {
    const radius = physicsTuning.dropImpactRadius ?? 1.35;
    const limit = physicsTuning.dropImpactLimit ?? 5;
    const strength = (physicsTuning.dropImpactStrength ?? 0.34) * (options.strength ?? 1);
    const boardImpulse = physicsTuning.dropImpactBoardImpulse ?? 2.6;
    const origin = droppedPrize.position.clone();

    const impactedPrizes = [...this.prizeGroups.entries()]
      .map(([prizeId, prize], index) => {
        if (prize === droppedPrize || !prize.visible || prize.userData.caught) return null;

        const offset = new THREE.Vector2(prize.position.x - origin.x, prize.position.z - origin.z);
        let distance = offset.length();
        if (distance > radius) return null;

        if (distance < 0.001) {
          const angle = index * 2.3999632297;
          offset.set(Math.cos(angle), Math.sin(angle));
          distance = 0.001;
        }

        const direction = offset.normalize();
        const falloff = 1 - distance / radius;
        const intensity = clamp(falloff * strength, 0.08, 1);
        const startBoard = this.worldToBoardPosition(prize.position);
        const endBoard = {
          x: clamp(startBoard.x + direction.x * boardImpulse * intensity, PLAY_AREA.minX, PLAY_AREA.maxX),
          y: clamp(startBoard.y + direction.y * boardImpulse * intensity, PLAY_AREA.minY, PLAY_AREA.maxY),
        };
        const end = this.boardToWorldPosition(endBoard, prize.userData);

        return {
          prizeId,
          prize,
          start: prize.position.clone(),
          end,
          startRotation: prize.rotation.clone(),
          endBoard,
          intensity,
          direction,
          distance,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, limit);

    if (!impactedPrizes.length) return [];

    droppedPrize.userData.bumping = true;
    impactedPrizes.forEach(({ prize }) => {
      prize.userData.bumping = true;
    });

    const droppedStartRotation = droppedPrize.rotation.clone();
    const droppedStartY = droppedPrize.position.y;

    await this.tween(560, (t) => {
      const move = easeOut(Math.min(1, t * 1.08));
      const rebound = Math.sin(t * Math.PI) * (1 - t);

      droppedPrize.position.y = droppedStartY + rebound * 0.08;
      droppedPrize.rotation.x = droppedStartRotation.x + rebound * 0.28;
      droppedPrize.rotation.z = droppedStartRotation.z - rebound * 0.22;

      impactedPrizes.forEach(({ prize, start, end, startRotation, intensity, direction }) => {
        prize.position.lerpVectors(start, end, move);
        prize.position.y += rebound * 0.2 * intensity;
        prize.rotation.x = startRotation.x + direction.y * rebound * 0.62 * intensity;
        prize.rotation.z = startRotation.z - direction.x * rebound * 0.62 * intensity;
        prize.rotation.y = startRotation.y + rebound * 0.36 * intensity;
      });
    });

    droppedPrize.position.y = droppedStartY;
    droppedPrize.userData.bumping = false;

    return impactedPrizes.map(({ prizeId, prize, end, endBoard, intensity }) => {
      prize.position.copy(end);
      prize.userData.home = end.clone();
      prize.userData.baseY = end.y;
      prize.userData.bumping = false;
      prize.userData.compression = Math.min(
        softPileDefinition.maxCompression,
        (prize.userData.compression ?? 0) + 0.018 * intensity,
      );
      return {
        prizeId,
        position: {
          x: endBoard.x,
          y: endBoard.y,
          stackLayer: prize.userData.stackLayer ?? 0,
          compression: prize.userData.compression ?? 0,
          pileHeight: prize.userData.pileHeight ?? prize.userData.stackLayer ?? 0,
          restingTilt: prize.userData.baseRotation ?? { x: 0, y: 0, z: 0 },
          floatAmount: prize.userData.floatAmount ?? 0.012,
        },
      };
    });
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
    this.setClawOpenAmount(open ? 1 : 0);
  }

  setClawHeldGrip(prize) {
    const size = prize.userData?.baseScale ?? 1;
    const heldSpread = clawDefinition.heldSpread + Math.max(0, size - 1) * 0.16;
    this.clawOpenAmount = THREE.MathUtils.clamp(
      (heldSpread - clawDefinition.closedSpread) / (clawDefinition.openSpread - clawDefinition.closedSpread),
      0,
      1,
    );
    this.applyClawSpread(heldSpread, 0.45);
  }

  animateClawOpen(open, duration) {
    const from = this.clawOpenAmount;
    const to = open ? 1 : 0;
    return this.tween(duration, (t) => {
      this.setClawOpenAmount(THREE.MathUtils.lerp(from, to, easeInOut(t)));
    });
  }

  setClawOpenAmount(amount) {
    this.clawOpenAmount = THREE.MathUtils.clamp(amount, 0, 1);
    const spread = THREE.MathUtils.lerp(clawDefinition.closedSpread, clawDefinition.openSpread, this.clawOpenAmount);
    this.applyClawSpread(spread, this.clawOpenAmount);
  }

  applyClawSpread(spread, openAmount) {
    this.fingers.forEach((finger) => {
      if (finger.userData.hinge) {
        finger.userData.hinge.rotation.x = spread;
        finger.userData.hinge.rotation.y = 0;
        finger.userData.hinge.rotation.z = 0;
      }
      if (finger.userData.pad) {
        const padScale = THREE.MathUtils.lerp(1.18, 1, openAmount);
        finger.userData.pad.scale.set(padScale, 1, 1);
      }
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
      if (group.userData.caught || group.userData.bumping) return;
      const baseRotation = group.userData.baseRotation ?? { x: 0, y: 0, z: 0 };
      const floatAmount = group.userData.floatAmount ?? 0.012;
      group.rotation.x = baseRotation.x + Math.sin(elapsed * 0.45 + id.length) * 0.006;
      group.rotation.y = baseRotation.y + Math.sin(elapsed * 0.55 + id.length) * 0.025;
      group.rotation.z = baseRotation.z + Math.cos(elapsed * 0.5 + id.length) * 0.006;
      group.position.y = group.userData.baseY + Math.sin(elapsed * 1.1 + id.length) * floatAmount;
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

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeIn(t) {
  return t * t;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function normalizeAngle(value) {
  return Math.atan2(Math.sin(value), Math.cos(value));
}

function isLongPrize(prize) {
  return prize.visualType === "long-soft-toy" || prize.shape?.startsWith("long-");
}

function isCapybaraPrize(prize) {
  return prize.visualType === "capybara-plush" || prize.shape?.includes("capybara");
}

function getPrizeGripContactHeight(prize) {
  if (isCapybaraPrize(prize)) return 0.34;
  if (isLongPrize(prize)) return 0.16;
  return 0.2;
}

function getPrizeColorVariant(id = "") {
  const hash = [...String(id)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return ((hash % 7) - 3) * 0.018;
}

function createStandardMaterial(definition) {
  return new THREE.MeshStandardMaterial(definition);
}

function createOutlineMaterial(definition) {
  return new THREE.MeshBasicMaterial({
    color: definition.color,
    opacity: definition.opacity,
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

function createContactShadowMaterial(definition) {
  return new THREE.MeshBasicMaterial({
    color: definition.color,
    opacity: definition.opacity,
    transparent: true,
    depthWrite: false,
  });
}
