"use client";

import { useEffect, useRef, useState } from "react";

import HandGesture from "./HandGesture";

/**
 * Two 3D hands that show how to keep a tala. Hindustani: the clap (tali) of the right hand onto the
 * left palm, the silent wave (khali), and the finger counts; after a tali each finger taps the left
 * palm, after khali the hand stays off the palm and each finger meets the thumb in the air. Carnatic:
 * the clap, the Laghu's counts tapped on the left palm from the little finger (the thumb too), the
 * Druta's wave turning the right hand over onto its back in the left palm, and a Chapu's silent
 * pauses. They follow the beat while the metronome plays; otherwise they repeat the chosen beat's
 * action. Drag to turn them.
 *
 * The hand is a real, rigged hand model (public/models/hands, see its README), mirrored for the left
 * hand. Three.js and the model load only when this mounts, so they add nothing to other pages.
 */

type Three = typeof import("three");
type Bone = import("three").Bone;

const MODEL = "/models/hands/right.glb";
const FINGERS = ["Index", "Middle", "Ring", "Little"];
/** The model's names for the four fingers, in the same order. */
const MODEL_FINGERS = ["index", "middle", "ring", "pinky"];
/** Marks a finger count kept in the air, after khali. */
const AIR = "air:";
/** The Carnatic wave: the right hand turned over, palm up, onto the left palm. */
const PALM_UP = "Palm up";

export type TalaSystem = "hindustani" | "carnatic";

/** How far each finger joint (knuckle, middle, tip) bends when a finger is fully curled (curl = 1). */
const FLEX = [0.95, 1.15, 0.75];
/** How far each thumb joint bends to tuck the thumb in. */
const THUMB_TUCK = [0.35, 0.6, 0.5];
/** A finger held hooked, out of the way, while another taps. */
const HOOKED = [0.3, 1.35, 0.75];
/** The curl that brings each fingertip to where the thumb can meet it. */
const TOUCH_CURL = [0.92, 1.0, 1.05, 1.12];


/** The beat-by-beat moves. Hindustani: a count after a wave (khali) is kept in the air, after a clap it's
 * on the palm. Carnatic: every count is on the palm, and the wave turns the hand over. */
function movesOf(hands: string[], system: TalaSystem) {
  if (system === "carnatic") return hands.map((h) => (h === "Wave" ? PALM_UP : h));
  let air = false;
  return hands.map((h) => {
    if (h === "Clap") air = false;
    else if (h === "Wave") air = true;
    else if (air && FINGERS.includes(h)) return AIR + h;
    return h;
  });
}

/* ---------- Poses ----------
 * In the hand's own frame: wrist at the origin, fingers along +y, palm facing +z, thumb on +x.
 * A pose is a flat list of numbers so it can be eased towards a target every frame. */

const P = 0; // position x, y, z
const R = 3; // rotation x, y, z (order YXZ)
const TURN = 6; // turn about the hand's own length: a quarter turn brings the thumb up
const BEND0 = 7; // bend of each finger's knuckle, middle and tip joints (3 a finger)
const TAP0 = 19; // which fingertip comes down onto the left palm
const GLOW0 = 23; // gold on the finger being counted
const FLASH = 27; // gold flash of the clap
const ROSE = 28; // rose tint of the wave
const ON_PALM = 29; // how fully the tapping fingertip is held over the left palm
const LIFT = 30; // how far above the left palm that fingertip is
const TUCK = 31; // the thumb tucked in under the hand
const TOUCH0 = 32; // how far the thumb reaches to meet each fingertip
const ON_LEFT = 36; // how fully the right hand is laid onto the left, fingers on its palm (the clap)
const FLAT = 37; // the thumb swung back in line with the palm, out of the clap's way
const ON_BACK = 38; // how fully the right hand is turned over onto its back in the left palm (the Carnatic wave)
const TAP_THUMB = 39; // the thumb, not a finger, comes down onto the left palm
const GLOW_THUMB = 40; // gold on the thumb being counted
const SIZE = 41;

const HALF_PI = Math.PI / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Set a finger's three joints. */
function bend(v: number[], f: number, joints: number[]) {
  v.splice(BEND0 + f * 3, 3, ...joints);
}
/** Curl a finger evenly; 1 folds it into the palm. */
const curl = (c: number) => FLEX.map((x) => x * c);

function pose(p: [number, number, number], r: [number, number, number], c = 0.1): number[] {
  const v = new Array<number>(SIZE).fill(0);
  v.splice(P, 3, ...p);
  v.splice(R, 3, ...r);
  for (let f = 0; f < 4; f++) bend(v, f, curl(c));
  return v;
}

/* Both hands point the same way, ahead and to the left, as a tali looks from the side: the left
 * palm up, the right hand working above it. Both palms are rolled a little towards you. */
const ROLL = -0.25;
/** The right hand's turn that points its fingers the same way as the left hand's. */
const AHEAD = -HALF_PI + 0.3;
/** How far the hand rolls towards the thumb to tap the palm with it. */
const THUMB_ROLL = 0.55;

