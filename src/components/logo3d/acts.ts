import * as THREE from "three";
import { canvasTexture, pause, puff, roundedRect, roundedShape, type Clay } from "./helpers";

/** Le scene del logo: i tre passi di "Come funziona" e le sei funzionalità. */
export type Act =
  | "link" | "transcribe" | "keypoints"
  | "video" | "files" | "agent" | "custom" | "languages" | "export";

/** Quadratino (la prima) e righe del foglio. `left` è il bordo da cui si allungano. */
export interface Line {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  /** 0 spenta, da 1 in su accesa. */
  light: number;
  width: number;
  left: number;
  y: number;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  scale: number;
  /** 0 assente, 1 presente: i pezzi si gonfiano e si sgonfiano, non sfumano. */
  shown: number;
  /** Rotazione sull'asse orizzontale: serve a capovolgere le frasi tradotte. */
  turn: number;
}

interface Card {
  object: THREE.Object3D;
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
const OFF = new THREE.Color("#a878f5");
const ON = new THREE.Color("#fdeeff");
const pose = (x: number, y: number, z: number, scale = 1, shown = 1, turn = 0): Pose => ({ x, y, z, scale, shown, turn });

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function fill(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

function bars(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, step: number, thick: number, lengths: number[]) {
  ctx.fillStyle = color;
  lengths.forEach((length, i) => {
    ctx.beginPath();
    ctx.roundRect(x, y + i * step, length, thick, thick / 2);
    ctx.fill();
  });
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
  fill(ctx, w, h, "#ff4668");
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * 0.13, h * 0.18);
  ctx.lineTo(w * 0.13, h * 0.72);
  ctx.lineTo(w * 0.87, h * 0.72);
  ctx.moveTo(w * 0.18, h * 0.64);
  ctx.bezierCurveTo(w * 0.45, h * 0.62, w * 0.6, h * 0.48, w * 0.83, h * 0.2);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.46, h * 0.19, 0, Math.PI * 2);
  ctx.fill();
  triangle(ctx, w / 2, h * 0.46, h * 0.17, "#e11d48");
  bars(ctx, "rgba(120,0,30,0.35)", w * 0.09, h * 0.82, 0, 16, [w * 0.82]);
};

const drawTime = (time: string): Draw => (ctx, w, h) => {
  fill(ctx, w, h, "#fdf4ff");
  triangle(ctx, h * 0.6, h / 2, h * 0.3, "#ff4668");
  centered(ctx, time, w * 0.6, h / 2, h * 0.52, "#3b0d8c");
};

const drawText = (text: string, color: string, ink: string, size: number): Draw => (ctx, w, h) => {
  fill(ctx, w, h, color);
  centered(ctx, text, w / 2, h / 2, h * size, ink);
};

const drawPdf: Draw = (ctx, w, h) => {
  fill(ctx, w, h, "#fdf4ff");
  centered(ctx, "PDF", w / 2, h * 0.28, h * 0.21, "#e11d48");
  bars(ctx, "#cbb2f2", w * 0.16, h * 0.5, h * 0.13, 18, [w * 0.68, w * 0.68, w * 0.42]);
};

