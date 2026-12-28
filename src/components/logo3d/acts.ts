import * as THREE from "three";
import { canvasTexture, pause } from "./helpers";

/** Le scene del logo: i tre passi di "Come funziona" e le sei funzionalità. */
export type Act =
  | "link" | "transcribe" | "keypoints"
  | "video" | "files" | "agent" | "custom" | "languages" | "export";

/** Quadratino (la prima) e righe del foglio. `left` è il bordo da cui si allungano. */
export interface Line {
  group: THREE.Group;
  body: THREE.MeshStandardMaterial;
  glow: THREE.MeshBasicMaterial;
  width: number;
  left: number;
  y: number;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  /** Rotazione sull'asse orizzontale: serve a capovolgere le frasi tradotte. */
  turn: number;
}

interface Card {
  object: THREE.Object3D;
  materials: THREE.MeshBasicMaterial[];
  rest: Pose;
  now: Pose;
}

interface LinePose {
  shift: number;
  y: number;
  length: number;
  light: number;
}

const PX = 220; // pixel di texture per unità di scena
const FONT = "Inter, sans-serif";
const pose = (x: number, y: number, z: number, scale = 1, opacity = 1, turn = 0): Pose => ({ x, y, z, scale, opacity, turn });

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function panel(ctx: CanvasRenderingContext2D, w: number, h: number, radius: number, fill: string | CanvasGradient, stroke: string) {
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function violet(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const fill = ctx.createLinearGradient(0, 0, w, h);
  fill.addColorStop(0, "#6d28d9");
  fill.addColorStop(1, "#a83bdc");
  return fill;
}

function centered(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.05);
}

function triangle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.4, y - size * 0.55);
  ctx.lineTo(x + size * 0.6, y);
  ctx.lineTo(x - size * 0.4, y + size * 0.55);
  ctx.fill();
}

// Una lezione alla lavagna: assi, curva, tasto play.
const drawVideo: Draw = (ctx, w, h) => {
  panel(ctx, w, h, 26, violet(ctx, w, h), "#f0dcff");
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.16);
  ctx.lineTo(w * 0.12, h * 0.74);
  ctx.lineTo(w * 0.88, h * 0.74);
  ctx.moveTo(w * 0.16, h * 0.68);
  ctx.bezierCurveTo(w * 0.45, h * 0.66, w * 0.6, h * 0.5, w * 0.84, h * 0.18);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.46, h * 0.19, 0, Math.PI * 2);
  ctx.fill();
  triangle(ctx, w / 2, h * 0.46, h * 0.17, "#6d28d9");
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.roundRect(w * 0.06, h * 0.86, w * 0.88, 12, 6);
  ctx.fill();
};

const drawTime = (time: string): Draw => (ctx, w, h) => {
  panel(ctx, w, h, h / 2, "#2a1452", "#d8b4fe");
  triangle(ctx, h * 0.55, h / 2, h * 0.3, "#e9d5ff");
  centered(ctx, time, w * 0.6, h / 2, h * 0.52, "#fff");
};

const drawPill = (text: string): Draw => (ctx, w, h) => {
  panel(ctx, w, h, h / 2, "#f6f0ff", "#c084fc");
  centered(ctx, text, w / 2, h / 2, h * 0.48, "#3b1078");
};

const drawBubble = (text: string, mine: boolean): Draw => (ctx, w, h) => {
  const fill = mine ? "#f6f0ff" : violet(ctx, w, h);
  // La codina sta dal lato di chi parla.
  ctx.fillStyle = mine ? "#f6f0ff" : "#6d28d9";
  ctx.beginPath();
  const x = mine ? w * 0.86 : w * 0.14;
  ctx.moveTo(x - 30, h * 0.7);
  ctx.lineTo(x + 30, h * 0.7);
  ctx.lineTo(mine ? x + 34 : x - 34, h - 2);
  ctx.fill();
  panel(ctx, w, h * 0.84, 40, fill, mine ? "#d8b4fe" : "#e9d5ff");
  centered(ctx, text, w / 2, h * 0.42, h * 0.31, mine ? "#2a1452" : "#fff");
};

