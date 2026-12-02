import { gsap } from 'gsap'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { SavePass } from 'three/examples/jsm/postprocessing/SavePass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { BlendShader } from 'three/examples/jsm/shaders/BlendShader.js'
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js'

import type { WorkFilter, WorkProject } from '@/content/work'

import {
  centroidAngle,
  computeTransform,
  createLayoutConfig,
  resolveLayout,
  shortestAngle,
} from './layout'
import { galleryFragmentShader, galleryVertexShader } from './shaders'
import type { GalleryHandle, GalleryItem, GalleryOptions } from './types'

const DISTANCE = 800
const UP = new THREE.Vector3(0, 1, 0)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function matchesCategory(project: WorkProject, category: WorkFilter) {
  if (category === 'all') return true
  if (category === 'featured') return project.featured
  return project.category === category
}

function makePlaceholderTexture(project: WorkProject): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round(512 * (project.cover.height / project.cover.width))
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = 'rgba(251, 226, 61, 0.6)'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20)
    ctx.fillStyle = '#fbe23d'
    ctx.font = '600 42px "Space Grotesk", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const label = project.name.length > 18 ? `${project.name.slice(0, 17)}…` : project.name
    ctx.fillText(label, canvas.width / 2, canvas.height / 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createGallery(options: GalleryOptions): GalleryHandle {
  const { canvas, projects, isMobile, reducedMotion, initialCategory, callbacks } = options

  // `isMobile` describes the layout (narrow viewport), not the input device.
  // A narrow desktop window still drives the gallery with a mouse, and a wide
  // touch screen still drives it with a finger, so input is tracked separately.
  const hasTouch =
    navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches
  let lastPointerType: string = hasTouch ? 'touch' : 'mouse'

  const config = createLayoutConfig(isMobile)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#050505')

  const camera = new THREE.PerspectiveCamera(60, 1, 1, 20000)
  camera.position.set(0, 0, DISTANCE)

  const group = new THREE.Group()
  scene.add(group)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor('#050505', 1)
  // Desktop used to render at a 1x pixel ratio, which made every cover look
  // soft on 1.25x / 1.5x / 2x displays. Match the screen instead (capped for
  // fill-rate), the cylinder only costs a few thousand triangles.
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))

  let composer: EffectComposer | null = null
  let savePass: SavePass | null = null
  let blendPass: ShaderPass | null = null

  if (!isMobile && !reducedMotion) {
    try {
      composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))

      const width = Math.max(1, Math.floor(window.innerWidth * 0.25))
      const height = Math.max(1, Math.floor(window.innerHeight * 0.25))
      savePass = new SavePass(
        new THREE.WebGLRenderTarget(width, height, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: false,
          format: THREE.RGBAFormat,
          type: THREE.UnsignedByteType,
        }),
      )

      blendPass = new ShaderPass(BlendShader, 'tDiffuse1')
      blendPass.uniforms.tDiffuse2.value = savePass.renderTarget.texture
      blendPass.uniforms.mixRatio.value = 0

      const copyPass = new ShaderPass(CopyShader)
      copyPass.renderToScreen = true

      composer.addPass(blendPass)
      composer.addPass(savePass)
      composer.addPass(copyPass)
    } catch (error) {
      console.warn('[work-gallery] motion blur unavailable', error)
      composer = null
      savePass = null
      blendPass = null
    }
  }

  const items: GalleryItem[] = []
  const meshes: THREE.Mesh[] = []
  const textureLoader = new THREE.TextureLoader()
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8)

  // Hovering swaps in the 1400px cover for the one card under the cursor and
  // keeps a tiny LRU so repeated hovers stay instant without holding 55 large
  // textures on the GPU.
  const HI_RES_LIMIT = 3
  const hiResCache = new Map<string, THREE.Texture>()
  const hiResOrder: string[] = []
  const hiResLoading = new Set<string>()

  const configureTexture = (texture: THREE.Texture) => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = maxAnisotropy
  }

  const applyTexture = (item: GalleryItem, texture: THREE.Texture) => {
    item.texture = texture
    item.mesh.material.uniforms.uTexture.value = texture
  }

  const evictHiRes = () => {
    while (hiResOrder.length > HI_RES_LIMIT) {
      const slug = hiResOrder.shift()
      if (!slug) break
      const cached = hiResCache.get(slug)
      if (!cached) continue
      const owner = items.find((entry) => entry.project.slug === slug)
      if (owner && owner.texture === cached) applyTexture(owner, owner.baseTexture)
      cached.dispose()
      hiResCache.delete(slug)
    }
  }

  const requestHiRes = (item: GalleryItem) => {
    const slug = item.project.slug
    const cached = hiResCache.get(slug)
    if (cached) {
      applyTexture(item, cached)
      const at = hiResOrder.indexOf(slug)
      if (at >= 0) hiResOrder.splice(at, 1)
      hiResOrder.push(slug)
      return
    }
    if (hiResLoading.has(slug)) return
    hiResLoading.add(slug)

    textureLoader.load(
      item.project.cover.srcLarge,
      (texture) => {
        hiResLoading.delete(slug)
        if (!running || !items.includes(item)) {
          texture.dispose()
          return
        }
        configureTexture(texture)
        hiResCache.set(slug, texture)
        hiResOrder.push(slug)
        evictHiRes()
        if (hoveredSlug === slug) applyTexture(item, texture)
      },
      undefined,
      () => {
        hiResLoading.delete(slug)
      },
    )
  }

  let loaded = 0
  let ready = false
  let introStarted = false
  let introActive = !reducedMotion
  let introTl: gsap.core.Timeline | null = null
  let introFallback: number | null = null

  let activeCategory: WorkFilter = initialCategory
  let hoveredSlug: string | null = null

  let pointerX = 0
  let pointerY = 0
  let pointerVX = 0
  let curve = 0
  let tilt = 0

  let yawTarget = 0
  let yTarget = 0
  let dragging = false
  let dragX = 0
  let dragY = 0
  let dragMoved = 0
  let dragStart = 0

  let swayH = 0
  let swayAmp = 0

  let running = true
  let fpsFrames = 0
  let fpsTime = 0
  let fpsChecked = false

  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  const clock = new THREE.Clock()

  /* ------------------------------------------------------------------ */
  /* Layout + meshes                                                     */
  /* ------------------------------------------------------------------ */

  const resolvedPositions = resolveLayout(projects, isMobile)

  for (const project of projects) {
    const transform = computeTransform(project, config, isMobile, resolvedPositions.get(project.slug))

    let texture: THREE.Texture
    try {
      texture = textureLoader.load(
        project.cover.src,
        () => {
          loaded += 1
          callbacks.onProgress(loaded, projects.length)
          if (loaded >= projects.length) markReady()
        },
        undefined,
        () => {
          texture.dispose()
          loaded += 1
          callbacks.onProgress(loaded, projects.length)
          if (loaded >= projects.length) markReady()
        },
      )
      configureTexture(texture)
    } catch {
      texture = makePlaceholderTexture(project)
      loaded += 1
      callbacks.onProgress(loaded, projects.length)
      if (loaded >= projects.length) markReady()
    }

    const uniforms = {
      uTexture: { value: texture },
      uOpacity: { value: reducedMotion ? project.layout.opacity : 0 },
      uWarpProgress: { value: 0 },
      uCurveAmountX: { value: 0 },
      uCurveAmountY: { value: 0 },
      uImageWidth: { value: transform.worldWidth },
      uImageHeight: { value: transform.worldHeight },
      uSizeFactorX: { value: transform.worldWidth / 2000 },
      uSizeFactorY: { value: transform.worldHeight / 2000 },
      uTiltAngle: { value: 0 },
      uHighlight: { value: 0 },
    }

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: galleryVertexShader,
      fragmentShader: galleryFragmentShader,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: true,
    })

    const geometry = new THREE.PlaneGeometry(transform.worldWidth, transform.worldHeight, 24, 24)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.copy(transform.position)
    mesh.lookAt(new THREE.Vector3(0, transform.position.y, 0))
    mesh.userData.slug = project.slug

    const originalQuaternion = mesh.quaternion.clone()

    const sign = transform.position.x >= 0 ? 1 : -1
    const startQuaternion = originalQuaternion
      .clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, (sign * Math.PI) / 6))

    if (!reducedMotion) mesh.quaternion.copy(startQuaternion)

    group.add(mesh)

    const item: GalleryItem = {
      project,
      mesh: mesh as GalleryItem['mesh'],
      texture,
      baseTexture: texture,
      angle: transform.angle,
      baseOpacity: project.layout.opacity,
      originalQuaternion,
      startQuaternion,
      targetQuaternion: originalQuaternion.clone(),
      targetOpacity: reducedMotion ? project.layout.opacity : 0,
      targetScale: 1,
      targetWarp: 0,
      targetHighlight: 0,
      currentOpacity: reducedMotion ? project.layout.opacity : 0,
      currentScale: 1,
      currentWarp: 0,
      currentHighlight: 0,
      introDelay: isMobile ? 0.35 : 0.15,
    }

    items.push(item)
    meshes.push(mesh)
  }

  /* ------------------------------------------------------------------ */
  /* Camera / sway / resize                                             */
  /* ------------------------------------------------------------------ */

  function computeFov(height: number) {
    if (isMobile) return 74
    return (180 * (2 * Math.atan(height / 2 / DISTANCE))) / Math.PI
  }

  function computeSway() {
    const fovRad = (camera.fov * Math.PI) / 180
    const hFov = (2 * Math.atan(Math.tan(fovRad / 2) * camera.aspect) * 180) / Math.PI
    if (isMobile) {
      swayH = ((135 - hFov / 8) * Math.PI) / 180
      swayAmp = config.cylinderHeight / 2 - window.innerHeight * 0.25
    } else {
      swayH = ((135 - hFov / 2) * Math.PI) / 180
      const ampBase = config.cylinderHeight / 2
      swayAmp = ampBase - window.innerHeight + window.innerHeight * 0.15
    }
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth
    const height = canvas.clientHeight || window.innerHeight
    camera.aspect = width / height
    camera.fov = computeFov(height)
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    composer?.setSize(width, height)
    if (savePass) {
      savePass.renderTarget.setSize(
        Math.max(1, Math.floor(width * 0.25)),
        Math.max(1, Math.floor(height * 0.25)),
      )
    }
    computeSway()
  }

  resize()

  /* ------------------------------------------------------------------ */
  /* States                                                             */
  /* ------------------------------------------------------------------ */

  function faceCameraQuaternion(item: GalleryItem) {
    const saved = item.mesh.quaternion.clone()
    item.mesh.lookAt(camera.position)
    const target = item.mesh.quaternion.clone()
    item.mesh.quaternion.copy(saved)

    const sign = Math.cos(item.angle) >= 0 ? 1 : -1
    target.multiply(new THREE.Quaternion().setFromAxisAngle(UP, (sign * Math.PI) / 8))
    return target
  }

  function refreshTargets() {
    for (const item of items) {
      const match = matchesCategory(item.project, activeCategory)
      let opacity = item.baseOpacity
      let scale = 1
      let warp = 0
      let highlight = 0
      let face = false

      if (!match) {
        opacity = 0
        scale = 0.9
        warp = 1
      } else if (hoveredSlug) {
        if (item.project.slug === hoveredSlug) {
          // The hovered cover turns to the camera, gains a touch of scale and
          // exposure, and gets crop marks — it becomes the clearest card in
          // the field instead of being the only one left alive.
          opacity = 1
          scale = 1.08
          highlight = 1
          face = true
        } else {
          // Everything else stays on screen at full turn: only a gentle
          // settle in opacity/scale, no warp, nothing disappears.
          opacity = item.baseOpacity * 0.62
          scale = 0.985
        }
      } else if (activeCategory !== 'all') {
        opacity = item.baseOpacity
        scale = 0.975
        face = true
      }

      item.targetOpacity = opacity
      item.targetScale = scale
      item.targetWarp = warp
      item.targetHighlight = highlight
      item.targetQuaternion = face ? faceCameraQuaternion(item) : item.originalQuaternion.clone()
    }
  }

  function rotateGroupTo(desired: number, immediate = false) {
    const current = group.rotation.y
    const delta = shortestAngle(desired - current)
    if (immediate) {
      group.rotation.y = desired
      return
    }
    gsap.to(group.rotation, {
      y: current + delta,
      duration: 1.8,
      ease: 'power3.inOut',
      overwrite: true,
      onComplete: () => refreshTargets(),
    })
  }

  function setCategory(category: WorkFilter, immediate = false) {
    activeCategory = category
    if (category === 'all') {
      rotateGroupTo(0, immediate)
    } else {
      const angles = items
        .filter((item) => matchesCategory(item.project, category))
        .map((item) => item.angle)
      const centroid = centroidAngle(angles)
      if (centroid !== null) rotateGroupTo(-Math.PI / 2 - centroid, immediate)
    }
    refreshTargets()
  }

  function setHovered(slug: string | null) {
    if (hoveredSlug === slug) return
    hoveredSlug = slug

    if (slug) {
      const item = items.find((entry) => entry.project.slug === slug)
      if (item) requestHiRes(item)
    }

    refreshTargets()
    callbacks.onHover(slug)
    canvas.style.cursor = slug ? 'pointer' : isMobile ? 'grab' : 'default'
  }

  /* ------------------------------------------------------------------ */
  /* Intro                                                              */
  /* ------------------------------------------------------------------ */

  function finishIntro() {
    introActive = false
    for (const item of items) {
      item.currentOpacity = item.targetOpacity
      item.mesh.material.uniforms.uOpacity.value = item.currentOpacity
      item.mesh.quaternion.copy(item.originalQuaternion)
    }
    if (blendPass) {
      gsap.to(blendPass.uniforms.mixRatio, {
        value: 0.5,
        duration: 1.2,
        ease: 'power1.inOut',
      })
    }
    callbacks.onIntroDone()
  }

  function startIntro() {
    if (introStarted || reducedMotion) return
    introStarted = true
    camera.position.z = isMobile ? 4000 : 7000

    const timeline = gsap.timeline({ onComplete: finishIntro })
    introTl = timeline

    timeline.to(camera.position, { z: DISTANCE, duration: 3.5, ease: 'power1.inOut' }, 0)

    for (const item of items) {
      timeline.fromTo(
        item.mesh.material.uniforms.uOpacity,
        { value: 0 },
        {
          value: item.baseOpacity,
          duration: 3,
          ease: 'power1.inOut',
          delay: item.introDelay,
        },
        0,
      )
      timeline.to(
        item.mesh.quaternion,
        {
          x: item.originalQuaternion.x,
          y: item.originalQuaternion.y,
          z: item.originalQuaternion.z,
          w: item.originalQuaternion.w,
          duration: 1,
          ease: 'power1.inOut',
          onUpdate: () => item.mesh.quaternion.normalize(),
        },
        2.5,
      )
    }
  }

  function markReady() {
    if (ready) return
    ready = true
    callbacks.onReady()
    startIntro()
    if (introFallback !== null) {
      window.clearTimeout(introFallback)
      introFallback = null
    }
  }

  // Never leave the visitor on a blank screen if a texture stalls.
  introFallback = window.setTimeout(() => {
    if (!ready) markReady()
  }, 7000)

  setCategory(initialCategory, true)

  if (reducedMotion) {
    callbacks.onReady()
    callbacks.onIntroDone()
  }

  /* ------------------------------------------------------------------ */
  /* Picking                                                            */
  /* ------------------------------------------------------------------ */

  function pickAt(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointerNdc, camera)
    const hits = raycaster.intersectObjects(meshes, false)
    for (const hit of hits) {
      const item = items.find((entry) => entry.mesh === hit.object)
      if (item && item.currentOpacity > 0.08) return item.project.slug
    }
    return null
  }

  /* ------------------------------------------------------------------ */
  /* Pointer / touch                                                    */
  /* ------------------------------------------------------------------ */

  let lastPick = 0

  const onPointerMove = (event: PointerEvent) => {
    lastPointerType = event.pointerType

    // Drag-to-look works on a narrow layout with any pointer (mouse or touch)
    // and on touch screens in any layout. A wide screen driven by a mouse keeps
    // the hover behaviour.
    if (isMobile || event.pointerType === 'touch') {
      if (!dragging) return
      const dx = event.clientX - dragX
      const dy = event.clientY - dragY
      dragX = event.clientX
      dragY = event.clientY
      dragMoved += Math.abs(dx) + Math.abs(dy)
      yawTarget = clamp(yawTarget - dx * 0.004, -swayH, swayH)
      yTarget = clamp(yTarget + dy * 3.2, -config.cylinderHeight / 2 + 300, config.cylinderHeight / 2 - 300)
      return
    }

    pointerX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1)
    pointerY = clamp(-((event.clientY / window.innerHeight) * 2 - 1), -1, 1)
    pointerVX = event.movementX || 0

    gsap.to(camera.rotation, {
      y: -pointerX * swayH,
      duration: 2,
      ease: 'power4.out',
      overwrite: 'auto',
    })
    gsap.to(camera.position, {
      y: pointerY * swayAmp,
      duration: 2,
      ease: 'power4.out',
      overwrite: 'auto',
    })

    const now = performance.now()
    if (event.target === canvas && now - lastPick > 80) {
      lastPick = now
      setHovered(pickAt(event.clientX, event.clientY))
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    lastPointerType = event.pointerType
    if (event.target !== canvas) return
    // A wide screen driven by a mouse keeps click-to-open + hover. Touch input
    // and any pointer on a narrow layout can drag.
    if (event.pointerType === 'mouse' && !isMobile) return
    dragging = true
    dragX = event.clientX
    dragY = event.clientY
    dragMoved = 0
    dragStart = performance.now()
    canvas.style.cursor = 'grabbing'
    try {
      canvas.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic or already-released pointers have no capture target.
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    lastPointerType = event.pointerType

    if (dragging) {
      dragging = false
      canvas.style.cursor = isMobile || hasTouch ? 'grab' : 'default'
      const elapsed = performance.now() - dragStart
      // A tap (no movement, quick release) opens; a drag just looks around.
      if (dragMoved < 10 && elapsed < 500) {
        const slug = pickAt(event.clientX, event.clientY)
        if (slug) callbacks.onOpen(slug)
      }
      return
    }

    if (event.pointerType === 'mouse' && event.button === 0 && event.target === canvas) {
      const slug = pickAt(event.clientX, event.clientY)
      if (slug) callbacks.onOpen(slug)
    }
  }

  const onPointerLeave = () => {
    if (isMobile || lastPointerType === 'touch') return
    setHovered(null)
    pointerX = 0
    pointerY = 0
    gsap.to(camera.rotation, { y: 0, duration: 2, ease: 'power4.out', overwrite: 'auto' })
    gsap.to(camera.position, { y: 0, duration: 2, ease: 'power4.out', overwrite: 'auto' })
  }

  /* ------------------------------------------------------------------ */
  /* Render loop                                                        */
  /* ------------------------------------------------------------------ */

  function render() {
    if (!running) return

    const dt = Math.min(0.05, clock.getDelta())

    if (!introActive) {
      const k = 1 - Math.exp(-dt * 10)
      const kHighlight = 1 - Math.exp(-dt * 14)
      for (const item of items) {
        item.currentOpacity += (item.targetOpacity - item.currentOpacity) * k
        item.currentScale += (item.targetScale - item.currentScale) * k
        item.currentWarp += (item.targetWarp - item.currentWarp) * k
        item.currentHighlight += (item.targetHighlight - item.currentHighlight) * kHighlight

        const uniforms = item.mesh.material.uniforms
        uniforms.uOpacity.value = item.currentOpacity
        uniforms.uWarpProgress.value = item.currentWarp
        uniforms.uHighlight.value = item.currentHighlight
        item.mesh.scale.setScalar(item.currentScale)
        item.mesh.quaternion.slerp(item.targetQuaternion, k)
      }
    }

    // Drag-look applies to a narrow layout (any pointer) and to touch input in
    // any layout, mirroring the pointer handlers above.
    if (isMobile || lastPointerType === 'touch') {
      const k = 1 - Math.exp(-dt * 8)
      camera.rotation.y += (yawTarget - camera.rotation.y) * k
      camera.position.y += (yTarget - camera.position.y) * k
    }

    pointerVX *= 0.9
    const targetCurve = clamp(pointerVX * 0.0018, -0.07, 0.07)
    curve += (targetCurve - curve) * (1 - Math.exp(-dt * 6))
    const targetTilt = isMobile ? 0 : pointerX * 0.012
    tilt += (targetTilt - tilt) * (1 - Math.exp(-dt * 6))

    for (const item of items) {
      const uniforms = item.mesh.material.uniforms
      uniforms.uCurveAmountX.value = curve
      uniforms.uTiltAngle.value = tilt
    }

    if (composer) composer.render()
    else renderer.render(scene, camera)

    if (!fpsChecked) {
      fpsFrames += 1
      fpsTime += dt
      if (fpsTime > 1.5) {
        const fps = fpsFrames / fpsTime
        fpsChecked = true
        if (fps > 5 && fps < 30 && composer) {
          const deadComposer = composer
          composer = null
          savePass = null
          blendPass = null
          deadComposer.dispose()
          callbacks.onLowPower()
        }
      }
    }
  }

  function syncTicker() {
    if (running && !document.hidden) {
      gsap.ticker.add(render)
    } else {
      gsap.ticker.remove(render)
    }
  }

  const onVisibility = () => {
    clock.getDelta()
    syncTicker()
  }

  const onContextLost = (event: Event) => {
    event.preventDefault()
    running = false
    gsap.ticker.remove(render)
    callbacks.onFail('context-lost')
  }

  const onContextRestored = () => {
    if (running) return
    running = true
    clock.getDelta()
    syncTicker()
  }

  /* ------------------------------------------------------------------ */
  /* Wire up                                                            */
  /* ------------------------------------------------------------------ */

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          resize()
          refreshTargets()
        })
      : null
  resizeObserver?.observe(canvas)

  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibility)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  canvas.style.cursor = isMobile || hasTouch ? 'grab' : 'default'

  syncTicker()

  if (reducedMotion) {
    // No intro: show the finished state right away.
    for (const item of items) {
      item.mesh.material.uniforms.uOpacity.value = item.baseOpacity
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public handle                                                      */
  /* ------------------------------------------------------------------ */

  return {
    setCategory(category) {
      setCategory(category)
    },
    skipIntro() {
      introTl?.progress(1)
    },
    getItemCount() {
      return items.length
    },
    dispose() {
      running = false
      gsap.ticker.remove(render)
      introTl?.kill()
      if (introFallback !== null) window.clearTimeout(introFallback)
      resizeObserver?.disconnect()

      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)

      gsap.killTweensOf(camera.position)
      gsap.killTweensOf(camera.rotation)
      gsap.killTweensOf(group.rotation)

      for (const item of items) {
        gsap.killTweensOf(item.mesh.quaternion)
        gsap.killTweensOf(item.mesh.material.uniforms.uOpacity)
        item.mesh.geometry.dispose()
        item.mesh.material.dispose()
        item.baseTexture.dispose()
        group.remove(item.mesh)
      }

      for (const texture of hiResCache.values()) texture.dispose()
      hiResCache.clear()
      hiResOrder.length = 0
      hiResLoading.clear()

      items.length = 0
      meshes.length = 0

      composer?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