/** Off the palm after khali: the right hand turned thumb up, lifted away, fingers rising ahead. */
function outside(c = 0.06) {
  const v = pose([0.95, 0.2, 0.4], [HALF_PI - 0.6, AHEAD, 0], c);
  v[TURN] = HALF_PI;
  return v;
}

/** The left hand rests palm up. */
function leftTarget(action: string, a: number) {
  const v = pose([0.85, -0.55, -0.05], [-HALF_PI, HALF_PI + 0.3, 0], 0.03);
  v[TURN] = ROLL;
  v[FLAT] = 1;
  if (action === "Clap") v[FLASH] = a > 0.85 ? (a - 0.85) / 0.15 : 0;
  return v;
}

/** The right hand's pose for a move, `a` of the way to its moment on the beat (1 = on the beat). */
function rightTarget(move: string, a: number) {
  if (move === "Clap") {
    // Raised above where it lands, fingers up, then down so the right fingers lie flat on the left palm
    // (where it lands is worked out from the left hand, so the hands meet and don't pass into each other).
    const v = pose([1.55, 0.85, -0.2], [HALF_PI - 0.55, AHEAD, 0], 0.02);
    v[TURN] = ROLL;
    v[ON_LEFT] = a;
    v[FLAT] = a;
    v[FLASH] = a > 0.85 ? (a - 0.85) / 0.15 : 0;
    return v;
  }
  if (move === "Wave") {
    // From just above the left palm, the right hand turns thumb up and lifts away.
    const from = pose([0.8, 0.45, 0.12], [HALF_PI - 0.15, AHEAD, 0], 0.3);
    from[TURN] = ROLL;
    const v = from.map((x, i) => lerp(x, outside()[i], a));
    v[ROSE] = Math.sin(Math.PI * a);
    return v;
  }
  if (move === PALM_UP) {
    // Up off the clap, turning thumb up, then on over onto its back in the left palm (where it rests is
    // worked out from the left hand), fingers loose.
    const v = pose([0.95, 0.4, 0.3], [HALF_PI - 0.3, AHEAD, 0], lerp(0.1, 0.22, a));
    v[TURN] = HALF_PI;
    v[ON_BACK] = a;
    v[ROSE] = Math.sin(Math.PI * a);
    return v;
  }
  if (move === "Pause") {
    // A silent beat: the right hand held still over the left palm.
    const v = pose([0.85, 0.7, 0.1], [HALF_PI - 0.3, AHEAD, 0], 0.15);
    v[TURN] = ROLL;
    return v;
  }
  if (move === "Thumb") {
    // Palm down over the left palm, rolled towards the thumb so it reaches down past the loose fingers.
    const v = pose([0.8, 0.25, 0.1], [HALF_PI - 0.05, AHEAD, 0], 0.25);
    v[TURN] = ROLL - THUMB_ROLL;
    v[TAP_THUMB] = 1;
    v[GLOW_THUMB] = 1;
    v[ON_PALM] = 1;
    v[LIFT] = 0.45 * (1 - a);
    return v;
  }
  if (move.startsWith(AIR)) {
    // Away from the palm, the finger bends to meet the thumb.
    const v = outside();
    const f = FINGERS.indexOf(move.slice(AIR.length));
    if (f >= 0) {
      bend(v, f, curl(TOUCH_CURL[f] * a));
      v[TOUCH0 + f] = a;
      v[GLOW0 + f] = 1;
    }
    return v;
  }
  // On the palm after a tali: palm down over the left palm, the other fingers hooked up out of the
  // way, and this one reaching down from its knuckle to tap the palm.
  const v = pose([0.8, 0.25, 0.1], [HALF_PI - 0.05, AHEAD, 0]);
  v[TURN] = ROLL;
  for (let g = 0; g < 4; g++) bend(v, g, HOOKED);
  v[TUCK] = 1;
  const f = FINGERS.indexOf(move);
  if (f >= 0) {
    bend(v, f, [lerp(0.55, 1.3, a), lerp(0.7, 0.2, a), lerp(0.4, 0.1, a)]);
    v[TAP0 + f] = 1;
    v[GLOW0 + f] = 1;
    v[ON_PALM] = 1;
    v[LIFT] = 0.45 * (1 - a);
  }
  return v;
}

/* ---------- Timing ---------- */

const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

/** One repetition of a move, p from 0 to 1: move in, hold on the beat, move back. */
function loopShape(p: number) {
  if (p < 0.42) return easeIn(p / 0.42);
  if (p < 0.58) return 1;
  return 1 - easeOut((p - 0.58) / 0.42);
}

/* ---------- The hand ---------- */

const SKIN = "#b87a52";
/** Alta, the red dye dancers wear on the fingertips and palms. */
const ALTA = "#7d0812";
const GOLD = "#e3a43a";
const ROSE_TINT = "#c7607c";
/** Model metres to scene units. */
const SCALE = 11;
/** From the left palm's bones out to its skin, plus the fingertip's own skin. */
const PALM_SKIN = 0.22;
/** A little more for each fingertip (index to little) and the thumb, measured so each one comes down onto
 * the left palm's skin without sinking into it. */
