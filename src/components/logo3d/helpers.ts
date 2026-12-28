import * as THREE from "three";

/** Lascia respirare la pagina tra un pezzo e l'altro della costruzione. */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

export type Corner = [x: number, y: number, radius: number];

export function roundedShape(corners: Corner[]) {
  const shape = new THREE.Shape();
  corners.forEach(([x, y, r], i) => {
    const corner = new THREE.Vector2(x, y);
    const toward = ([tx, ty]: Corner) =>
      new THREE.Vector2(tx, ty).sub(corner).setLength(r).add(corner);
    const start = toward(corners.at(i - 1)!);
    const end = toward(corners[(i + 1) % corners.length]);
    if (i === 0) shape.moveTo(start.x, start.y);
    else shape.lineTo(start.x, start.y);
    shape.quadraticCurveTo(x, y, end.x, end.y);
  });
  shape.closePath();
  return shape;
}

/** Rettangolo centrato nell'origine, con gli angoli tondi. */
export const roundedRect = (w: number, h: number, r: number) =>
  roundedShape([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]]);

interface PuffOptions {
  /** Più è alto, più la faccia è piatta e la curva resta sul bordo. */
  power?: number;
  /** Senza dorso è una mezza forma: due mezze danno facce diverse davanti e dietro. */
  back?: boolean;
  /** Sul dorso niente immagine: si vedrebbe allo specchio. */
  plainBack?: boolean;
  segments?: number;
  /** Ammaccature: quanto spostare la superficie in quel punto. */
  dent?: (x: number, y: number, z: number) => number;
}

/** Gonfia una sagoma come un pezzo di plastilina: nessuno spigolo, solo curve. */
export function puff(shape: THREE.Shape, height: number, options: PuffOptions = {}) {
  const { power = 6, back = true, plainBack = false, segments = 72, dent } = options;
  const outline = shape.getSpacedPoints(segments).slice(0, -1);
  const n = outline.length;
  const centre = outline.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(n);
  const low = Math.min(...outline.map((p) => p.y));
  const rings = dent ? 22 : 9;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];

  const vertex = (s: number, p: THREE.Vector2, side: number) => {
    const x = centre.x + (p.x - centre.x) * s;
    const y = centre.y + (p.y - centre.y) * s;
    let z = side * height * Math.sqrt(Math.max(0, 1 - s ** power));
    let grow = 1;
    if (dent) {
      const d = dent(x, y, z);
      z += side * d;
      grow += d * 0.25;
    }
    positions.push(centre.x + (x - centre.x) * grow, centre.y + (y - centre.y) * grow, z);
    if (side < 0 && plainBack) uvs.push(centre.x, low * 0.9);
    else uvs.push(x, y);
    return positions.length / 3 - 1;
  };

  let edge: number[] = [];
  for (const side of back ? [1, -1] : [1]) {
    const tip = vertex(0, centre, side);
    let inner: number[] = [];
    for (let r = 1; r <= rings; r++) {
      // Anelli più fitti verso il bordo, dove la superficie curva di più.
      const s = Math.sin((r / rings) * (Math.PI / 2));
      const ring = r === rings && side < 0 ? edge : outline.map((p) => vertex(s, p, side));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const faces = r === 1
          ? [[tip, ring[i], ring[j]]]
          : [[inner[i], ring[i], ring[j]], [inner[i], ring[j], inner[j]]];
        for (const [a, b, c] of faces) index.push(...(side > 0 ? [a, b, c] : [a, c, b]));
      }
      inner = ring;
    }
    edge = inner;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Grana e impronte digitali, in rilievo.
function printTexture() {
  const texture = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    // Sequenza fissa: la superficie è uguale a ogni visita.
    const spread = (i: number, k: number) => (i * k) % 1;
    for (let i = 1; i < 420; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
      ctx.beginPath();
      ctx.arc(spread(i, 0.618034) * 256, spread(i, 0.754878) * 256, 3 + spread(i, 0.569841) * 14, 0, 7);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    for (const [x, y, turn] of [[70, 80, 0.5], [190, 178, -0.7]]) {
      for (let r = 5; r < 40; r += 5) {
        ctx.strokeStyle = `rgba(0,0,0,${0.2 * (1 - r / 46)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.75, r, turn, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(0.42);
  return texture;
}

/** La plastilina: stesso impasto per tutti i pezzi, che si piegano insieme al foglio. */
export function createClay(logo: THREE.Object3D) {
  const bumpMap = printTexture();
  const bend = { value: 0 };
  const uniforms = { uBend: bend, uLogo: { value: logo.matrixWorld }, uUnbent: { value: new THREE.Matrix4() } };
  const fold = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform float uBend;\nuniform mat4 uLogo;\nuniform mat4 uUnbent;\n${shader.vertexShader.replace(
      "#include <project_vertex>",
      `vec4 clay = uUnbent * modelMatrix * vec4( transformed, 1.0 );
      clay.z -= uBend * ( clay.x * clay.x + 0.35 * clay.x * clay.y );
      vec4 mvPosition = viewMatrix * uLogo * clay;
      gl_Position = projectionMatrix * mvPosition;`,
    )}`;
  };
  return {
    material(look: { color?: THREE.ColorRepresentation; map?: THREE.Texture }) {
      const material = new THREE.MeshStandardMaterial({ roughness: 0.62, bumpMap, bumpScale: 1.6, ...look });
      material.onBeforeCompile = fold;
      return material;
    },
    /** Da chiamare a ogni fotogramma, con le matrici già aggiornate. */
    update(amount: number) {
      bend.value = amount;
      uniforms.uUnbent.value.copy(logo.matrixWorld).invert();
    },
    dispose: () => bumpMap.dispose(),
  };
}

export type Clay = ReturnType<typeof createClay>;
