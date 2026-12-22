"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Kathak tatkar in 3D: two feet with ghungroo, striking the floor on each beat as the footwork says.
 * The foot is cut from the CC0 MakeHuman base mesh (public/models/feet), mirrored for the left. Seen from the front, facing the dancer: their right foot is on the viewer's left.
 */

type Three = typeof import("three");
type Obj3 = import("three").Object3D;

const MODEL = "/models/feet/right.obj";

/** One strike of tatkar: which foot (none for a pause), and whether it is a heel tap rather than a flat strike. */
export type Step = { foot: "R" | "L" | null; heel: boolean };
/** A beat's strikes, spread evenly through the beat: one, or several (dhage is two, tirakita four). */
export type Beat = Step[];

const stepOf = (c: string): Step => (c === "-" ? { foot: null, heel: false } : { foot: c.toUpperCase() === "R" ? "R" : "L", heel: c === c.toLowerCase() });

/**
 * R and L are a flat strike of the right or left foot; r and l a tap of that foot's heel; - a pause.
 * Written with spaces between beats ("R L RL RLRL"), a beat can hold several strikes; without
 * spaces each letter is a beat.
 */
export const stepsOf = (footwork: string): Beat[] => (footwork.trim().includes(" ") ? footwork.trim().split(/\s+/) : [...footwork]).map((beat) => [...beat].map(stepOf));

const footName = (s: Step) => (s.foot === "R" ? "Right" : s.foot === "L" ? "Left" : "Pause");

/** A step in a few letters: "R", "L heel", "Pause". */
export const stepLabel = (s: Step) => (s.foot ? `${s.foot}${s.heel ? " heel" : ""}` : "Pause");

/** A beat in a few letters: "R", "L heel", "Pause", or its strikes in turn, "R L R L". */
export const beatLabel = (beat: Beat) => (beat.length === 1 ? stepLabel(beat[0]) : beat.map((s) => (s.foot ? `${s.foot}${s.heel ? "h" : ""}` : "–")).join(" "));

/* ---------- Model ---------- */

// The model is a right foot: toes along +z, sole on y = 0, big toe towards +x (it is 8 units long).
// The leg rises at (0.2, -3.1), with the ankle joint 2.37 up. In a heel tap the foot bends up at the ankle.
const SCALE = 0.2;
const LEG_X = 0.2;
const LEG_Z = -3.1;
const ANKLE_Y = 2.37;
/** Points round the bottom of the heel (y, z in model units), kept on the floor as the foot bends. */
const HEEL_PTS = [
  [0, -4.06],
  [0.15, -4.63],
  [0.3, -4.74],
  [0.6, -5.03],
];
/** How far apart the feet stand, and how much their toes turn out. The dancer faces +z, so their right is -x. */
const APART = 0.5;
const TURN_OUT = 0.12;
/** A flat strike lifts the foot this high. In a heel tap the foot lifts less, bends its toes up by TOES (radians) at the ankle, and lands on the heel. */
const LIFT = 0.2;
const HEEL_LIFT = 0.45;
const TOES = 0.5;


const SKIN = "#b87a52";
const GOLD = "#d4a02f";

type Foot = {
  root: import("three").Group;
  /** Lifts the foot. */
  pivot: import("three").Group;
  /** How far the foot is bent up at the ankle, in radians (read by its skin's shader). */
  flex: { value: number };
  bells: import("three").Group;
  ring: import("three").Mesh<import("three").RingGeometry, import("three").MeshBasicMaterial>;
  heelRing: import("three").Mesh<import("three").RingGeometry, import("three").MeshBasicMaterial>;
  shadow: import("three").Mesh<import("three").PlaneGeometry, import("three").MeshBasicMaterial>;
  lift: number;
  toes: number;
  struckAt: number;
  struckHeel: boolean;
};

/**
 * The skin, bending the foot up at the ankle by `flex`: everything below the ankle turns about it, the
 * leg above stays, and the band between blends, as a joint does.
 */