const TAP_LIFT = [0.17, 0.18, 0.175, 0.15, 0.155];
/* The clap, in the left hand's frame: the right hand turned over onto it, its wrist CLAP_GAP above the
 * left hand's bones, CLAP_AHEAD along its fingers (behind the left wrist, so the right fingers come down
 * on the left palm, as in a real tali) and CLAP_SIDE towards its little finger, turned CLAP_YAW across it
 * and tipped CLAP_TILT. Measured on the model so the fingers rest on the palm without either hand passing
 * into the other. */
const CLAP_GAP = 0.775;
const CLAP_AHEAD = -0.85;
const CLAP_TILT = 0.15;
const CLAP_SIDE = 0.3;
const CLAP_YAW = 0;
/* The Carnatic wave, in the left hand's frame: the right hand palm up like the left, rolled UP_ROLL
 * thumb up, turned UP_YAW across it and tipped UP_TILT, its wrist UP_GAP above the left hand's bones,
 * UP_AHEAD along its fingers and UP_SIDE towards its little finger, so its back rests in the left palm.
 * Measured on the model so the hands and sleeves don't pass into each other. */
const UP_GAP = 0.69;
const UP_AHEAD = 0.05;
const UP_SIDE = 0.3;
const UP_YAW = -0.1;
const UP_TILT = -0.3;
const UP_ROLL = -0.6;

type Hand = {
  root: import("three").Group;
  /** Each finger's knuckle, middle and tip joints, index to little. */
  fingers: Bone[][];
  fingerTips: Bone[];
  /** Thumb joints from its base, then its tip. */
  thumb: Bone[];
  thumbTip: Bone;
  rest: Map<Bone, import("three").Quaternion>;
  skin: import("three").MeshPhysicalMaterial;
  glow: { value: import("three").Vector4 };
  glowThumb: { value: number };
};

type Addons = {
  OrbitControls: typeof import("three/addons/controls/OrbitControls.js").OrbitControls;
  clone: typeof import("three/addons/utils/SkeletonUtils.js").clone;
};

