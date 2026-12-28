import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createActs, type Act, type Line } from "./acts";
import { canvasTexture, pause, roundedShape } from "./helpers";

// Il logo (public/resumari.png) ricostruito in 3D: foglio nero con angolo
// piegato, bordi al neon, quadratino, quattro righe e sparkles.
// Unità di scena: il foglio è alto 4,1.
const HALF_W = 1.65;
const HALF_H = 2.05;
const FOLD = 1;
const DEPTH = 0.8;
const FACE_Z = 0.07;

// Posa di riposo: come nel logo, si vedono il fianco destro e quello in basso.
const REST = { x: -0.26, y: -0.38, z: -0.09 };

const DIM = new THREE.Color("#9333ea");
const BRIGHT = new THREE.Color("#ffffff");

function neonTube(shape: THREE.Shape, z: number, radius: number, color: THREE.ColorRepresentation) {
  const points = shape.getSpacedPoints(180).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, z));
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 240, radius, 6, true),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
}

const additive = (map: THREE.Texture, opacity = 1) => ({
  map,
  opacity,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  blending: THREE.AdditiveBlending,
});

// Alone del neon: il contorno sfocato su un piano. Costa molto meno di un bloom
// a tutto schermo e lascia trasparente lo sfondo.
function halo(shape: THREE.Shape, world: number, blurs: number[], opacity: number) {
  const size = Math.min(1024, Math.round(world * 170));
  const k = size / world;
  const map = canvasTexture(size, size, (ctx) => {
    ctx.strokeStyle = "#a855f7";
    ctx.shadowColor = "#9333ea";
    ctx.lineWidth = 0.045 * k;
    ctx.beginPath();
    shape.getPoints(24).forEach((p) => ctx.lineTo(size / 2 + p.x * k, size / 2 - p.y * k));
    ctx.closePath();
    for (const blur of blurs) {
      ctx.shadowBlur = blur * k;
      ctx.stroke();
    }
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(world, world),
    new THREE.MeshBasicMaterial({ ...additive(map, opacity), side: THREE.DoubleSide }),
  );
}

function starTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const c = 128;
    const glow = ctx.createRadialGradient(c, c, 0, c, c, 70);
    glow.addColorStop(0, "rgba(192,132,252,0.75)");
    glow.addColorStop(0.35, "rgba(147,51,234,0.28)");
    glow.addColorStop(1, "rgba(147,51,234,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
    ctx.shadowColor = "#a855f7";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(c, 8);
    const tips = [[248, c], [c, 248], [8, c], [c, 8]];
    const inner = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    tips.forEach(([x, y], i) => {
      const [sx, sy] = inner[i];
      const mid = [c + sx * 15, c + sy * 15];
      const vertical = i % 2 === 0;
      ctx.quadraticCurveTo(c + sx * (vertical ? 4 : 28), c + sy * (vertical ? 28 : 4), mid[0], mid[1]);
      ctx.quadraticCurveTo(c + sx * (vertical ? 28 : 4), c + sy * (vertical ? 4 : 28), x, y);
    });
    ctx.fill();
  });
}

// Il riflesso rosa che attraversa le righe del logo.
function barTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const fill = ctx.createLinearGradient(0, 0, 256, 0);
    fill.addColorStop(0, "#8f4be6");
    fill.addColorStop(0.6, "#d68bfb");
    fill.addColorStop(1, "#8a45e2");
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 256, 256);
  });
}

interface Sparkle {
  sprite: THREE.Sprite;
  size: number;
  speed: number;
  phase: number;
  /** Luminosità minima: le stelle del logo non si spengono mai del tutto. */
  floor: number;
  heat: number;
}

export interface LogoScene {
  show(act: Act | undefined): void;
  setRunning(running: boolean): void;
  dispose(): void;
}