const drawPhrase = (text: string, translated: boolean): Draw => (ctx, w, h) => {
  panel(ctx, w, h, 22, translated ? violet(ctx, w, h) : "#24123f", translated ? "#f0dcff" : "#8b5cc9");
  centered(ctx, text, w / 2, h / 2, h * 0.46, translated ? "#fff" : "#d9c6f5");
};

const drawPdf: Draw = (ctx, w, h) => {
  panel(ctx, w, h, 20, "#f8f4ff", "#c084fc");
  centered(ctx, "PDF", w / 2, h * 0.27, h * 0.2, "#6d28d9");
  ctx.fillStyle = "#cdb8ee";
  [0.7, 0.7, 0.45].forEach((length, i) => {
    ctx.beginPath();
    ctx.roundRect(w * 0.15, h * (0.5 + i * 0.13), w * length, 14, 7);
    ctx.fill();
  });
};

const drawPhoto: Draw = (ctx, w, h) => {
  panel(ctx, w, h, 20, "#f8f4ff", "#c084fc");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 10);
  ctx.clip();
  ctx.fillStyle = violet(ctx, w, h);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fbe3ff";
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.32, h * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a1452";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w * 0.36, h * 0.42);
  ctx.lineTo(w * 0.6, h * 0.76);
  ctx.lineTo(w * 0.74, h * 0.58);
  ctx.lineTo(w, h);
  ctx.fill();
  ctx.restore();
};

const drawFile = (name: string): Draw => (ctx, w, h) => {
  panel(ctx, w, h, 24, "#1b0c36", "#d8b4fe");
  centered(ctx, name, w / 2, h * 0.3, w * 0.25, "#fff");
  ctx.fillStyle = "#a855f7";
  [0.68, 0.68, 0.42].forEach((length, i) => {
    ctx.beginPath();
    ctx.roundRect(w * 0.16, h * (0.54 + i * 0.12), w * length, 16, 8);
    ctx.fill();
  });
};

const drawDot: Draw = (ctx, w, h) => {
  ctx.shadowColor = "#a855f7";
  ctx.shadowBlur = w * 0.2;
  ctx.fillStyle = "#f3dcff";
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.24, 0, Math.PI * 2);
  ctx.fill();
};

const TIMES = ["0:42", "3:15", "7:08", "12:30"];
const LENGTHS = ["Breve", "Media", "Completa"];
const PHRASES = [
  ["Start small", "Parti in piccolo"],
  ["Repeat every day", "Ripeti ogni giorno"],
  ["Rest is work too", "Anche il riposo serve"],
];
const FILES = ["TXT", "JSON", "MD"];