/** One hand from the model: skinned, with nails, joints chained so a bent knuckle carries the finger. */
function makeHand(T: Three, model: import("three").Object3D, mirror: boolean): Hand {
  const root = new T.Group();
  root.rotation.order = "YXZ";
  if (mirror) root.scale.x = -1;

  // The model has the fingers along -y, the palm facing -x and the thumb towards -z (in metres).
  // Turn it to this scene's hand frame and scale it up, with the wrist at the origin.
  const holder = new T.Group();
  const turn = new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(0, -1, 0), new T.Vector3(-1, 0, 0));
  holder.quaternion.setFromRotationMatrix(turn);
  holder.scale.setScalar(SCALE);
  holder.add(model);
  root.add(holder);
  model.updateMatrixWorld(true);

  const bone = (name: string) => model.getObjectByName(name) as Bone;
  const wrist = bone("wrist");
  holder.position.copy(wrist.position).applyMatrix4(turn).multiplyScalar(-SCALE);

  // The model's joints are all siblings; chain each finger so bending a knuckle moves the rest.
  const chain = (names: string[]) => {
    const bones = names.map(bone);
    for (let i = 1; i < bones.length; i++) bones[i - 1].attach(bones[i]);
    return bones;
  };
  const fingers = MODEL_FINGERS.map((f) => chain([`${f}-finger-metacarpal`, `${f}-finger-phalanx-proximal`, `${f}-finger-phalanx-intermediate`, `${f}-finger-phalanx-distal`, `${f}-finger-tip`]));
  const thumb = chain(["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"]);

  const rest = new Map<Bone, import("three").Quaternion>();
  [...fingers.flat(), ...thumb].forEach((b) => rest.set(b, b.quaternion.clone()));

  let mesh: import("three").SkinnedMesh | null = null;
  model.traverse((o) => {
    if ((o as import("three").SkinnedMesh).isSkinnedMesh) mesh = o as import("three").SkinnedMesh;
  });
  const skinned = mesh as unknown as import("three").SkinnedMesh;
  skinned.frustumCulled = false;

  // Warm skin with a soft sheen. Each vertex knows how much it belongs to each finger, so the
  // finger being counted can glow gold.
  const skin = new T.MeshPhysicalMaterial({
    color: SKIN,
    roughness: 0.5,
    sheen: 0.5,
    sheenRoughness: 0.55,
    sheenColor: new T.Color("#ffc3a6"),
    clearcoat: 0.06,
    clearcoatRoughness: 0.6,
  });
  const glow = { value: new T.Vector4() };
  const glowThumb = { value: 0 };
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.glow = glow;
    shader.uniforms.glowThumb = glowThumb;
    shader.uniforms.glowColor = { value: new T.Color(GOLD) };
    shader.uniforms.altaColor = { value: new T.Color(ALTA) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 fingerW;\nattribute float thumbW;\nattribute float altaW;\nvarying vec4 vFingerW;\nvarying float vThumbW;\nvarying float vAlta;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFingerW = fingerW;\nvThumbW = thumbW;\nvAlta = altaW;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec4 glow;\nuniform float glowThumb;\nuniform vec3 glowColor;\nuniform vec3 altaColor;\nvarying vec4 vFingerW;\nvarying float vThumbW;\nvarying float vAlta;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, altaColor, clamp(vAlta, 0.0, 1.0));\nfloat glowAmount = clamp(dot(vFingerW, glow) + vThumbW * glowThumb, 0.0, 1.0);\ndiffuseColor.rgb = mix(diffuseColor.rgb, glowColor, glowAmount * 0.8);",
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glowColor * 0.2 * glowAmount;");
  };
  skinned.material = skin;

  const geometry = skinned.geometry;
  const index = geometry.getAttribute("skinIndex");
  const weight = geometry.getAttribute("skinWeight");
  const boneFinger = skinned.skeleton.bones.map((b) => MODEL_FINGERS.findIndex((f) => b.name.startsWith(`${f}-finger-phalanx`) || b.name === `${f}-finger-tip`));
  const boneThumb = skinned.skeleton.bones.map((b) => b.name.startsWith("thumb-phalanx") || b.name === "thumb-tip");
  const fingerW = new Float32Array(index.count * 4);
  const thumbW = new Float32Array(index.count);
  for (let v = 0; v < index.count; v++) {
    for (let k = 0; k < 4; k++) {
      const b = index.getComponent(v, k);
      const f = boneFinger[b];
      if (f >= 0) fingerW[v * 4 + f] += weight.getComponent(v, k);
      if (boneThumb[b]) thumbW[v] += weight.getComponent(v, k);
    }
  }
  geometry.setAttribute("fingerW", new T.BufferAttribute(fingerW, 4));
  geometry.setAttribute("thumbW", new T.BufferAttribute(thumbW, 1));

  // Alta, as dancers wear it: red on the last segment of every finger and the thumb, and a round dot
  // in the middle of the palm. Worked out in the model's rest pose, where the palm faces -x.
  if (!geometry.getAttribute("altaW")) {
    const bones = skinned.skeleton.bones;
    const restAt = (name: string) => {
      const i = bones.findIndex((b) => b.name === name);
      return new T.Vector3().setFromMatrixPosition(skinned.skeleton.boneInverses[i].clone().invert()).applyMatrix4(skinned.bindMatrixInverse);
    };
    const palmMiddle = restAt("wrist").lerp(restAt("middle-finger-phalanx-proximal"), 0.55);
    const palmSize = restAt("wrist").distanceTo(restAt("middle-finger-phalanx-proximal"));
    const tipBone = bones.map((b) => /-finger-phalanx-distal$|-finger-tip$|^thumb-phalanx-distal$|^thumb-tip$/.test(b.name));
    const pos = geometry.getAttribute("position");
    const alta = new Float32Array(pos.count);
    const p = new T.Vector3();
    for (let v = 0; v < pos.count; v++) {
      let tipW = 0;
      for (let k = 0; k < 4; k++) if (tipBone[index.getComponent(v, k)]) tipW += weight.getComponent(v, k);
      p.fromBufferAttribute(pos, v);
      // The dot: on the palm side, within a fifth of the palm's length of its middle, with a soft edge.
      const across = Math.hypot(p.y - palmMiddle.y, p.z - palmMiddle.z) / palmSize;
      const dot = p.x < palmMiddle.x ? Math.max(0, Math.min(1, (0.27 - across) / 0.04)) : 0;
      alta[v] = Math.max(Math.max(0, Math.min(1, (tipW - 0.2) / 0.2)), dot);
    }
    geometry.setAttribute("altaW", new T.BufferAttribute(alta, 1));
  }

  // Nails, set on the back of each fingertip where the model's skin is, red with the alta.
  const nailMat = new T.MeshPhysicalMaterial({ color: "#a3101c", roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const nailShape = new T.SphereGeometry(1, 20, 10);
  const position = geometry.getAttribute("position");
  const vertex = new T.Vector3();
  const toBone = new T.Matrix4();
  const tips = [...fingers.map((b) => [b[3], b[4]] as const), [thumb[2], thumb[3]] as const];
  for (const [distal, tip] of tips) {
    const at = skinned.skeleton.bones.indexOf(distal);
    const length = tip.position.length();
    toBone.copy(skinned.skeleton.boneInverses[at]).multiply(skinned.bindMatrix);
    let top = 0;
    let width = 0;
    for (let v = 0; v < position.count; v++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (index.getComponent(v, k) === at) w += weight.getComponent(v, k);
      if (w < 0.5) continue;
      vertex.fromBufferAttribute(position, v).applyMatrix4(toBone);
      if (vertex.z > -length * 0.15 || vertex.z < -length * 1.1) continue;
      top = Math.max(top, vertex.y);
      width = Math.max(width, Math.abs(vertex.x));
    }
    if (!top) continue;
    const nail = new T.Mesh(nailShape, nailMat);
    nail.scale.set(width * 0.62, top * 0.16, length * 0.42);
    nail.position.set(0, top * 0.84, -length * 0.66);
    nail.rotation.x = -0.12;
    distal.add(nail);
  }

  // A sleeve and a gold bangle, as a dancer would wear, on a forearm angled back from the wrist (towards
  // the back of the hand) so the two arms part when the palms meet.
  const forearm = new T.Group();
  forearm.rotation.x = 0.32;
  root.add(forearm);
  const sleeve = new T.Mesh(new T.CylinderGeometry(0.31, 0.36, 1.3, 28), new T.MeshStandardMaterial({ color: "#6d1f33", roughness: 0.85 }));
  sleeve.position.y = -0.88;
  sleeve.scale.z = 0.8;
  forearm.add(sleeve);
  const bangle = new T.Mesh(new T.TorusGeometry(0.33, 0.05, 14, 44), new T.MeshStandardMaterial({ color: "#d4a02f", metalness: 0.8, roughness: 0.28 }));
  bangle.rotation.x = HALF_PI;
  bangle.position.y = -0.24;
  bangle.scale.y = 0.8;
  forearm.add(bangle);

  return { root, fingers: fingers.map((b) => b.slice(1, 4)), fingerTips: fingers.map((b) => b[4]), thumb: thumb.slice(0, 3), thumbTip: thumb[3], rest, skin, glow, glowThumb };
}

/* ---------- Scene ---------- */

type Live = { moves: string[]; beat: number; playing: boolean; beatSeconds: number; selected: number; slow: boolean; beatAt: number };

function startScene(T: Three, addons: Addons, model: import("three").Object3D, box: HTMLDivElement, live: { current: Live }) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  box.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0.3, 0.95, 5.5);
  scene.add(new T.HemisphereLight(0xfff4e6, 0x6b3a2a, 1.3));
  const key = new T.DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 4, 3);
  scene.add(key);
  const fill = new T.DirectionalLight(0xffd8b0, 0.7);
  fill.position.set(-3, 1, 2);
  scene.add(fill);
  const rim = new T.DirectionalLight(0xffe2c4, 0.9);
  rim.position.set(0, 2, -4);
  scene.add(rim);

  // Copy the model for the left hand before the right hand changes it.
  const leftModel = addons.clone(model);
  const right = makeHand(T, model, false);
  const left = makeHand(T, leftModel, true);
  const stage = new T.Group();
  stage.position.set(-0.4, 0.12, 0);
  stage.add(left.root, right.root);
  scene.add(stage);

  const controls = new addons.OrbitControls(camera, renderer.domElement);
  controls.target.set(-0.1, 0.22, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = 1.75;
  controls.minAzimuthAngle = -1.3;
  controls.maxAzimuthAngle = 1.3;
  controls.update();
  // Let a phone scroll the page with an up-and-down swipe; sideways drags still turn the hands.
  renderer.domElement.style.touchAction = "pan-y";

  const baseDistance = camera.position.distanceTo(controls.target);
  const fit = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // On a narrow (phone) view, step back so both hands still fit.
    const distance = baseDistance * Math.max(1, 1.55 / camera.aspect);
    camera.position.sub(controls.target).setLength(distance).add(controls.target);
    controls.update();
    controls.saveState();
  };
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(box);

  const cur = { L: leftTarget("Index", 0), R: rightTarget(live.current.moves[0] ?? "Clap", 0) };
  const euler = new T.Euler(0, 0, 0, "YXZ");
  const spin = new T.Quaternion();
  const UP = new T.Vector3(0, 1, 0);
  const turnBy = new T.Quaternion();
  const X = new T.Vector3(1, 0, 0);
  const Z = new T.Vector3(0, 0, 1);
  const skin = new T.Color(SKIN);
  const gold = new T.Color(GOLD);
  const rose = new T.Color(ROSE_TINT);
  const tip = new T.Vector3();
  const at = new T.Vector3();
  const target = new T.Vector3();
  const jointAt = new T.Vector3();
  const toTip = new T.Vector3();
  const toTarget = new T.Vector3();
  const parentQ = new T.Quaternion();
  const still = new T.Quaternion();
  const relaxed = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  const palm = new T.Vector3();
  const normal = new T.Vector3();

  const place = (h: Hand, v: number[]) => {
    h.root.position.set(v[P], v[P + 1], v[P + 2]);
    euler.set(v[R], v[R + 1], v[R + 2]);
    spin.setFromAxisAngle(UP, v[TURN]);
    h.root.quaternion.setFromEuler(euler).multiply(spin);

    // Fingers: each joint bends towards the palm (about its own x axis). The thumb stays relaxed.
    h.fingers.forEach((joints, f) =>
      joints.forEach((j, k) => j.quaternion.copy(h.rest.get(j)!).multiply(turnBy.setFromAxisAngle(X, -v[BEND0 + f * 3 + k]))),
    );
    h.thumb.forEach((j, k) => j.quaternion.copy(h.rest.get(j)!).multiply(turnBy.setFromAxisAngle(X, -0.12 * k - v[TUCK] * THUMB_TUCK[k])));
    h.root.updateMatrixWorld(true);

    h.glow.value.set(v[GLOW0], v[GLOW0 + 1], v[GLOW0 + 2], v[GLOW0 + 3]);
    h.glowThumb.value = v[GLOW_THUMB];
    h.skin.color.copy(skin).lerp(rose, v[ROSE] * 0.3);
    h.skin.emissive.copy(gold).multiplyScalar(0.28 * v[FLASH]);
  };

  /** Bend the thumb, joint by joint from its tip back, until its tip meets the target. */
  const reachThumb = (h: Hand) => {
    for (let pass = 0; pass < 10; pass++) {
      for (let i = h.thumb.length - 1; i >= 0; i--) {
        const j = h.thumb[i];
        j.getWorldPosition(jointAt);
        h.thumbTip.getWorldPosition(at);
        toTip.subVectors(at, jointAt).normalize();
        toTarget.subVectors(target, jointAt).normalize();
        turnBy.setFromUnitVectors(toTip, toTarget);
        // At most about 23° a step, so the thumb bends smoothly.
        const angle = 2 * Math.acos(Math.min(1, Math.abs(turnBy.w)));
        if (angle > 0.4) turnBy.slerp(still, 1 - 0.4 / angle);
        j.parent!.getWorldQuaternion(parentQ);
        j.quaternion.premultiply(parentQ.clone().invert().multiply(turnBy).multiply(parentQ));
        j.updateMatrixWorld(true);
      }
    }
  };

  /** Bring the right thumb to the fingertip being counted, as far as TOUCH says. */
  const touchThumb = (v: number[]) => {
    let reach = 0;
    target.set(0, 0, 0);
    for (let f = 0; f < 4; f++) {
      if (v[TOUCH0 + f] < 0.001) continue;
      target.addScaledVector(right.fingerTips[f].getWorldPosition(at), v[TOUCH0 + f]);
      reach += v[TOUCH0 + f];
    }
    if (reach < 0.001) return;
    target.divideScalar(reach);
    right.thumb.forEach((j, k) => relaxed[k].copy(j.quaternion));
    reachThumb(right);
    const w = Math.min(1, reach);
    right.thumb.forEach((j, k) => j.quaternion.slerpQuaternions(relaxed[k], j.quaternion.clone(), w));
    right.root.updateMatrixWorld(true);
  };

  const leftQ = new T.Quaternion();
  const clapQ = new T.Quaternion();
  const flipTilt = new T.Quaternion();
  const clapAt = new T.Vector3();
  const along = new T.Vector3();
  /** Lay the right hand onto the left, its fingers on the left palm, as fully as ON_LEFT says. */
  const onLeft = (v: number[]) => {
    const w = v[ON_LEFT];
    if (w < 0.001) return;
    leftQ.copy(left.root.quaternion);
    normal.copy(Z).applyQuaternion(leftQ);
    along.copy(UP).applyQuaternion(leftQ);
    clapAt
      .copy(left.root.position)
      .addScaledVector(normal, CLAP_GAP)
      .addScaledVector(along, CLAP_AHEAD)
      .addScaledVector(X.clone().applyQuaternion(leftQ), CLAP_SIDE);
    // Turned a little across the left palm, turned over (a half turn about the fingers), then tipped.
    clapQ.copy(leftQ).multiply(flipTilt.setFromAxisAngle(Z, CLAP_YAW));
    clapQ.multiply(flipTilt.setFromEuler(euler.set(CLAP_TILT, Math.PI, 0, "YXZ")));
    right.root.position.lerp(clapAt, w);
    right.root.quaternion.slerp(clapQ, w);
    right.root.updateMatrixWorld(true);
  };

  const backQ = new T.Quaternion();
  /** Turn the right hand over onto its back in the left palm, as fully as ON_BACK says. */
  const onBack = (v: number[]) => {
    const w = v[ON_BACK];
    if (w < 0.001) return;
    leftQ.copy(left.root.quaternion);
    normal.copy(Z).applyQuaternion(leftQ);
    along.copy(UP).applyQuaternion(leftQ);
    clapAt
      .copy(left.root.position)
      .addScaledVector(normal, UP_GAP)
      .addScaledVector(along, UP_AHEAD)
      .addScaledVector(X.clone().applyQuaternion(leftQ), UP_SIDE);
    // Palm up like the left hand (the left is its mirror image), turned across it, tipped, rolled thumb up.
    backQ.copy(leftQ).multiply(flipTilt.setFromAxisAngle(Z, UP_YAW));
    backQ.multiply(flipTilt.setFromAxisAngle(X, UP_TILT)).multiply(flipTilt.setFromAxisAngle(UP, UP_ROLL));
    right.root.position.lerp(clapAt, w);
    right.root.quaternion.slerp(backQ, w);
    right.root.updateMatrixWorld(true);
  };

  const base = new T.Vector3();
  const plane = new T.Vector3();
  const toBone = new T.Matrix4();
  const flatTurn = new T.Quaternion();
  /** Swing the thumb back, at its base, until it lies in line with the palm instead of in front of it. */
  const flattenThumb = (h: Hand, w: number) => {
    if (w < 0.001) return;
    const joint = h.thumb[0];
    h.root.updateMatrixWorld(true);
    // In the hand's own frame (palm towards +z).
    h.root.worldToLocal(joint.getWorldPosition(base));
    h.root.worldToLocal(h.thumbTip.getWorldPosition(tip));
    h.root.worldToLocal(h.fingers[1][0].getWorldPosition(plane));
    const length = tip.distanceTo(base);
    const drop = plane.z - 0.05 - base.z;
    const across = length * length - drop * drop;
    if (across <= 0) return;
    target.set(tip.x - base.x, tip.y - base.y, 0).setLength(Math.sqrt(across)).add(base);
    target.z = base.z + drop;
    // Into the space of the joint's parent, where its turn is made.
    toBone.copy(joint.parent!.matrixWorld).invert().multiply(h.root.matrixWorld);
    tip.applyMatrix4(toBone).sub(joint.position).normalize();
    target.applyMatrix4(toBone).sub(joint.position).normalize();
    flatTurn.setFromUnitVectors(tip, target);
    joint.quaternion.premultiply(still.slerp(flatTurn, w));
    still.identity();
    h.root.updateMatrixWorld(true);
  };

  /** Move the right hand so its tapping fingertip (or thumb) is over the middle of the left palm, LIFT above it. */
  const overPalm = (v: number[]) => {
    const w = v[ON_PALM];
    let sum = 0;
    tip.set(0, 0, 0);
    for (let f = 0; f < 4; f++) {
      if (v[TAP0 + f] < 0.001) continue;
      tip.addScaledVector(right.fingerTips[f].getWorldPosition(at), v[TAP0 + f]);
      sum += v[TAP0 + f];
    }
    if (v[TAP_THUMB] >= 0.001) {
      tip.addScaledVector(right.thumbTip.getWorldPosition(at), v[TAP_THUMB]);
      sum += v[TAP_THUMB];
    }
    if (w < 0.001 || !sum) return;
    tip.divideScalar(sum);
    // Between the middle knuckle and the wrist, on the skin of the palm.
    left.fingers[1][0].getWorldPosition(palm).lerp(left.root.getWorldPosition(at), 0.45);
    normal.copy(Z).applyQuaternion(left.root.quaternion);
    let extra = TAP_LIFT[4] * v[TAP_THUMB];
    for (let f = 0; f < 4; f++) extra += TAP_LIFT[f] * v[TAP0 + f];
    palm.addScaledVector(normal, PALM_SKIN + v[LIFT] + extra / sum);
    right.root.position.addScaledVector(palm.sub(tip), w);
    right.root.updateMatrixWorld(true);
  };

  const mix = (a: number[], b: number[], t: number) => a.map((x, i) => lerp(x, b[i], t));

  let raf = 0;
  let last = performance.now();
  let visible = true;
  /** One step of the animation, `now` in milliseconds. */
  const step = (now: number) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = Math.max(last, now);
    const s = live.current;
    const n = s.moves.length;
    let tR: number[];
    let tL: number[];
    if (s.playing && s.beat >= 0 && n) {
      // Each move lands on its beat: the first half of a beat holds this move a moment, then goes
      // to where the next move starts; the second half carries out the next move.
      const t = Math.min(1, (now - s.beatAt) / 1000 / s.beatSeconds);
      const move = s.moves[s.beat];
      const next = s.moves[(s.beat + 1) % n];
      if (t < 0.5) {
        const m = t < 0.08 ? 0 : easeOut((t - 0.08) / 0.42);
        tR = mix(rightTarget(move, 1), rightTarget(next, 0), m);
        tL = mix(leftTarget(move, 1), leftTarget(next, 0), m);
      } else {
        const a = easeIn((t - 0.5) / 0.5);
        tR = rightTarget(next, a);
        tL = leftTarget(next, a);
      }
    } else {
      const period = s.slow ? 2.8 : 1.4;
      const move = s.moves[s.selected] ?? "Clap";
      const a = loopShape(((now / 1000) % period) / period);
      tR = rightTarget(move, a);
      tL = leftTarget(move, a);
    }
    const k = 1 - Math.exp(-dt * (s.playing ? 26 : 14));
    for (let i = 0; i < SIZE; i++) {
      cur.R[i] += (tR[i] - cur.R[i]) * k;
      cur.L[i] += (tL[i] - cur.L[i]) * k;
    }
    place(left, cur.L);
    flattenThumb(left, cur.L[FLAT]);
    place(right, cur.R);
    onLeft(cur.R);
    onBack(cur.R);
    flattenThumb(right, cur.R[FLAT]);
    touchThumb(cur.R);
    overPalm(cur.R);
    controls.update();
    renderer.render(scene, camera);
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (visible) step(now);
    else last = now;
  };
  raf = requestAnimationFrame(frame);

  // Don't draw while the hands are off screen.
  const seen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  seen.observe(box);

  return {
    reset: () => controls.reset(),
    dispose: () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      resize.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const mesh = o as import("three").Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/* ---------- The panel ---------- */

/** The move in a few words (all that shows while the tala plays), and how to do it (shown when stopped). */
function howTo(move: string, isSam: boolean, system: TalaSystem) {
  if (move === "Clap")
    return {
      title: system === "carnatic" ? "Clap" : "Clap · Tali",
      text: `${isSam ? (system === "carnatic" ? "Sama, the first beat. " : "Sam, the first beat. ") : ""}Hold the left palm up and clap the fingers of the right hand flat onto it, light and crisp.`,
    };
  if (move === PALM_UP)
    return { title: "Wave · palm up", text: "The Druta's second beat, without a sound. Turn the right hand over, palm up, and rest its back in the left palm." };
  if (move === "Pause") return { title: "Pause", text: "A silent beat. Hold the right hand still over the left palm and count it to yourself." };
  if (move === "Thumb") return { title: "Thumb on the palm", text: "Keep the left palm up. Tap the tip of your right thumb down onto it." };
  if (move === "Wave")
    return { title: "Wave · Khali", text: "No clap on khali. Turn the right hand out, thumb up, and lift it off the left palm, without a sound." };
  if (move.startsWith(AIR)) {
    const finger = move.slice(AIR.length);
    return {
      title: `${finger} finger to thumb`,
      text: `After khali the counts stay off the palm. Keep the right hand up and away, and touch the tip of your ${finger.toLowerCase()} finger to your thumb.`,
    };
  }
  if (FINGERS.includes(move))
    return {
      title: `${move} finger on the palm`,
      text: `${system === "carnatic" ? "The Laghu's counts start from the little finger. " : ""}Keep the left palm up. Tap the tip of your right ${move.toLowerCase()} finger down onto it.`,
    };
  return { title: move, text: "" };
}

export default function HandStage({
  system,
  hands,
  groups,
  marks,
  beat,
  playing,
  beatSeconds,
  selected,
  onSelect,
}: {
  system: TalaSystem;
  hands: string[];
  groups: number[];
  marks: string[];
  beat: number;
  playing: boolean;
  beatSeconds: number;
  selected: number;
  onSelect: (b: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [slow, setSlow] = useState(false);
  const scene = useRef<{ reset: () => void; dispose: () => void } | null>(null);
  const moves = movesOf(hands, system);
  const live = useRef<Live>({ moves, beat, playing, beatSeconds, selected, slow, beatAt: 0 });
  const lastBeat = useRef(beat);
  if (beat !== lastBeat.current) {
    lastBeat.current = beat;
    live.current.beatAt = typeof performance !== "undefined" ? performance.now() : 0;
  }
  Object.assign(live.current, { moves, beat, playing, beatSeconds, selected, slow });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSlow(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [T, controls, loader, utils] = await Promise.all([
          import("three"),
          import("three/addons/controls/OrbitControls.js"),
          import("three/addons/loaders/GLTFLoader.js"),
          import("three/addons/utils/SkeletonUtils.js"),
        ]);
        const gltf = await new loader.GLTFLoader().loadAsync(MODEL);
        if (cancelled || !box.current) return;
        scene.current = startScene(T, { OrbitControls: controls.OrbitControls, clone: utils.clone }, gltf.scene, box.current, live);
        setState("ready");
      } catch (e) {
        console.error(e);
        if (!cancelled) setState("failed");
      }
    })();
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const n = hands.length;
  const shown = playing && beat >= 0 ? beat : selected;
  const now = howTo(moves[shown] ?? "", shown === 0, system);
  // The details stay on the picked beat while playing (they're hidden then), so their height holds still.
  let g = 0;
  for (let at = 0; g < groups.length && at + groups[g] <= selected; g++) at += groups[g];
  const mark = marks[g] ?? "";
  const how = howTo(moves[selected] ?? "", selected === 0, system);

  return (
    // While playing, on a phone the stage sticks under the header so the hands stay in view as the beats below are read.
    <div className="hand-stage" data-playing={playing || undefined}>
      <div className="hand-stage__view" data-state={state}>
        <div ref={box} className="hand-stage__canvas" aria-hidden="true" />
        {state !== "ready" && (
          <div className="hand-stage__still" aria-hidden="true">
            <HandGesture action={hands[shown] ?? "Clap"} />
          </div>
        )}
        {state === "ready" && (
          <>
            <span className="hand-stage__hint">Drag to turn the hands</span>
            <button type="button" className="hand-stage__reset" onClick={() => scene.current?.reset()}>
              Reset view
            </button>
          </>
        )}
      </div>

      {/* While the tala plays only the move shows, big; stopped, the beat, how to do it and the controls.
          Beside the hands both sit in the same cell, so nothing moves when Play is pressed; on a phone,
          where they sit below the hands, the details fold away while playing to keep the card small. */}
      <div className="hand-stage__info" data-playing={playing || undefined}>
        <p className="hand-stage__now">{now.title}</p>
        <div className="hand-stage__detail" aria-live="polite">
          <span className="hand-stage__beat">
            Beat {selected + 1} of {n}
            {system === "carnatic"
              ? mark && ` · ${mark}`
              : ` · Vibhag ${g + 1}${mark && ` (${mark === "X" ? "sam" : mark === "0" ? "khali" : `tali ${mark}`})`}`}
          </span>
          <h3 className="hand-stage__title">{how.title}</h3>
          <p className="hand-stage__text">{how.text}</p>
          <div className="hand-stage__nav">
            <button type="button" onClick={() => onSelect((selected - 1 + n) % n)} disabled={playing} aria-label="Previous beat">
              ‹ Beat
            </button>
            <button type="button" onClick={() => onSelect((selected + 1) % n)} disabled={playing} aria-label="Next beat">
              Beat ›
            </button>
            <label className="hand-stage__slow">
              <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />
              Slow motion
            </label>
          </div>
          <p className="hand-stage__tip">
            Step through the beats with ‹ Beat ›, or pick one in the hand chart below. Press Play and the hands keep the tala with you.
          </p>
        </div>
      </div>
    </div>
  );
}