/** Lancia un'eccezione se il dispositivo non ha WebGL: chi chiama tiene l'immagine. */
export async function createLogoScene(canvas: HTMLCanvasElement): Promise<LogoScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const compact = canvas.clientWidth < 520;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  const key = new THREE.PointLight("#b98af5", 70);
  key.position.set(3.5, 3, 4);
  const low = new THREE.PointLight("#6d28d9", 60);
  low.position.set(-3, -3.5, 3);
  scene.add(key, low);

  const logo = new THREE.Group();
  scene.add(logo);

  // Foglio
  const outline = roundedShape([
    [-HALF_W, -HALF_H, 0.3],
    [HALF_W, -HALF_H, 0.3],
    [HALF_W, HALF_H - FOLD, 0.14],
    [HALF_W - FOLD, HALF_H, 0.14],
    [-HALF_W, HALF_H, 0.3],
  ]);
  const black = new THREE.MeshPhysicalMaterial({
    color: "#050308",
    roughness: 0.42,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.3,
  });
  const bevel = { bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 4, curveSegments: 16 };
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: DEPTH - 0.1, ...bevel }), black);
  body.position.z = -DEPTH + 0.05;

  await pause();
  const notchX = HALF_W - FOLD - 0.08;
  const notchY = HALF_H - FOLD - 0.08;
  const face = roundedShape([
    [-HALF_W + 0.1, -HALF_H + 0.1, 0.24],
    [HALF_W - 0.1, -HALF_H + 0.1, 0.24],
    [HALF_W - 0.1, notchY, 0.14],
    [notchX, notchY, 0.26],
    [notchX, HALF_H - 0.1, 0.12],
    [-HALF_W + 0.1, HALF_H - 0.1, 0.24],
  ]);
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(face, {
      depth: FACE_Z - 0.03, ...bevel, bevelSize: 0.02, bevelThickness: 0.015, bevelOffset: -0.02,
    }),
    black,
  );
  plate.position.z = 0.015;

  await pause();

  // Angolo piegato
  const flap = roundedShape([
    [notchX + 0.13, notchY + 0.13, 0.12],
    [HALF_W - 0.2, notchY + 0.13, 0.05],
    [notchX + 0.13, HALF_H - 0.2, 0.05],
  ]);
  const flapGroup = new THREE.Group();
  const flapMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(flap, { depth: 0.04, ...bevel, bevelSize: 0.015, bevelThickness: 0.015, bevelOffset: -0.015 }),
    new THREE.MeshPhysicalMaterial({ color: "#4a3570", roughness: 0.25, metalness: 0.3, clearcoat: 1 }),
  );
  flapGroup.add(flapMesh, neonTube(flap, 0.06, 0.011, "#e9d5ff"));
  flapGroup.position.z = 0.02;

  await pause();
  const nearHalo = halo(outline, 6, [0.12, 0.3, 0.6], 0.8);
  nearHalo.position.z = FACE_Z + 0.01;
  const farHalo = halo(outline, 6, [0.2, 0.5, 0.9], 0.75);
  farHalo.position.z = -DEPTH - 0.02;
  await pause();
  logo.add(
    body, plate, flapGroup, nearHalo, farHalo,
    neonTube(outline, 0, 0.02, "#e3ccff"),
    neonTube(outline, -DEPTH, 0.03, "#d8b4fe"),
    neonTube(face, FACE_Z, 0.007, "#a78bda"),
  );

  // Quadratino e righe
  const barMap = barTexture();
  const left = -1.2;
  const lines: Line[] = [];
  const sizes: [width: number, height: number, y: number][] = [
    [0.5, 0.5, 1.06],
    [2.25, 0.19, 0.42],
    [2.25, 0.19, 0.06],
    [1.8, 0.19, -0.3],
    [1.04, 0.19, -0.66],
  ];
  for (const [width, height, y] of sizes) {
    await pause();
    const line = new THREE.Group();
    line.position.set(left + width / 2, y, FACE_Z + 0.05);
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(width, height, 0.1, 4, 0.045),
      new THREE.MeshStandardMaterial({
        color: "#2a1050", roughness: 0.3, emissive: "#ffffff", emissiveMap: barMap, toneMapped: false,
      }),
    );
    const w = width / 2;
    const h = height / 2;
    const glow = halo(
      roundedShape([[-w, -h, 0.05], [w, -h, 0.05], [w, h, 0.05], [-w, h, 0.05]]),
      width + 1, [0.1, 0.25], 0.55,
    );
    glow.position.z = -0.04;
    line.add(mesh, glow);
    logo.add(line);
    lines.push({ group: line, body: mesh.material, glow: glow.material, width, left, y });
  }

  // Sparkles: quelli del logo stanno sul foglio, gli altri gli girano attorno.
  const starMap = starTexture();
  const sparkles: Sparkle[] = [];
  const field = new THREE.Group();
  scene.add(field);
  const addSparkle = (parent: THREE.Group, x: number, y: number, z: number, size: number, floor: number, seed: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial(additive(starMap)));
    // Guardano sempre la camera: sul foglio inclinato verrebbero tagliate a metà.
    if (parent === logo) sprite.material.depthTest = false;
    sprite.position.set(x, y, z);
    parent.add(sprite);
    sparkles.push({ sprite, size, floor, speed: 0.7 + seed * 1.6, phase: seed * 40, heat: 0 });
  };
  addSparkle(logo, -1.62, 1.86, 0.25, 1.7, 0.85, 0.13);
  addSparkle(logo, 0.92, -1.2, 0.25, 1.5, 0.85, 0.52);
  addSparkle(logo, 2.12, -1.85, 0.1, 0.85, 0.5, 0.81);
  addSparkle(logo, -2.1, 1.12, 0.1, 0.6, 0.45, 0.34);
  addSparkle(logo, -1.12, 1.62, 0.2, 0.3, 0.2, 0.67);
  addSparkle(logo, 1.3, -0.82, 0.2, 0.28, 0.2, 0.22);
  addSparkle(logo, 0.5, -1.55, 0.2, 0.3, 0.2, 0.95);
  // Sequenza a bassa discrepanza: distribuzione uniforme e uguale a ogni visita.
  const spread = (i: number, k: number) => (i * k) % 1;
  for (let i = 1; i <= (compact ? 20 : 38); i++) {
    const angle = spread(i, 0.618034) * Math.PI * 2;
    const radius = 1 + spread(i, 0.754878) * 0.45;
    const seed = spread(i, 0.569841);
    addSparkle(field, Math.cos(angle) * 2.15 * radius, Math.sin(angle) * 2.3 * radius, seed * 2.4 - 1.4, 0.12 + seed ** 3 * 0.42, 0, seed);
  }

  const acts = await createActs(logo, lines);

  // Puntatore: -1..1 rispetto al centro della scena, anche quando è sul testo accanto.
  const pointer = new THREE.Vector2();
  const pointerNdc = new THREE.Vector2(9, 9);
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    pointerNdc.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    pointer.copy(pointerNdc).clampScalar(-1, 1);
    // Con il cursore sul testo accanto il foglio torna quasi frontale: la scena resta leggibile.
    pointer.multiplyScalar(THREE.MathUtils.clamp(2 - Math.abs(pointerNdc.x), 0.2, 1));
  };
  const onPointerLeave = () => {
    pointer.set(0, 0);
    pointerNdc.set(9, 9);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Il foglio con il suo alone deve stare sia in altezza sia in larghezza.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max(6.2 / 2 / half, 5.4 / 2 / half / camera.aspect);
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const projected = new THREE.Vector3();
  let time = 0;
  let last = 0;
  const frame = (now: number) => {
    // Dopo una pausa riparte da dove era, senza scatti.
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += delta;
    const { damp } = THREE.MathUtils;
    logo.rotation.x = damp(logo.rotation.x, REST.x - pointer.y * 0.3 + Math.sin(time * 0.7) * 0.04, 5, delta);
    logo.rotation.y = damp(logo.rotation.y, REST.y + pointer.x * 0.42 + Math.sin(time * 0.5) * 0.1, 5, delta);
    logo.rotation.z = REST.z + Math.sin(time * 0.4) * 0.015;
    logo.position.y = Math.sin(time * 0.9) * 0.06;
    field.rotation.set((logo.rotation.x - REST.x) * 0.4, (logo.rotation.y - REST.y) * 0.4, 0);
    // Nell'esplosione le stelle partono dal foglio e tornano al loro posto.
    const burst = acts.update(delta);
    field.scale.setScalar(damp(field.scale.x, burst > 0.8 ? 0.35 : 1, burst > 0.8 ? 12 : 3.5, delta));
    scene.updateMatrixWorld();

    for (const s of sparkles) {
      projected.setFromMatrixPosition(s.sprite.matrixWorld).project(camera);
      const distance = Math.hypot((projected.x - pointerNdc.x) * camera.aspect, projected.y - pointerNdc.y);
      s.heat = damp(s.heat, Math.max(0, 1 - distance / 0.55), 6, delta);
      const twinkle = Math.max(0, Math.sin(time * s.speed + s.phase)) ** 3;
      const light = Math.min(1.5, s.floor + (1 - s.floor) * twinkle + s.heat * 0.8 + burst * 1.2);
      s.sprite.material.opacity = Math.min(1, light * 1.4);
      // Spegnendosi virano al viola: in bianco trasparente sembrerebbero grigie.
      s.sprite.material.color.lerpColors(DIM, BRIGHT, Math.min(1, light));
      s.sprite.scale.setScalar(s.size * (0.55 + 0.45 * light));
    }
    renderer.render(scene, camera);
  };
  logo.rotation.set(REST.x, REST.y, REST.z);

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
      barMap.dispose();
      renderer.dispose();
    },
  };
}
