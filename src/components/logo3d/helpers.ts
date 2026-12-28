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
