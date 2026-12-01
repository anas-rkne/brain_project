import type * as THREE from 'three'

import type { WorkFilter, WorkProject } from '@/content/work'

export interface GalleryCallbacks {
  onHover: (slug: string | null) => void
  onOpen: (slug: string) => void
  onProgress: (loaded: number, total: number) => void
  onReady: () => void
  onIntroDone: () => void
  onFail: (reason: string) => void
  onLowPower: () => void
}

export interface GalleryOptions {
  canvas: HTMLCanvasElement
  projects: WorkProject[]
  isMobile: boolean
  reducedMotion: boolean
  initialCategory: WorkFilter
  callbacks: GalleryCallbacks
}

export interface GalleryItem {
  project: WorkProject
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  texture: THREE.Texture
  baseTexture: THREE.Texture
  angle: number
  baseOpacity: number
  originalQuaternion: THREE.Quaternion
  startQuaternion: THREE.Quaternion
  targetQuaternion: THREE.Quaternion
  targetOpacity: number
  targetScale: number
  targetWarp: number
  targetHighlight: number
  currentOpacity: number
  currentScale: number
  currentWarp: number
  currentHighlight: number
  introDelay: number
}

export interface GalleryHandle {
  setCategory: (category: WorkFilter) => void
  skipIntro: () => void
  dispose: () => void
  getItemCount: () => number
}

export interface LayoutTransform {
  position: THREE.Vector3
  angle: number
  worldWidth: number
  worldHeight: number
}

export interface LayoutConfig {
  refW: number
  refH: number
  minRadius: number
  maxRadius: number
  populatedAngle: number
  halfPopulateAngleRad: number
  circumference: number
  usedCircumference: number
  cylinderHeight: number
  scaleUpFactor: number
}
