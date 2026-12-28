import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { soften } from '../logo3d/helpers'

// Un giro di 180 punti distanti circa 0,077, come il contorno del logo.
const ring = (z: (i: number) => number) =>
  Array.from({ length: 180 }, (_, i) => {
    const angle = (i / 180) * Math.PI * 2
    return new Vector3(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, z(i))
  })

describe('soften: il filo del neon non fa pieghe', () => {
  it('lascia com’è una discesa graduale, senza renderla ondulata', () => {
    const slope = ring((i) => Math.min(i, 180 - i) * 0.1)
    expect(soften(slope)).toEqual(slope)
  })

  it('riempie un salto netto tra davanti e dietro', () => {
    const points = soften(ring((i) => (i < 90 ? 0 : 0.67)))
    const gaps = points.map((p, i) => p.distanceTo(points[(i + 1) % points.length]))
    expect(points.length).toBeGreaterThan(180)
    expect(Math.max(...gaps)).toBeLessThan(0.12)
  })
})