function footSkin(T: Three, flex: { value: number }) {
  const skin = new T.MeshPhysicalMaterial({ color: SKIN, roughness: 0.5, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new T.Color("#ffc3a6"), clearcoat: 0.06, clearcoatRoughness: 0.6 });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.flex = flex;
    const bend = (v: string, from: string) =>
      `{ float w = 1.0 - smoothstep(${(ANKLE_Y - 0.7).toFixed(2)}, ${(ANKLE_Y + 0.9).toFixed(2)}, position.y); float a = -flex * w; float c = cos(a), s = sin(a);` +
      ` vec3 q = ${from}; ${v} = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z); }`;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float flex;")
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${bend("objectNormal", "objectNormal")}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${bend("transformed", `transformed - vec3(0.0, ${ANKLE_Y.toFixed(2)}, ${LEG_Z.toFixed(2)})`)}\ntransformed += vec3(0.0, ${ANKLE_Y.toFixed(2)}, ${LEG_Z.toFixed(2)});`,
      );
  };
  return skin;
}

/** How far the heel would sink below the floor with the foot bent up by `flex`, in model units. */
function heelSink(flex: number) {
  const c = Math.cos(-flex);
  const s = Math.sin(-flex);
  let sink = 0;
  for (const [y, z] of HEEL_PTS) {
    const qy = y - ANKLE_Y;
    const qz = z - LEG_Z;
    sink = Math.max(sink, -(c * qy - s * qz + ANKLE_Y));
  }
  return sink;
}

function makeFoot(T: Three, model: Obj3, left: boolean, shadowTex: import("three").Texture): Foot {
  const root = new T.Group();
  root.position.x = left ? APART : -APART;
  root.rotation.y = left ? TURN_OUT : -TURN_OUT;
  if (left) root.scale.x = -1;

  // The foot hangs inside `pivot`, which lifts it, with its leg at the root's origin.
  const pivot = new T.Group();
  root.add(pivot);
  const inner = new T.Group();
  pivot.add(inner);
  const flex = { value: 0 };
  const skin = footSkin(T, flex);
  const foot = model.clone();
  foot.scale.setScalar(SCALE);
  foot.position.set(-LEG_X * SCALE, 0, -LEG_Z * SCALE);
  foot.traverse((o) => {
    const m = o as import("three").Mesh;
    if (m.isMesh) m.material = skin;
  });
  inner.add(foot);

  // The hem of a churidar over the top of the leg, and ghungroo: rows of bells sewn close on a dark pad round the ankle.
  const hem = new T.Mesh(new T.CylinderGeometry(0.31, 0.34, 0.3, 32), new T.MeshStandardMaterial({ color: "#6d1f33", roughness: 0.85 }));
  hem.position.y = 1.12;
  inner.add(hem);
  const bells = new T.Group();
  bells.position.y = 0.72;
  inner.add(bells);
  const pad = new T.Mesh(new T.CylinderGeometry(0.3, 0.31, 0.5, 36, 1, true), new T.MeshStandardMaterial({ color: "#1d1a24", roughness: 0.8, side: T.DoubleSide }));
  bells.add(pad);
  const bellGeo = new T.SphereGeometry(0.036, 12, 8);
  const bellMat = new T.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.28 });
  const rows = Array.from({ length: 6 }, (_, i) => ({ y: 0.2 - i * 0.075, r: 0.32 + i * 0.003, n: 26, off: (i % 2) * 0.5 }));
  for (const row of rows) {
    const set = new T.InstancedMesh(bellGeo, bellMat, row.n);
    const m = new T.Matrix4();
    for (let i = 0; i < row.n; i++) {
      const a = ((i + row.off) / row.n) * Math.PI * 2;
      m.makeTranslation(Math.cos(a) * row.r, row.y, Math.sin(a) * row.r);
      set.setMatrixAt(i, m);
    }
    bells.add(set);
  }

  // A soft shadow under the foot that fades as it lifts, and gold rings that spread where it strikes.
  const shadow = new T.Mesh(new T.PlaneGeometry(0.85, 1.9), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, 0.45);
  root.add(shadow);
  const ringMat = () => new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
  const ring = new T.Mesh(new T.RingGeometry(0.52, 0.6, 48), ringMat());
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.008, 0.45);
  ring.scale.set(0.75, 1.35, 1);
  root.add(ring);
  const heelRing = new T.Mesh(new T.RingGeometry(0.2, 0.26, 40), ringMat());
  heelRing.rotation.x = -Math.PI / 2;
  heelRing.position.set(0, 0.008, (-4.4 - LEG_Z) * SCALE);
  root.add(heelRing);

  return { root, pivot, flex, bells, ring, heelRing, shadow, lift: 0, toes: 0, struckAt: -1e9, struckHeel: false };
}

/** A soft round shadow, drawn once. */
function shadowTexture(T: Three) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(60,25,15,0.55)");
  grad.addColorStop(1, "rgba(60,25,15,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

/** A letter lying on the floor in front of a foot. */
function floorLetter(T: Three, letter: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#7a2333";
  g.font = "700 84px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(letter, 64, 70);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(0.34, 0.34), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/* ---------- Scene ---------- */

type Live = { steps: Beat[]; beat: number; playing: boolean; beatSeconds: number; selected: number; slow: boolean; beatAt: number };

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeIn = (t: number) => t * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** The toes in a heel tap, `t` beats after the heel lands: still up a moment, then laid back down. */
const toesAfter = (t: number) => (t < 0 ? 0 : t < 0.3 ? 1 : 1 - easeOut(clamp01((t - 0.3) / 0.4)));

type Strike = { t: number; step: Step; gap: number };

/**
 * Every strike of a cycle of `beats`, at its time in beats (shifted by `offset`), with how long
 * since the same foot last struck, which limits how high it can rise before this one.
 */
function strikesOf(beats: Beat[], offset: number): Strike[] {
  const n = beats.length;
  const out: Strike[] = [];
  beats.forEach((beat, b) => beat.forEach((step, j) => step.foot && out.push({ t: (b + j / beat.length + offset) % n, step, gap: n })));
  for (const e of out)
    for (const o of out) {
      if (o === e || o.step.foot !== e.step.foot) continue;
      const d = (((e.t - o.t) % n) + n) % n;
      if (d > 0 && d < e.gap) e.gap = d;
    }
  return out;
}

/** How far a foot is raised for its strike `t` of the way through the time before it lands (0 down, 1 at the top). */
function raise(t: number) {
  if (t <= 0 || t >= 1) return 0;
  return t < 0.72 ? easeOut(t / 0.72) : 1 - easeIn((t - 0.72) / 0.28);
}

function startScene(T: Three, OrbitControls: typeof import("three/addons/controls/OrbitControls.js").OrbitControls, model: Obj3, box: HTMLDivElement, live: { current: Live }) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  box.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 50);
  // In front of the dancer, facing them.
  camera.position.set(0, 2.55, 4.7);
  scene.add(new T.HemisphereLight(0xfff4e6, 0x6b3a2a, 1.3));
  const key = new T.DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 4, 3);
  scene.add(key);
  const fill = new T.DirectionalLight(0xffd8b0, 0.7);
  fill.position.set(-3, 1, 2);
  scene.add(fill);

  // A round wooden practice floor.
  const floor = new T.Mesh(new T.CircleGeometry(1.75, 64), new T.MeshStandardMaterial({ color: "#e8cfa6", roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.scale.y = 0.82;
  floor.position.z = 0.3;
  scene.add(floor);
  const edge = new T.Mesh(new T.RingGeometry(1.72, 1.75, 96), new T.MeshBasicMaterial({ color: GOLD, side: T.DoubleSide }));
  edge.rotation.x = -Math.PI / 2;
  edge.scale.y = 0.82;
  edge.position.set(0, 0.002, 0.3);
  scene.add(edge);

  const shadowTex = shadowTexture(T);
  const feet = { R: makeFoot(T, model, false, shadowTex), L: makeFoot(T, model, true, shadowTex) };
  scene.add(feet.R.root, feet.L.root);
  for (const [side, x] of [
    ["R", -APART],
    ["L", APART],
  ] as const) {
    const letter = floorLetter(T, side);
    letter.position.set(x + (side === "R" ? -0.25 : 0.25), 0.006, 1.45);
    scene.add(letter);
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.45, 0.25);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.45;
  controls.minAzimuthAngle = -1.3;
  controls.maxAzimuthAngle = 1.3;
  controls.update();
  renderer.domElement.style.touchAction = "pan-y";

  const baseDistance = camera.position.distanceTo(controls.target);
  const fit = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const distance = baseDistance * Math.max(1, 1.45 / camera.aspect);
    camera.position.sub(controls.target).setLength(distance).add(controls.target);
    controls.update();
    controls.saveState();
  };
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(box);

  /** Where in the cycle (in beats) the last frame was, to catch every strike passed since. */
  let lastAt = -1;
  let strikes: Strike[] = [];
  let strikesFor: unknown = null;
  let raf = 0;
  let last = performance.now();
  let visible = true;

  const step = (now: number) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = Math.max(last, now);
    const s = live.current;
    const n = s.steps.length;
    const target = { R: { lift: 0, toes: 0 }, L: { lift: 0, toes: 0 } };
    /** Sets a foot's pose for a strike `u` of the way to landing (0 to 1), or `after` beats after it landed. */
    const pose = (st: Step, u: number, after: number, size: number) => {
      if (!st.foot) return;
      const f = target[st.foot];
      if (!st.heel) f.lift = Math.max(f.lift, raise(u) * size);
      else {
        // Heel tap: the foot lifts a little with the toes up, lands on the heel, and the toes come down after.
        f.lift = Math.max(f.lift, raise(u) * HEEL_LIFT * size);
        f.toes = Math.max(f.toes, u > 0 && u < 1 ? easeOut(clamp01(u / 0.6)) : toesAfter(after));
      }
    };
    // Playing, the whole cycle; stopped, the chosen beat over and over, its first strike 0.7 of the way round.
    let beats: Beat[];
    let at: number;
    if (s.playing && s.beat >= 0 && n) {
      beats = s.steps;
      at = s.beat + Math.min(1.2, (now - s.beatAt) / 1000 / s.beatSeconds);
    } else {
      beats = [s.steps[s.selected] ?? s.steps[0] ?? []];
      const period = s.slow ? 2.4 : 1.3;
      at = ((now / 1000) % period) / period;
    }
    const playingNow = s.playing && s.beat >= 0 && n > 0;
    const key = playingNow ? s.steps : beats[0];
    if (key !== strikesFor) {
      strikesFor = key;
      strikes = strikesOf(beats, playingNow ? 0 : 0.7);
      lastAt = -1;
    }
    const cycle = beats.length;
    const wrap = (d: number) => ((d % cycle) + cycle) % cycle;
    at = wrap(at);
    for (const e of strikes) {
      // Each foot rises for its strike over most of the time since its last one (at most 0.7 of a beat),
      // and less high when strikes come quickly.
      const rise = Math.min(0.7, 0.8 * e.gap);
      const size = Math.max(0.45, Math.min(1, rise / 0.6));
      const ahead = wrap(e.t - at);
      const since = wrap(at - e.t);
      if (ahead > 0 && ahead < rise) pose(e.step, (rise - ahead) / rise, -1, size);
      else if (since < Math.min(1, 0.9 * e.gap)) pose(e.step, 1, since, size);
      // A strike passed since the last frame: its ring and the ghungroo.
      if (lastAt >= 0 && e.step.foot) {
        const moved = wrap(at - lastAt);
        const to = wrap(e.t - lastAt);
        if (moved < cycle / 2 && to > 0 && to <= moved) {
          feet[e.step.foot].struckAt = now;
          feet[e.step.foot].struckHeel = e.step.heel;
        }
      }
    }
    lastAt = at;
    // Follow closely, so a strike lands sharply but a jump (play, stop, a new tala) never snaps.
    const k = 1 - Math.exp(-dt * 45);
    for (const side of ["R", "L"] as const) {
      const f = feet[side];
      f.lift += (target[side].lift - f.lift) * k;
      f.toes += (target[side].toes - f.toes) * k;
      f.flex.value = f.toes * TOES;
      // Bent up at the ankle, the heel would dip into the floor: raise the foot just enough to keep it on top.
      f.pivot.position.y = f.lift * LIFT + heelSink(f.flex.value) * SCALE;
      f.shadow.material.opacity = 0.55 * (1 - 0.6 * f.lift);
      f.shadow.scale.setScalar(1 + 0.25 * f.lift);
      // The strike: a gold ring spreads from the sole (or the heel), and the ghungroo shiver.
      const since = (now - f.struckAt) / 1000;
      const fade = clamp01(1 - since / 0.45);
      const ring = f.struckHeel ? f.heelRing : f.ring;
      const other = f.struckHeel ? f.ring : f.heelRing;
      ring.material.opacity = 0.85 * fade;
      const grow = 1 + 0.45 * (1 - fade);
      ring.scale.set((f.struckHeel ? 1 : 0.75) * grow, (f.struckHeel ? 1 : 1.35) * grow, 1);
      other.material.opacity = 0;
      f.bells.rotation.y = 0.12 * Math.sin(since * 70) * Math.exp(-since * 10) * (since >= 0 ? 1 : 0);
    }
    controls.update();
    renderer.render(scene, camera);
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (visible) step(now);
    else last = now;
  };
  raf = requestAnimationFrame(frame);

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
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
            (m as import("three").MeshBasicMaterial).map?.dispose();
            m.dispose();
          });
        }
      });
      shadowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/* ---------- The panel ---------- */

function howTo(beat: Beat | undefined, isSam: boolean) {
  if (!beat?.length) return { title: "", text: "" };
  if (beat.length > 1) {
    const names = beat.map((s) => (s.foot ? `${footName(s).toLowerCase()}${s.heel ? " heel" : ""}` : "pause"));
    const count = ["", "", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"][beat.length] ?? String(beat.length);
    return {
      title: names.map((w, i) => (i ? w : w[0].toUpperCase() + w.slice(1))).join(", "),
      text: `${isSam ? "Sam, the first beat. " : ""}${count} quick strikes in this one beat, evenly spaced: ${names.join(", ")}. Keep them small, light and even, so each is heard.`,
    };
  }
  const step = beat[0];
  if (!step.foot) return { title: "Pause", text: `${isSam ? "Sam, the first beat. " : ""}A silent beat: both feet stay flat on the floor. Count it to yourself and keep the tala going.` };
  const foot = footName(step).toLowerCase();
  return step.heel
    ? {
        title: `${footName(step)} heel`,
        text: `${isSam ? "Sam, the first beat. " : ""}Raise the toes and the front of the ${foot} foot and strike the floor with the heel alone, toes still up: a lighter sound than a full strike.`,
      }
    : {
        title: `${footName(step)} foot`,
        text: `${isSam ? "Sam, the first beat. " : ""}Lift the ${foot} foot a little and strike the floor with the whole sole, flat, so the ghungroo ring with the theka.`,
      };
}

/** A footprint, all of it for a flat strike or just the heel for a heel tap; the left one mirrored. */
export function FootPrint({ step, small }: { step: Step; small?: boolean }) {
  const w = small ? 13 : 26;
  const h = small ? 21 : 42;
  // A pause: a rest mark, no foot.
  if (!step.foot)
    return (
      <svg viewBox="0 0 40 64" width={w} height={h} aria-hidden="true">
        <path d="M10 32h20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  const mirror = step.foot === "L";
  return (
    <svg viewBox="0 0 40 64" width={w} height={h} aria-hidden="true" style={mirror ? { transform: "scaleX(-1)" } : undefined}>
      <g fill={step.heel ? "none" : "currentColor"} stroke="currentColor" strokeWidth="2">
        <path d="M14 22c-4 8-6 18-4 27 2 9 8 13 14 12 6-1 8-8 7-16-1-7-3-12-2-19 1-6-1-9-6-9s-7 2-9 5z" />
        <circle cx="12" cy="11" r="4.2" />
        <circle cx="19.5" cy="7" r="3.2" />
        <circle cx="25.5" cy="7.5" r="2.7" />
        <circle cx="30" cy="10" r="2.3" />
        <circle cx="33" cy="14" r="2" />
      </g>
      {step.heel && <ellipse cx="21" cy="52" rx="9" ry="9" fill="currentColor" />}
    </svg>
  );
}

/** The footwork beat by beat, a row for each vibhag, as the hand chart is laid out. */
export function FootChart({ steps, groups, marks, bols, beat, selected, onSelect }: { steps: Beat[]; groups: number[]; marks: string[]; bols: string[]; beat: number; selected: number | null; onSelect: (b: number) => void }) {
  let at = 0;
  return (
    <div className="metronome__hands" role="img" aria-label={`The footwork: ${steps.map((b) => b.map((s) => (s.foot ? `${footName(s)}${s.heel ? " heel" : ""}` : "pause")).join(" ")).join(", ")}`}>
      {groups.map((size, g) => {
        const start = at;
        at += size;
        const mark = marks[g] ?? "";
        return (
          <div
            key={start}
            className="metronome__hands-part"
            data-kind={mark === "0" ? "wave" : "clap"}
            style={{ "--cols": size <= 5 ? size : Math.ceil(size / 2), "--size": size } as CSSProperties}
          >
            <div className="metronome__hands-head">
              <span className="metronome__map-sign">{mark}</span>
              <span>{mark === "0" ? "Khali" : "Tali"}</span>
            </div>
            <div className="metronome__hands-beats">
              {Array.from({ length: size }, (_, i) => start + i).map((b) => {
                const strikes = steps[b] ?? [];
                const st = strikes[0] ?? { foot: null, heel: false };
                const single = strikes.length === 1;
                return (
                  <button
                    key={b}
                    type="button"
                    className="metronome__hand metronome__foot"
                    data-active={b === beat || undefined}
                    data-heel={(single && st.heel) || undefined}
                    data-pause={(single && !st.foot) || undefined}
                    aria-pressed={selected === b}
                    aria-label={`Beat ${b + 1}, ${bols[b] ?? ""}: ${strikes.map((s) => (s.foot ? `${footName(s)} ${s.heel ? "heel" : "foot"}` : "pause")).join(", ")}. Show it in 3D`}
                    onClick={() => onSelect(b)}
                  >
                    {single ? (
                      <FootPrint step={st} />
                    ) : (
                      <span className="metronome__foot-run">
                        {strikes.map((s, i) => (
                          <FootPrint key={i} step={s} small />
                        ))}
                      </span>
                    )}
                    <span className="metronome__hand-name">{beatLabel(strikes)}</span>
                    <span className="metronome__hand-num">{b + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function FeetStage({
  steps,
  groups,
  marks,
  beat,
  playing,
  beatSeconds,
  selected,
  onSelect,
}: {
  steps: Beat[];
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
  const live = useRef<Live>({ steps, beat, playing, beatSeconds, selected, slow, beatAt: 0 });
  const lastBeat = useRef(beat);
  if (beat !== lastBeat.current) {
    lastBeat.current = beat;
    live.current.beatAt = typeof performance !== "undefined" ? performance.now() : 0;
  }
  Object.assign(live.current, { steps, beat, playing, beatSeconds, selected, slow });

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
          import("three/addons/loaders/OBJLoader.js"),
          import("three/addons/utils/BufferGeometryUtils.js"),
        ]);
        const obj = await new loader.OBJLoader().loadAsync(MODEL);
        obj.traverse((o) => {
          const m = o as import("three").Mesh;
          if (!m.isMesh) return;
          let g = m.geometry.clone();
          g.deleteAttribute("normal");
          g.deleteAttribute("uv");
          g = utils.mergeVertices(g);
          g.computeVertexNormals();
          m.geometry = g;
        });
        if (cancelled || !box.current) return;
        scene.current = startScene(T, controls.OrbitControls, obj, box.current, live);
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

  const n = steps.length;
  const shown = playing && beat >= 0 ? beat : selected;
  const now = howTo(steps[shown], shown === 0);
  let g = 0;
  for (let at = 0; g < groups.length && at + groups[g] <= selected; g++) at += groups[g];
  const mark = marks[g] ?? "";
  const how = howTo(steps[selected], selected === 0);

  return (
    <div className="hand-stage feet-stage" data-playing={playing || undefined}>
      <div className="hand-stage__view" data-state={state}>
        <div ref={box} className="hand-stage__canvas" aria-hidden="true" />
        {state !== "ready" && (
          <div className="hand-stage__still" aria-hidden="true">
            {steps[shown]?.[0] && <FootPrint step={steps[shown][0]} />}
          </div>
        )}
        {state === "ready" && (
          <>
            <span className="hand-stage__hint">Drag to turn the feet</span>
            <button type="button" className="hand-stage__reset" onClick={() => scene.current?.reset()}>
              Reset view
            </button>
          </>
        )}
      </div>

      <div className="hand-stage__info" data-playing={playing || undefined}>
        <p className="hand-stage__now">{now.title}</p>
        <div className="hand-stage__detail" aria-live="polite">
          <span className="hand-stage__beat">
            Beat {selected + 1} of {n} · Vibhag {g + 1}
            {mark && ` (${mark === "X" ? "sam" : mark === "0" ? "khali" : `tali ${mark}`})`}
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
          <p className="hand-stage__tip">Step through the beats with ‹ Beat ›, or pick one in the footwork chart below. Press Play and the feet keep the tala with the theka.</p>
        </div>
      </div>
    </div>
  );
}