const drawPhoto: Draw = (ctx, w, h) => {
  fill(ctx, w, h, "#fdf4ff");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(w * 0.1, h * 0.12, w * 0.8, h * 0.76, 26);
  ctx.clip();
  fill(ctx, w, h, "#bfe3ff");
  ctx.fillStyle = "#ffc83d";
  ctx.beginPath();
  ctx.arc(w * 0.7, h * 0.34, h * 0.11, 0, Math.PI * 2);
  ctx.fill();
  for (const [color, x, y, r] of [["#a878f5", 0.72, 1.1, 0.42], ["#6d28d9", 0.3, 1.12, 0.5]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(w * x, h * y, h * r * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const drawFile = (name: string): Draw => (ctx, w, h) => {
  fill(ctx, w, h, "#fdf4ff");
  centered(ctx, name, w / 2, h * 0.3, w * 0.25, "#5b21b6");
  bars(ctx, "#b78cf7", w * 0.17, h * 0.53, h * 0.12, 18, [w * 0.66, w * 0.66, w * 0.4]);
};

const TIMES = ["0:42", "3:15", "7:08", "12:30"];
const LENGTHS = ["Breve", "Media", "Completa"];
const PHRASES = [
  ["Start small", "Parti in piccolo"],
  ["Repeat every day", "Ripeti ogni giorno"],
  ["Rest is work too", "Anche il riposo serve"],
];
const FILES = ["TXT", "JSON", "MD"];

export async function createActs(logo: THREE.Group, lines: Line[], clay: Clay) {
  const cards: Card[] = [];

  // Ogni pezzo è un mattoncino di plastilina con il disegno sulla faccia.
  const addCard = (w: number, h: number, rest: Pose, draw: Draw, look: { radius?: number; back?: Draw; tail?: "left" | "right" } = {}) => {
    const { radius = 0.2, back, tail } = look;
    const shape = tail
      ? roundedShape([
        [-w / 2, -h / 2, tail === "left" ? 0.05 : radius], [w / 2, -h / 2, tail === "right" ? 0.05 : radius],
        [w / 2, h / 2, radius], [-w / 2, h / 2, radius],
      ])
      : roundedRect(w, h, radius);
    const object = new THREE.Group();
    for (const paint of back ? [draw, back] : [draw]) {
      const map = canvasTexture(Math.round(w * PX), Math.round(h * PX), (ctx) => paint(ctx, ctx.canvas.width, ctx.canvas.height));
      // Le coordinate del disegno sono in unità di scena, con lo zero al centro.
      map.repeat.set(1 / w, 1 / h);
      map.offset.setScalar(0.5);
      const mesh = new THREE.Mesh(puff(shape, 0.13, { power: 7, back: !back, plainBack: true }), clay.material({ map }));
      mesh.castShadow = mesh.receiveShadow = true;
      if (paint === back) mesh.rotation.x = Math.PI;
      object.add(mesh);
    }
    object.visible = false;
    logo.add(object);
    const card: Card = { object, rest: { ...rest, shown: 0 }, now: { ...rest, shown: 0 } };
    cards.push(card);
    return card;
  };

  const lineEnd = (i: number) => lines[i].left + lines[i].width;
  const video = addCard(2.5, 1.5, pose(1.5, 1.7, 2.2, 0.8), drawVideo);
  const times = TIMES.map((time, i) => addCard(0.82, 0.32, pose(lineEnd(i + 1), lines[i + 1].y, 0.2, 0.6), drawTime(time), { radius: 0.16 }));
  await pause();
  const dots = [0, 1, 2].map((i) => addCard(0.27, 0.27, pose(-1.05, 0.45 - i * 0.55, 0.15, 0.3), drawText("", "#ff7ac8", "", 0), { radius: 0.13 }));
  await pause();
  const pdf = addCard(1.15, 1.5, pose(-2.4, -0.3, 1.4), drawPdf);
  const photo = addCard(1.5, 1.15, pose(2.2, 0.5, 1.4), drawPhoto);
  await pause();
  const question = addCard(2.3, 0.72, pose(1.2, 1.5, 0.2, 0.1), drawText("Qual è il punto?", "#fdf4ff", "#3b0d8c", 0.38), { radius: 0.3, tail: "right" });
  const answer = addCard(2.6, 0.72, pose(1.2, 1.5, 0.2, 0.1), drawText("Lo spiega al 3:15", "#3b0d8c", "#fff", 0.38), { radius: 0.3, tail: "left" });
  await pause();
  const lengths = LENGTHS.map((name) => addCard(1.35, 0.44, pose(-0.5, -1.25, 0.2, 0.8), drawText(name, "#fdf4ff", "#5b21b6", 0.48), { radius: 0.22 }));
  await pause();
  const phrases = PHRASES.map(([from, to], i) =>
    addCard(2.65, 0.5, pose(-0.05, 0.38 - i * 0.6, 0.15, 0.9), drawText(from, "#5b21b6", "#eadcff", 0.42), { back: drawText(to, "#fdf4ff", "#5b21b6", 0.42) }));
  await pause();
  const files = FILES.map((name) => addCard(1.2, 1.5, pose(0, -0.2, 0.15, 0.3), drawFile(name)));

  await pause();
  // Il minuto scelto nella barra del video.
  const progress = new THREE.Mesh(puff(roundedRect(1, 0.09, 0.045), 0.05).translate(0.5, 0, 0), clay.material({ color: "#fff" }));
  progress.position.set(-1.02, -0.51, 0.1);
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
        go(card, { ...card.rest, z: 0.6, scale: 1, shown: 1, turn: translated ? Math.PI : 0 });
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
          now[key] = damp(now[key], to[key], key === "shown" ? 8 : 5.5, delta);
        }
        object.visible = now.shown > 0.02;
        object.position.set(now.x, now.y, now.z);
        object.scale.setScalar(now.scale * now.shown);
        object.rotation.x = now.turn;
      }
      progress.visible = act === "video";
      progress.scale.x = damp(progress.scale.x, played * 2.04, 8, delta);

      lines.forEach((l, i) => {
        const to = line[i];
        const length = damp(l.group.scale.x, to.length, 6, delta);
        l.group.scale.x = length;
        l.group.visible = length > 0.08;
        l.group.position.y = damp(l.group.position.y, to.y, 6, delta);
        const shift = damp(l.group.position.x - (l.width * length) / 2 - l.left, to.shift, 6, delta);
        l.group.position.x = l.left + shift + (l.width * length) / 2;
        l.light = damp(l.light, to.light, 8, delta);
        l.material.color.lerpColors(OFF, ON, Math.min(1, l.light));
      });
      return act === "keypoints" ? Math.exp(-(time % 5) * 1.3) : 0;
    },
  };
}
