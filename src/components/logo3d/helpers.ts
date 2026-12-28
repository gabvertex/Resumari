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
}

/** Dà spessore a una sagoma: faccia piana e bordo smussato. */
export function puff(shape: THREE.Shape, height: number, options: PuffOptions = {}) {
  const { power = 12, back = true, plainBack = false } = options;
  const outline = shape.getSpacedPoints(96).slice(0, -1);
  const n = outline.length;
  const centre = outline.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(n);
  const low = Math.min(...outline.map((p) => p.y));
  const rings = 9;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];

  const vertex = (s: number, p: THREE.Vector2, side: number) => {
    const x = centre.x + (p.x - centre.x) * s;
    const y = centre.y + (p.y - centre.y) * s;
    positions.push(x, y, side * height * Math.sqrt(Math.max(0, 1 - s ** power)));
    if (side < 0 && plainBack) uvs.push(centre.x, low * 0.8);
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

/** Lastra smussata, con la faccia davanti a z = 0. Resta appena dentro la sagoma, dove corre il neon. */
export function slab(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelSize: bevel,
    bevelOffset: -bevel - 0.02,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  }).translate(0, 0, bevel - depth);
}

const neonVertex = `
attribute vec3 along;
varying vec3 vNormal;
varying vec3 vAlong;
varying vec3 vView;
varying float vRun;
void main() {
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vNormal = normalMatrix * normal;
  vAlong = normalMatrix * along;
  vView = -mv.xyz;
  vRun = uv.x;
  gl_Position = projectionMatrix * mv;
}`;

// Un solo tubo fa filo e alone: conta la distanza dal suo asse, vista dalla camera.
// Niente bloom, che su sfondo trasparente non funziona.
const neonFragment = `
uniform float uCore;
uniform float uGlow;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uWire;
varying vec3 vNormal;
varying vec3 vAlong;
varying vec3 vView;
varying float vRun;
void main() {
  vec3 axis = normalize( vAlong );
  vec3 view = normalize( vView );
  vec3 across = view - axis * dot( view, axis );
  // Un tratto che punta dritto verso la camera non ha un "di lato".
  float facing = clamp( dot( normalize( vNormal ), across ) / max( length( across ), 0.001 ), 0.0, 1.0 );
  float away = sqrt( 1.0 - facing * facing );
  float core = 1.0 - smoothstep( uCore * 0.5, uCore * 1.35, away );
  // Bordo viola netto: su sfondo bianco è quello che fa vedere il filo.
  float rim = 1.0 - smoothstep( uCore * 1.7, uCore * 2.7, away );
  float glow = pow( 1.0 - away, 2.4 ) * uGlow;
  float shine = 0.5 + 0.5 * sin( vRun * 12.566 - uTime );
  vec3 wire = mix( uWire, vec3( 1.0, 0.93, 1.0 ), shine );
  gl_FragColor = vec4( mix( uColor, wire, core ), max( max( core, rim * 0.92 ), glow ) );
  #include <colorspace_fragment>
}`;

/** Riempie i salti tra i punti di un giro chiuso e ne arrotonda gli angoli: il tubo non si spezza. */
export function soften(points: THREE.Vector3[]) {
  const step = 0.06;
  let dense: { point: THREE.Vector3; soft: boolean }[] = points.flatMap((point, i) => {
    const next = points[(i + 1) % points.length];
    const gap = Math.round(point.distanceTo(next) / step);
    // Due passi non sono un salto ma una pendenza: riempirla in linea retta la renderebbe ondulata.
    const parts = gap > 2 ? gap : 1;
    return Array.from({ length: parts }, (_, k) => ({ point: point.clone().lerp(next, k / parts), soft: parts > 1 }));
  });
  // Solo attorno ai salti: gli altri angoli seguono già il bordo.
  const near = dense.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].some((k) => dense.at((i + k) % dense.length)!.soft));
  for (let pass = 0; pass < 8; pass++) {
    dense = dense.map((current, i) => near[i]
      ? { ...current, point: current.point.clone().multiplyScalar(2).add(dense.at(i - 1)!.point).add(dense[(i + 1) % dense.length].point).divideScalar(4) }
      : current);
  }
  return dense.map(({ point }) => point);
}

interface NeonOptions {
  /** Raggio dell'alone. Oltre il raggio degli angoli il tubo si annoda. */
  radius: number;
  /** Spessore del filo, da 0 a 1 rispetto all'alone. */
  core: number;
  glow: number;
  wire?: THREE.ColorRepresentation;
  /** Colore del bordo e dell'alone. */
  color?: THREE.ColorRepresentation;
  closed?: boolean;
}

/** Filo al neon lungo i punti dati. `time` fa scorrere la luce. */
export function neon(points: THREE.Vector3[], time: { value: number }, { radius, core, glow, wire = "#dcbcff", color = "#7a22e8", closed = true }: NeonOptions) {
  const curve = new THREE.CatmullRomCurve3(points, closed, "centripetal");
  // Con le 200 divisioni predefinite i punti si addensano a caso negli angoli.
  curve.arcLengthDivisions = points.length * 4;
  const around = 14;
  const geometry = new THREE.TubeGeometry(curve, points.length * 2, radius, around, closed);
  const along = geometry.tangents.flatMap((t) => Array.from({ length: around + 1 }, () => t.toArray()).flat());
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 3));
  const material = new THREE.ShaderMaterial({
    vertexShader: neonVertex,
    fragmentShader: neonFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uCore: { value: core },
      uGlow: { value: glow },
      uTime: time,
      uColor: { value: new THREE.Color(color) },
      uWire: { value: new THREE.Color(wire) },
    },
  });
  return new THREE.Mesh(geometry, material);
}

/** Quello che si riflette nel vetro nero: una finestra morbida e due pannelli viola. */
export function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#040208");
  const panel = (color: string, power: number, position: [number, number, number], size: number) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel("#cfc4ff", 0.6, [-5, 7, 3], 5);
  panel("#8b3dff", 3, [7, -3, -4], 3);
  panel("#7a2cf0", 1.5, [1, -7, -4], 4);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.06);
  generator.dispose();
  room.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return target;
}