export async function createActs(logo: THREE.Group, lines: Line[]) {
  const cards: Card[] = [];

  const face = (w: number, h: number, draw: Draw) => {
    const map = canvasTexture(Math.round(w * PX), Math.round(h * PX), (ctx) =>
      draw(ctx, Math.round(w * PX), Math.round(h * PX)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    );
    // Sopra le stelle grandi del foglio.
    mesh.renderOrder = 1;
    return mesh;
  };
  const addCard = (w: number, h: number, rest: Pose, draw: Draw, back?: Draw) => {
    const object = new THREE.Group();
    const front = face(w, h, draw);
    object.add(front);
    const materials = [front.material];
    if (back) {
      const reverse = face(w, h, back);
      reverse.rotation.x = Math.PI;
      object.add(reverse);
      materials.push(reverse.material);
    }
    object.visible = false;
    logo.add(object);
    const card: Card = { object, materials, rest: { ...rest, opacity: 0 }, now: { ...rest, opacity: 0 } };
    cards.push(card);
    return card;
  };

  const lineEnd = (i: number) => lines[i].left + lines[i].width;
  const video = addCard(2.5, 1.5, pose(1.5, 1.7, 2.2, 0.8), drawVideo);
  const times = TIMES.map((time, i) => addCard(0.82, 0.32, pose(lineEnd(i + 1), lines[i + 1].y, 0.2, 0.6), drawTime(time)));
  await pause();
  const dots = [0, 1, 2].map((i) => addCard(0.4, 0.4, pose(-1.05, 0.45 - i * 0.55, 0.25, 0.3), drawDot));
  await pause();
  const pdf = addCard(1.15, 1.5, pose(-2.4, -0.3, 1.4), drawPdf);
  const photo = addCard(1.5, 1.15, pose(2.2, 0.5, 1.4), drawPhoto);
  await pause();
  const question = addCard(2.3, 0.72, pose(1.2, 1.5, 0.2, 0.1), drawBubble("Qual è il punto?", true));
  const answer = addCard(2.6, 0.72, pose(1.2, 1.5, 0.2, 0.1), drawBubble("Lo spiega al 3:15", false));
  await pause();
  const lengths = LENGTHS.map((name) => addCard(1.35, 0.44, pose(-0.5, -1.25, 0.2, 0.8), drawPill(name)));
  await pause();
  const phrases = PHRASES.map(([from, to], i) =>
    addCard(2.65, 0.5, pose(-0.05, 0.38 - i * 0.6, 0.15, 0.9), drawPhrase(from, false), drawPhrase(to, true)));
  await pause();
  const files = FILES.map((name) => addCard(1.2, 1.5, pose(0, -0.2, 0.15, 0.3), drawFile(name)));

  await pause();
  // Il minuto scelto nella barra del video.
  const progress = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.07).translate(0.5, 0, 0),
    new THREE.MeshBasicMaterial({ color: "#ff3b6b", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
  );
  progress.renderOrder = 2;
  progress.position.set(-1.1, -0.57, 0.01);
  video.object.add(progress);

  let act: Act | undefined;
  let time = 0;
  let played = 0;
  const goal = new Map<Card, Pose>();
  const go = (card: Card, to: Pose) => void goal.set(card, to);

  // Ogni scena dice solo dove devono stare le cose all'istante t: il movimento
  // lo fa lo smorzamento in update(), così si può cambiare scena a metà.
  const play: Record<Act, (t: number, line: LinePose[]) => void> = {
    link(t, line) {
      const p = t % 5.4;
      const landed = p > 2.2;
      line.forEach((l, i) => (l.light = i === 0 && landed ? 1.7 : 0.1));
      if (p < 0.35) return;
      if (p < 1.6) go(video, pose(0.25, -0.25, 1.2));
      else go(video, pose(-0.95, 1.06, 0.2, 0.2, landed ? 0 : 1));
    },
    transcribe(t, line) {
      const p = t % 7.5;
      for (let i = 1; i < line.length; i++) {
        const written = p > i * 0.65 - 0.25;
        if (!written) Object.assign(line[i], { length: 0.05, light: 0 });
        else if (p > i * 0.65 + 0.1) go(times[i - 1], pose(1.6, lines[i].y, 0.55));
      }
    },
    keypoints(t, line) {
      [0.72, 0.6, 0.85].forEach((length, i) => {
        const y = 0.45 - i * 0.55;
        Object.assign(line[i + 1], { shift: 0.42, y, length, light: 1.1 });
        go(dots[i], pose(-1.02, y, 0.3));
        if (t > 0.5 + i * 0.25) go(times[i], pose(1.6, y, 0.55));
      });
      Object.assign(line[4], { length: 0.05, light: 0 });
    },
    video(t, line) {
      const p = t % 6.5;
      line.forEach((l, i) => (l.light = i === 2 ? 1.3 : 0.35));
      go(video, pose(0.1, -0.85, 1.15));
      if (p < 1.1) go(times[1], pose(1.45, lines[2].y, 0.6, 1.1));
      else if (p < 1.8) go(times[1], pose(-0.3, -1.4, 1.5, 0.7));
      played = p < 1.7 ? 0.02 : 0.36 + (p - 1.7) * 0.035;
    },
    files(t, line) {
      const p = t % 6;
      line.forEach((l, i) => (l.light = p > 2.3 + i * 0.18 ? 1.2 : 0.1));
      if (p < 0.35) return;
      go(pdf, p < 1.7 ? pose(-1.35, -0.45, 1.2) : pose(-0.2, 0, 0.15, 0.25, p < 2.15 ? 1 : 0));
      go(photo, p < 2 ? pose(1.25, 0.15, 1.35) : pose(0.2, 0, 0.15, 0.25, p < 2.45 ? 1 : 0));
    },
    agent(t, line) {
      const p = t % 7.5;
      line.forEach((l) => (l.light = 0.15));
      if (p > 0.3 && p < 6.9) go(question, pose(0.5, 0.75, 1.1));
      if (p > 1.6 && p < 6.9) go(answer, pose(-0.3, -0.35, 1.3));
    },
    custom(t, line) {
      const mode = Math.floor(t / 2) % 3;
      const amounts = [[0.6, 0.35, 0.05, 0.05], [1, 1, 0.45, 0.05], [1, 1, 1, 1]][mode];
      amounts.forEach((length, i) => Object.assign(line[i + 1], { length, light: length > 0.1 ? 1.1 : 0 }));
      go(lengths[mode], pose(-0.45, -1.25, 0.6));
    },
    languages(t, line) {
      const p = t % 6.5;
      for (let i = 1; i < line.length; i++) Object.assign(line[i], { length: 0.05, light: 0 });
      phrases.forEach((card, i) => {
        const translated = p > 1.7 + i * 0.3 && p < 6;
        go(card, { ...card.rest, z: 0.6, scale: 1, opacity: 1, turn: translated ? Math.PI : 0 });
      });
    },
    export(t, line) {
      const p = t % 6;
      line.forEach((l) => (l.light = 0.45));
      files.forEach((card, i) => {
        const side = i - 1;
        if (p > 0.3 + i * 0.22 && p < 5.4) go(card, pose(0.1 + side * 1.4, side ? -0.75 : -0.95, side ? 0.8 : 1));
      });
    },
  };

  return {
    show(next: Act | undefined) {
      if (next === act) return;
      act = next;
      time = 0;
    },
    /** Restituisce l'intensità dell'esplosione di sparkles, da 0 a 1. */
    update(delta: number) {
      time += delta;
      goal.clear();
      const line: LinePose[] = lines.map(({ y }) => ({ shift: 0, y, length: 1, light: 1 }));
      if (act) play[act](time, line);
      const { damp } = THREE.MathUtils;

      for (const card of cards) {
        const { now, object } = card;
        const to = goal.get(card) ?? card.rest;
        for (const key of Object.keys(now) as (keyof Pose)[]) {
          now[key] = damp(now[key], to[key], key === "opacity" ? 9 : 5.5, delta);
        }
        object.visible = now.opacity > 0.01;
        object.position.set(now.x, now.y, now.z);
        object.scale.setScalar(now.scale);
        object.rotation.x = now.turn;
        for (const material of card.materials) material.opacity = now.opacity;
      }
      progress.material.opacity = act === "video" ? video.now.opacity : 0;
      progress.scale.x = damp(progress.scale.x, played * 2.2, 8, delta);

      lines.forEach((l, i) => {
        const to = line[i];
        const length = damp(l.group.scale.x, to.length, 6, delta);
        l.group.scale.x = length;
        l.group.visible = length > 0.08;
        l.group.position.y = damp(l.group.position.y, to.y, 6, delta);
        const shift = damp(l.group.position.x - (l.width * length) / 2 - l.left, to.shift, 6, delta);
        l.group.position.x = l.left + shift + (l.width * length) / 2;
        l.body.emissiveIntensity = damp(l.body.emissiveIntensity, to.light, 8, delta);
        l.glow.opacity = l.body.emissiveIntensity * 0.55;
      });
      return act === "keypoints" ? Math.exp(-(time % 5) * 1.3) : 0;
    },
  };
}
