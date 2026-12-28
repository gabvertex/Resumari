import * as THREE from "three";
import { createActs, type Act, type Line } from "./acts";
import { canvasTexture, createClay, pause, puff, roundedRect, roundedShape } from "./helpers";

// Il logo di Resumari modellato nella plastilina: foglio con l'angolo piegato,
// quadratino, quattro righe e due stelle. Unità di scena: il foglio è alto 4,1.
const HALF_W = 1.65;
const HALF_H = 2.05;
const FOLD = 0.95;
const THICK = 0.5; // metà spessore
const FACE_Z = 0.1;

// Posa di riposo: si vedono il fianco e il bordo in basso. A destra e a sinistra
// è allo specchio, così il foglio guarda sempre verso il testo.
const REST = { x: -0.2, y: -0.42, z: -0.07 };

const DIM = new THREE.Color("#d8b4fe");
const BRIGHT = new THREE.Color("#8b2cf0");

/** Dove si trova il lettore (vedi `pathAt`) e quanti giri in più ha chiesto. */
export type Track = () => { progress: number; spins: number };

function dent(x: number, y: number, z: number) {
  const wave = Math.sin(x * 2.1 + y * 1.3) * 0.013 + Math.sin(y * 3.4 - x * 1.7 + z * 4) * 0.01;
  // Ditate vicino ai bordi.
  const thumbs = [[-1.45, -0.9, 0.42], [1.5, 0.15, 0.36], [0.25, -1.95, 0.45], [-0.5, 1.95, 0.4]];
  return thumbs.reduce((sum, [tx, ty, r]) => sum - 0.06 * Math.exp(-((x - tx) ** 2 + (y - ty) ** 2) / (r * r)), wave);
}

function starShape(size: number) {
  const shape = new THREE.Shape();
  const k = size * 0.17;
  shape.moveTo(0, -size);
  shape.quadraticCurveTo(k, -k, size, 0);
  shape.quadraticCurveTo(k, k, 0, size);
  shape.quadraticCurveTo(-k, k, -size, 0);
  shape.quadraticCurveTo(-k, -k, 0, -size);
  return shape;
}

// La stessa scintilla in plastilina: punte tonde, unite da curve verso il centro.
function softStar(size: number) {
  const shape = new THREE.Shape();
  const tip = size * 0.1;
  const at = (angle: number, radius: number, cx = 0, cy = 0) =>
    [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius] as const;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const [cx, cy] = at(angle, size - tip);
    const [nx, ny] = at(angle + Math.PI / 2, size - tip);
    if (i === 0) shape.moveTo(...at(angle - 1.25, tip, cx, cy));
    shape.absarc(cx, cy, tip, angle - 1.25, angle + 1.25, false);
    shape.quadraticCurveTo(...at(angle + Math.PI / 4, size * 0.3), ...at(angle + Math.PI / 2 - 1.25, tip, nx, ny));
  }
  return shape;
}

// Stella con il suo bagliore, bianca: il colore lo dà il materiale.
function sparkleTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 84);
    glow.addColorStop(0, "rgba(255,255,255,0.55)");
    glow.addColorStop(0.4, "rgba(255,255,255,0.16)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    starShape(118).getPoints(20).forEach((p) => ctx.lineTo(128 + p.x, 128 + p.y));
    ctx.fill();
  });
}

function auraTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    glow.addColorStop(0, "rgba(147,51,234,0.5)");
    glow.addColorStop(0.45, "rgba(147,51,234,0.24)");
    glow.addColorStop(0.75, "rgba(147,51,234,0.06)");
    glow.addColorStop(1, "rgba(147,51,234,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
  });
}

interface Sparkle {
  sprite: THREE.Sprite;
  size: number;
  speed: number;
  phase: number;
  heat: number;
}

export interface LogoScene {
  show(act: Act | undefined): void;
  setRunning(running: boolean): void;
  dispose(): void;
}

