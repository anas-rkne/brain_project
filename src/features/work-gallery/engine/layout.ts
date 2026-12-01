import * as THREE from 'three'

import type { WorkProject } from '@/content/work'

import type { LayoutConfig, LayoutTransform } from './types'

const DESKTOP_REF = { w: 5760, h: 3100 }
const MOBILE_REF = { w: 2137, h: 1644 }

export function createLayoutConfig(isMobile: boolean): LayoutConfig {
  const refW = isMobile ? MOBILE_REF.w : DESKTOP_REF.w
  const refH = isMobile ? MOBILE_REF.h : DESKTOP_REF.h
  const minRadius = 2500
  const maxRadius = 5500
  const populatedAngle = isMobile ? 360 : 270
  const halfPopulateAngleRad = (populatedAngle / 2) * (Math.PI / 180)
  const circumference = 2 * Math.PI * minRadius
  const usedCircumference = circumference * (populatedAngle / 360)
  const cylinderHeight = usedCircumference / (refW / refH)
  const scaleUpFactor = usedCircumference / refW

  return {
    refW,
    refH,
    minRadius,
    maxRadius,
    populatedAngle,
    halfPopulateAngleRad,
    circumference,
    usedCircumference,
    cylinderHeight,
    scaleUpFactor,
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * The generated layout is a hand-tuned scatter, and a few covers land on top
 * of each other. Relax the rectangles apart in reference space before they go
 * to the cylinder, so no project ever covers another one — with a real gap,
 * not just a mathematically-touching edge.
 */
export function resolveLayout(
  projects: WorkProject[],
  isMobile: boolean,
): Map<string, { x: number; y: number }> {
  const refW = isMobile ? MOBILE_REF.w : DESKTOP_REF.w
  const refH = isMobile ? MOBILE_REF.h : DESKTOP_REF.h
  const scaleX = isMobile ? MOBILE_REF.w / DESKTOP_REF.w : 1
  const scaleY = isMobile ? MOBILE_REF.h / DESKTOP_REF.h : 1

  const items = projects.map((project) => {
    const width = project.layout.width * scaleX
    const height = width * (project.cover.height / project.cover.width)
    return {
      project,
      x: project.layout.x * scaleX,
      y: project.layout.y * scaleY,
      width,
      height,
    }
  })

  const padX = refW * 0.009
  const padY = refH * 0.016

  for (let iteration = 0; iteration < 900; iteration += 1) {
    let moved = false

    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i]
        const b = items[j]
        const dx = a.x + a.width / 2 - (b.x + b.width / 2)
        const dy = a.y + a.height / 2 - (b.y + b.height / 2)
        const overlapX = (a.width + b.width) / 2 + padX - Math.abs(dx)
        const overlapY = (a.height + b.height) / 2 + padY - Math.abs(dy)

        if (overlapX <= 0 || overlapY <= 0) continue

        if (overlapX < overlapY) {
          const shift = ((dx >= 0 ? 1 : -1) * overlapX) / 2
          a.x += shift
          b.x -= shift
        } else {
          const shift = ((dy >= 0 ? 1 : -1) * overlapY) / 2
          a.y += shift
          b.y -= shift
        }
        moved = true
      }
    }

    for (const item of items) {
      item.x = clamp(item.x, 0, refW - item.width)
      item.y = clamp(item.y, 0, refH - item.height)
    }

    if (!moved) break
  }

  const resolved = new Map<string, { x: number; y: number }>()
  for (const item of items) {
    resolved.set(item.project.slug, { x: item.x / scaleX, y: item.y / scaleY })
  }
  return resolved
}

/**
 * The exact cylinder mapping from the reference:
 * x → angle, y → height, z → radius + size.
 */
export function computeTransform(
  project: WorkProject,
  config: LayoutConfig,
  isMobile: boolean,
  position?: { x: number; y: number },
): LayoutTransform {
  const layout = project.layout
  const sourceRef = isMobile ? MOBILE_REF : DESKTOP_REF
  const scaleX = isMobile ? sourceRef.w / DESKTOP_REF.w : 1
  const scaleY = isMobile ? sourceRef.h / DESKTOP_REF.h : 1

  const x = (position?.x ?? layout.x) * scaleX
  const y = (position?.y ?? layout.y) * scaleY
  const width = layout.width * scaleX
  const height = width * (project.cover.height / project.cover.width)
  const z = clamp(layout.z, 0, 1)

  const n = 1 + z * 1.2
  const baseW = width * config.scaleUpFactor
  const baseH = height * config.scaleUpFactor

  const worldWidth = baseW * n
  const worldHeight = baseH * n

  const horizontalOffset = baseW / config.usedCircumference / 2
  const verticalOffset = baseH / config.cylinderHeight / 2

  const horizontalPosition = x / config.refW + horizontalOffset
  const verticalPosition = y / config.refH + verticalOffset

  const radius = config.minRadius + (config.maxRadius - config.minRadius) * z
  const angle =
    -Math.PI / 2 +
    (horizontalPosition * config.populatedAngle * Math.PI) / 180 -
    config.halfPopulateAngleRad
  const positionY = (0.5 - verticalPosition) * config.cylinderHeight
  const positionX = radius * Math.cos(angle)
  const positionZ = radius * Math.sin(angle)

  return {
    position: new THREE.Vector3(positionX, positionY, positionZ),
    angle,
    worldWidth,
    worldHeight,
  }
}

export const shortestAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

/** Centroid angle of a set of items, used to bring a category to the front. */
export function centroidAngle(angles: number[]): number | null {
  if (!angles.length) return null
  const sx = angles.reduce((sum, angle) => sum + Math.sin(angle), 0)
  const sy = angles.reduce((sum, angle) => sum + Math.cos(angle), 0)
  return Math.atan2(sx, sy)
}
