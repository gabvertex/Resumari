import * as THREE from "three";
import { createActs, type Act, type Line } from "./acts";
import { canvasTexture, neon, pause, puff, roundedRect, roundedShape, slab, studio } from "./helpers";

// Il logo di Resumari (public/resumari.png) in 3D: lastra spessa di vetro nero, neon
// viola sul contorno, angolo piegato, quadratino, quattro righe e scintille.
// Le misure sono prese dall'immagine: il foglio è alto 4,04 unità.
const HALF_W = 1.7;
const HALF_H = 2.02;
const FOLD = 1.02;
const DEPTH = 0.7;
const SHEET = 0.17; // quanto è bombato il foglio davanti, quello con la tacca
const BOW = 0.012; // curvatura dei lati
const FACE_Z = 0.1;

// La posa del logo: si vedono il fianco destro e il bordo in basso.
const REST = { x: -0.4, y: -0.47, z: -0.13 };

const DIM = new THREE.Color("#d8b4fe");
const BRIGHT = new THREE.Color("#8b2cf0");

/** Dove si trova il lettore (vedi `pathAt`) e quanti giri in più ha chiesto. */
export type Track = () => { progress: number; spins: number };

// Scintilla del logo: quattro punte sottili e un nucleo di luce.
function sparkleTexture() {
  return canvasTexture(512, 512, (ctx) => {
    const c = 256;
    const glow = ctx.createRadialGradient(c, c, 0, c, c, 120);
    glow.addColorStop(0, "rgba(150,60,255,0.6)");
    glow.addColorStop(0.35, "rgba(140,50,250,0.2)");
    glow.addColorStop(1, "rgba(130,40,245,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
    // Astroide: più alto è `sharp`, più le punte sono sottili.
    const star = (size: number, sharp: number) => {
      const bent = (v: number) => Math.sign(v) * Math.abs(v) ** sharp * size;
      ctx.beginPath();
      for (let i = 0; i < 240; i++) {
        const angle = (i / 120) * Math.PI;
        ctx.lineTo(c + bent(Math.cos(angle)), c + bent(Math.sin(angle)));
      }
      ctx.fill();
    };
    ctx.shadowColor = "#8b2cf5";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#a855ff";
    star(250, 6);
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#fff";
    star(226, 6.6);
  });
}

// La luce che una riga accesa sparge sul vetro.
function spillTexture() {
  return canvasTexture(256, 128, (ctx) => {
    ctx.shadowColor = "#9333ff";
    ctx.fillStyle = "#9333ff";
    for (const blur of [60, 30]) {
      ctx.shadowBlur = blur;
      ctx.fillRect(60, 54, 136, 20);
    }
  });
}

// Riga o quadratino: viola, con un punto di luce rosa e il bordo chiaro.
const glassTexture = (width: number, height: number, radius: number, hot: number) =>
  canvasTexture(Math.round(width * 200), Math.round(height * 200), (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    const light = ctx.createLinearGradient(0, 0, w, 0);
    light.addColorStop(0, "#a05cf5");
    light.addColorStop(Math.max(0.05, hot - 0.3), "#a65cf8");
    light.addColorStop(hot, "#f3b4ff");
    light.addColorStop(Math.min(0.95, hot + 0.3), "#a259f0");
    light.addColorStop(1, "#8d50dc");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#f0d2ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, radius * 200);
    ctx.stroke();
  });

// L'angolo piegato: grigio viola che si scurisce verso la piega.
function flapTexture() {
  return canvasTexture(128, 128, (ctx) => {
    const shade = ctx.createLinearGradient(100, 10, 10, 118);
    shade.addColorStop(0, "#6c6480");
    shade.addColorStop(1, "#1d1829");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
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

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(16, 1, 1, 80);
  const room = studio(renderer);
  scene.environment = room.texture;
  // Si sposta tutto insieme: foglio e sparkles.
  const stage = new THREE.Group();
  scene.add(stage);
  // Gira attorno al centro della lastra, non attorno alla sua faccia.
  const pivot = new THREE.Group();
  pivot.rotation.order = "ZXY";
  stage.add(pivot);
  const logo = new THREE.Group();
  logo.position.z = DEPTH / 2 - FACE_Z;
  pivot.add(logo);

  // La lastra: dietro ha l'angolo tagliato, davanti un foglio con la tacca della piega.
  const outline = roundedShape([
    [-HALF_W, -HALF_H, 0.42],
    [HALF_W, -HALF_H, 0.42],
    [HALF_W, HALF_H - FOLD, 0.3],
    [HALF_W - FOLD, HALF_H, 0.24],
    [-HALF_W, HALF_H, 0.42],
  ], BOW);
  const notch = [HALF_W - FOLD, HALF_H - FOLD] as const;
  const sheet = roundedShape([
    [-HALF_W, -HALF_H, 0.42],
    [HALF_W, -HALF_H, 0.42],
    [HALF_W, notch[1], 0.26],
    [...notch, 0.3],
    [notch[0], HALF_H, 0.14],
    [-HALF_W, HALF_H, 0.42],
  ], BOW);
  const glass = new THREE.MeshStandardMaterial({ color: "#08060e", roughness: 0.2, metalness: 0.35 });
  const body = new THREE.Mesh(slab(outline, DEPTH - SHEET, 0.13), glass);
  body.position.z = FACE_Z - SHEET;
  // Bombato come vetro lucidato: piano al centro, curvo verso il bordo.
  const front = new THREE.Mesh(puff(sheet, SHEET, { power: 9, back: false, detail: 260 }), glass);
  front.position.z = FACE_Z - SHEET;
  logo.add(body, front);
  await pause();

  const flapShape = roundedShape([
    [notch[0] + 0.13, notch[1] + 0.13, 0.2],
    [HALF_W - 0.31, notch[1] + 0.13, 0.13],
    [notch[0] + 0.13, HALF_H - 0.31, 0.13],
  ], 0.03);
  const flapMap = flapTexture();
  flapMap.offset.set(-notch[0], -notch[1]);
  const flap = new THREE.Mesh(
    puff(flapShape, 0.05),
    new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: flapMap, roughness: 0.3 }),
  );
  flap.position.z = FACE_Z - SHEET + 0.02;
  logo.add(flap);

  // Il neon del logo è un solo giro: a sinistra e in alto corre sul bordo davanti, poi
  // passa dietro nell'angolo in basso a sinistra e torna davanti dove inizia la piega.
  const clock = { value: 0 };
  // Davanti il filo sta nella fessura sotto il foglio, dietro sullo smusso.
  const FRONT = FACE_Z - SHEET + 0.02;
  const BACK = FACE_Z - DEPTH + 0.05;
  const edge = (shape: THREE.Shape, z: number) =>
    shape.getSpacedPoints(180).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, z));
  const nearest = (points: THREE.Vector3[], x: number, y: number) => {
    const distance = points.map((p) => Math.hypot(p.x - x, p.y - y));
    return distance.indexOf(Math.min(...distance));
  };
  const ahead = edge(outline, FRONT);
  const behind = edge(outline, BACK);
  const low = nearest(ahead, -HALF_W, -HALF_H);
  const foldEnd = nearest(ahead, HALF_W, HALF_H - FOLD);
  const foldStart = nearest(ahead, HALF_W - FOLD, HALF_H);
  // Passa da davanti a dietro poco alla volta lungo la curva: con un salto il filo farebbe una piega.
  const SLOPE = 7;
  const loop = ahead.map((point, i) => {
    // Il giro è chiuso: i punti alla fine dell'elenco stanno poco prima di `low`.
    const run = (i - low + ahead.length * 1.4) % ahead.length - ahead.length * 0.4;
    const { lerp, smoothstep } = THREE.MathUtils;
    const inside = Math.min(run, foldEnd - low - run);
    // Sulla piega il foglio non c'è: il filo si appoggia più in basso, sullo smusso.
    const front = FRONT - 0.09 * (1 - smoothstep(run, foldStart - low, foldStart - low + SLOPE));
    return point.clone().setZ(lerp(run < 0 ? FRONT : front, BACK, smoothstep(inside, -SLOPE, SLOPE)));
  });
  const flapEdge = edge(flapShape, FRONT + 0.03);
  const crease = flapEdge.slice(nearest(flapEdge, HALF_W, notch[1]), nearest(flapEdge, notch[0], HALF_H) + 1);
  const ring = neon(loop, clock, { radius: 0.15, core: 0.145, glow: 0.45 });
  const crest = neon(crease, clock, { radius: 0.06, core: 0.3, glow: 0.4, wire: "#f3e6ff", closed: false });
  ring.renderOrder = crest.renderOrder = 0.5;
  logo.add(
    // Il bordo davanti è sottile, quello dietro viola: il giro gli passa sopra.
    neon(edge(sheet, FRONT), clock, { radius: 0.06, core: 0.2, glow: 0.3, wire: "#b7a4dd", color: "#4b2a86" }),
    neon(behind, clock, { radius: 0.12, core: 0.17, glow: 0.4 }),
    ring,
    neon(flapEdge, clock, { radius: 0.035, core: 0.2, glow: 0.2, wire: "#8f7bb8", color: "#4b2a86" }),
    crest,
  );
  await pause();

  // Quadratino e righe
  const left = -1.17;
  const lines: Line[] = [];
  const spill = spillTexture();
  const sizes: [width: number, height: number, y: number, hot: number][] = [
    [0.5, 0.45, 1.0, 0.6],
    [2.31, 0.19, 0.41, 0.6],
    [2.31, 0.19, 0.06, 0.65],
    [1.87, 0.19, -0.29, 0.82],
    [1.09, 0.19, -0.665, 0.5],
  ];
  for (const [width, height, y, hot] of sizes) {
    const group = new THREE.Group();
    group.position.set(left + width / 2, y, FACE_Z);
    logo.add(group);
    const map = glassTexture(width, height, 0.05, hot);
    // Le coordinate del disegno sono in unità di scena, con lo zero al centro.
    map.repeat.set(1 / width, 1 / height);
    map.offset.setScalar(0.5);
    const material = new THREE.MeshBasicMaterial({ map });
    const glow = new THREE.MeshBasicMaterial({ map: spill, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    // Nella texture la riga accesa è larga circa 144 pixel su 256.
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(width * (256 / 144), height + 0.75), glow);
    halo.position.z = 0.004;
    group.add(halo, new THREE.Mesh(puff(roundedRect(width, height, 0.05), 0.03), material));
    lines.push({ group, material, glow, light: 1, width, left, y });
  }
  await pause();

  // Le scintille del logo, ognuna al suo posto.
  const glowing = (map: THREE.Texture) => new THREE.SpriteMaterial({ map, depthWrite: false });
  const sparkleMap = sparkleTexture();
  const stars = ([
    [-1.91, 1.77, 0.76], [1.12, -1.3, 0.62], [-2.1, 1.13, 0.24], [2.2, -1.95, 0.32],
    [-1.46, 1.53, 0.1], [1.44, -0.93, 0.09], [0.85, -1.59, 0.11],
  ] as const).map(([x, y, size]) => {
    const star = new THREE.Sprite(glowing(sparkleMap));
    star.position.set(x, y, FACE_Z + size * 0.6);
    // Dopo il neon: la luce delle stelle gli passa davanti.
    star.renderOrder = 1;
    logo.add(star);
    return { star, size: size * 2 };
  });
  // Una grande sul retro, che si vede quando la lastra gira.
  const back = new THREE.Sprite(glowing(sparkleMap));
  back.position.z = FACE_Z - DEPTH - 0.8;
  logo.add(back);
  stars.push({ star: back, size: 2.2 });

  const sparkles: Sparkle[] = [];
  const field = new THREE.Group();
  stage.add(field);
  // Sequenza a bassa discrepanza: distribuzione uniforme e uguale a ogni visita.
  const spread = (i: number, k: number) => (i * k) % 1;
  for (let i = 1; i <= (compact ? 10 : 16); i++) {
    const angle = spread(i, 0.618034) * Math.PI * 2;
    const radius = 1 + spread(i, 0.754878) * 0.28;
    const seed = spread(i, 0.569841);
    const sprite = new THREE.Sprite(glowing(sparkleMap));
    sprite.position.set(Math.cos(angle) * 1.95 * radius, Math.sin(angle) * 2.25 * radius, seed * 2.4 - 1.4);
    field.add(sprite);
    sparkles.push({ sprite, size: 0.08 + seed ** 2 * 0.3, speed: 0.7 + seed * 1.6, phase: seed * 40, heat: 0 });
  }

  const acts = await createActs(logo, lines);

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
    // Il mouse può muoversi prima del primo fotogramma: senza, il puntatore diventa NaN e il logo sparisce.
    camera.updateMatrixWorld();
    reach = beside ? Math.min(width * 0.25, 440) * ((2 * half) / height) : Math.max(0.35, half * camera.aspect - 2.7);
    // La barra del menu copre la cima della pagina.
    floor = beside ? -0.1 : 0;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const { damp, clamp } = THREE.MathUtils;
  const FULL = Math.PI * 2;
  const projected = new THREE.Vector3();
  const tilt = { x: REST.x, y: REST.y };
  let time = 0;
  let last = 0;
  let travel = track().progress;
  let turn = travel * FULL;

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
    tilt.y = damp(tilt.y, REST.y + pointer.x * 0.42 + Math.sin(time * 0.5) * 0.08, 5, delta);
    pivot.rotation.set(tilt.x, tilt.y + turn, REST.z - clamp(speed * 0.1, -0.2, 0.2));
    clock.value = time * 0.9;

    // Nell'esplosione le stelle partono dal foglio e tornano al loro posto.
    const burst = acts.update(delta);
    field.scale.setScalar(damp(field.scale.x, burst > 0.8 ? 0.35 : 1, burst > 0.8 ? 12 : 3.5, delta));
    field.rotation.set((tilt.x - REST.x) * 0.4, tilt.y * 0.4, turn * 0.12);
    stars.forEach(({ star, size }, i) => {
      star.scale.setScalar(size * (1 + Math.sin(time * 1.6 + i * 2.4) * 0.07 + burst * 0.35));
    });
    scene.updateMatrixWorld();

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
        object.material.emissiveMap?.dispose();
        object.material.dispose();
      });
      room.dispose();
      renderer.dispose();
    },
  };
}