/** Lancia un'eccezione se il dispositivo non ha WebGL: chi chiama tiene l'immagine. */
export async function createLogoScene(canvas: HTMLCanvasElement, track: Track): Promise<LogoScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const compact = canvas.clientWidth < 520;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 2 : 1.75));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  // Si sposta tutto insieme: foglio, luci, aura e sparkles.
  const stage = new THREE.Group();
  const logo = new THREE.Group();
  scene.add(stage);
  const key = new THREE.DirectionalLight("#fff4ea", 2.5);
  key.position.set(-3.2, 4.6, 7);
  key.target = logo;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(compact ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 2, far: 16 });
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.05;
  const rim = new THREE.DirectionalLight("#d9a6ff", 1.6);
  rim.position.set(4, -1.5, 1.5);
  rim.target = logo;
  stage.add(logo, key, rim, new THREE.HemisphereLight("#ffffff", "#a27be8", 1.75));

  const clay = createClay(logo);
  const add = (geometry: THREE.BufferGeometry, color: string, parent: THREE.Group = logo) => {
    const mesh = new THREE.Mesh(geometry, clay.material({ color }));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Foglio
  const outline = roundedShape([
    [-HALF_W, -HALF_H, 0.62],
    [HALF_W, -HALF_H, 0.62],
    [HALF_W, HALF_H - FOLD, 0.4],
    [HALF_W - FOLD, HALF_H, 0.4],
    [-HALF_W, HALF_H, 0.62],
  ]);
  add(puff(outline, THICK, { power: 6.5, segments: 150, dent }), "#8b45f0").position.z = FACE_Z - THICK;
  await pause();

  // Angolo piegato
  const notchX = HALF_W - FOLD - 0.08;
  const notchY = HALF_H - FOLD - 0.08;
  const flap = roundedShape([
    [notchX, notchY, 0.3],
    [HALF_W - 0.06, notchY, 0.2],
    [notchX, HALF_H - 0.06, 0.2],
  ]);
  add(puff(flap, 0.17, { power: 3.2 }), "#c9a2ff").position.z = FACE_Z - 0.04;

  // Quadratino e righe
  const left = -1.2;
  const lines: Line[] = [];
  const sizes: [width: number, height: number, y: number][] = [
    [0.56, 0.56, 1.06],
    [2.25, 0.27, 0.42],
    [2.25, 0.27, 0.04],
    [1.8, 0.27, -0.34],
    [1.04, 0.27, -0.72],
  ];
  for (const [width, height, y] of sizes) {
    await pause();
    const group = new THREE.Group();
    group.position.set(left + width / 2, y, FACE_Z - 0.02);
    logo.add(group);
    const radius = Math.min(height / 2, 0.2);
    const { material } = add(puff(roundedRect(width, height, radius), 0.12, { power: 4 }), "#fff", group);
    lines.push({ group, material, light: 1, width, left, y });
  }

  // Le due stelle del logo, di plastilina anche loro.
  const stars = ([[-1.45, 1.66, 0.7], [0.94, -1.3, 0.6]] as const).map(([x, y, size]) => {
    const star = add(puff(softStar(size), 0.2, { power: 2.2, segments: 112 }), "#ffdcf6");
    star.position.set(x, y, FACE_Z + 0.08);
    return star;
  });
  // Una più grande sul retro, che si vede quando il foglio gira.
  const back = add(puff(softStar(1.2), 0.26, { power: 2.2, segments: 112 }), "#ffdcf6");
  back.position.z = FACE_Z - 2 * THICK;
  back.rotation.z = 0.2;
  await pause();

  // Aura e sparkles
  const glowing = (map: THREE.Texture) => new THREE.SpriteMaterial({ map, depthWrite: false });
  const aura = new THREE.Sprite(glowing(auraTexture()));
  aura.position.z = -2.5;
  aura.renderOrder = -1;
  stage.add(aura);
  const sparkleMap = sparkleTexture();
  const sparkles: Sparkle[] = [];
  const field = new THREE.Group();
  stage.add(field);
  // Sequenza a bassa discrepanza: distribuzione uniforme e uguale a ogni visita.
  const spread = (i: number, k: number) => (i * k) % 1;
  for (let i = 1; i <= (compact ? 20 : 34); i++) {
    const angle = spread(i, 0.618034) * Math.PI * 2;
    const radius = 1 + spread(i, 0.754878) * 0.28;
    const seed = spread(i, 0.569841);
    const sprite = new THREE.Sprite(glowing(sparkleMap));
    sprite.position.set(Math.cos(angle) * 1.95 * radius, Math.sin(angle) * 2.25 * radius, seed * 2.4 - 1.4);
    field.add(sprite);
    sparkles.push({ sprite, size: 0.16 + seed ** 2 * 0.5, speed: 0.7 + seed * 1.6, phase: seed * 40, heat: 0 });
  }

  const acts = await createActs(logo, lines, clay);

  // Puntatore: -1..1 rispetto al foglio, anche quando è sul testo accanto.
  const pointer = new THREE.Vector2();
  const pointerNdc = new THREE.Vector2(9, 9);
  const centre = new THREE.Vector3();
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    pointerNdc.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    centre.copy(stage.position).project(camera);
    pointer.set((pointerNdc.x - centre.x) * camera.aspect, pointerNdc.y - centre.y);
    // Con il cursore sul testo accanto il foglio torna quasi frontale: la scena resta leggibile.
    const reachable = THREE.MathUtils.clamp(2 - Math.abs(pointer.x), 0.2, 1);
    pointer.clampScalar(-1, 1).multiplyScalar(reachable);
  };
  const onPointerLeave = () => {
    pointer.set(0, 0);
    pointerNdc.set(9, 9);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  let reach = 0;
  let floor = 0;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Accanto al testo il foglio ha metà della larghezza; sul telefono ce l'ha tutta.
    const beside = width >= 1024;
    const half = Math.max(3.1, (beside ? 4.9 : 2.9) / camera.aspect);
    camera.position.z = half / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.updateProjectionMatrix();
    reach = beside ? Math.min(width * 0.24, 440) * ((2 * half) / height) : Math.max(0.35, half * camera.aspect - 2.7);
    // La barra del menu copre la cima della pagina.
    floor = beside ? -0.2 : 0;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const { damp, clamp } = THREE.MathUtils;
  const FULL = Math.PI * 2;
  const projected = new THREE.Vector3();
  const tilt = { x: REST.x, y: 0 };
  let time = 0;
  let last = 0;
  let travel = track().progress;
  let turn = travel * FULL;
  let bend = 0.04;

  const frame = (now: number) => {
    // Dopo una pausa riparte da dove era, senza scatti.
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += delta;

    const { progress, spins } = track();
    const before = travel;
    travel = damp(travel, progress, 5, delta);
    const goal = (progress + spins) * FULL;
    // Saltando da un capo all'altro della pagina basta un giro, non tre.
    turn += Math.trunc((goal - turn) / (FULL * 1.2)) * FULL;
    turn = damp(turn, goal, 4, delta);
    const speed = delta ? (travel - before) / delta : 0;
    const side = Math.cos(travel * Math.PI); // 1 a destra, -1 a sinistra
    const crossing = Math.abs(Math.sin(travel * Math.PI));

    stage.position.set(reach * side, floor + Math.sin(time * 0.9) * 0.06, -1.1 * crossing);
    tilt.x = damp(tilt.x, REST.x - pointer.y * 0.3 + Math.sin(time * 0.7) * 0.04, 5, delta);
    tilt.y = damp(tilt.y, REST.y * side + pointer.x * 0.42 + Math.sin(time * 0.5) * 0.08, 5, delta);
    logo.rotation.set(tilt.x, tilt.y + turn, REST.z * side - clamp(speed * 0.12, -0.25, 0.25));
    // Correndo si piega, poi torna in forma.
    bend = damp(bend, 0.035 + Math.sin(time * 1.1) * 0.012 + Math.min(Math.abs(speed) * 0.09, 0.12), 6, delta);

    // Nell'esplosione le stelle partono dal foglio e tornano al loro posto.
    const burst = acts.update(delta);
    field.scale.setScalar(damp(field.scale.x, burst > 0.8 ? 0.35 : 1, burst > 0.8 ? 12 : 3.5, delta));
    field.rotation.set((tilt.x - REST.x) * 0.4, tilt.y * 0.4, turn * 0.12);
    aura.scale.setScalar((compact ? 5.9 : 7.2) + Math.sin(time * 1.05) * 0.3);
    stars.forEach((star, i) => {
      star.rotation.z = Math.sin(time * 0.8 + i * 2) * 0.18;
      star.scale.setScalar(1 + Math.sin(time * 1.6 + i * 2.4) * 0.05 + burst * 0.25);
    });
    scene.updateMatrixWorld();
    clay.update(bend);

    for (const s of sparkles) {
      projected.setFromMatrixPosition(s.sprite.matrixWorld).project(camera);
      const distance = Math.hypot((projected.x - pointerNdc.x) * camera.aspect, projected.y - pointerNdc.y);
      s.heat = damp(s.heat, Math.max(0, 1 - distance / 0.55), 6, delta);
      const light = Math.min(1, Math.max(0, Math.sin(time * s.speed + s.phase)) ** 2 + s.heat * 0.8 + burst * 1.2);
      s.sprite.material.opacity = light;
      s.sprite.material.color.lerpColors(DIM, BRIGHT, light);
      s.sprite.scale.setScalar(s.size * (0.5 + 0.5 * light));
    }
    renderer.render(scene, camera);
  };

  // Gli shader si compilano in parallelo: al primo disegno bloccherebbero la pagina
  // per oltre un secondo. Leggerne gli errori a ogni avvio la bloccherebbe comunque.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  await renderer.compileAsync(scene, camera);

  return {
    show: acts.show,
    setRunning: (running) => renderer.setAnimationLoop(running ? frame : null),
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
      });
      key.dispose();
      clay.dispose();
      renderer.dispose();
    },
  };
}
