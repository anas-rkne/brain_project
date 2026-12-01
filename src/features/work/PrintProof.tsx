'use client'

import { useEffect, useRef } from 'react'

import styles from './print-proof.module.css'

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

/**
 * One-shot print proof for the Work deck: a cream-ink halftone on dark paper
 * with a registration drift, resolving to the photograph in ~700ms. It runs
 * once per sheet, then the canvas is hidden and the real <Image> stays.
 */
const FRAG = `
precision mediump float;

uniform sampler2D uMap;
uniform vec2 uRes;
uniform vec2 uImage;
uniform float uResolve;

varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  float ca = uRes.x / uRes.y;
  float ia = uImage.x / uImage.y;
  vec2 s = ca > ia ? vec2(1.0, ia / ca) : vec2(ca / ia, 1.0);
  return (uv - 0.5) * s + 0.5;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = coverUv(vUv);
  vec3 photo = texture2D(uMap, uv).rgb;
  float lum = dot(photo, vec3(0.299, 0.587, 0.114));

  // 6px halftone cell, fixed to the plate
  vec2 cell = fract(gl_FragCoord.xy / 6.0) - 0.5;
  float dotMask = smoothstep(0.48, 0.14, length(cell));

  // dark paper, cream ink: bright areas carry the ink
  float inkAmount = smoothstep(0.12, 0.86, lum);
  float coverage = dotMask * (0.06 + 0.94 * inkAmount);

  vec3 paper = vec3(0.035, 0.035, 0.032);
  vec3 ink = vec3(0.953, 0.945, 0.918);
  vec3 proof = mix(paper, ink, coverage);

  // the photo layer is off-register until the proof locks
  vec2 shift = vec2((1.0 - uResolve) * 0.005, 0.0);
  vec3 color = texture2D(uMap, uv + shift).rgb;

  // hold the proof for the first fifth, then resolve
  float reveal = smoothstep(0.16, 1.0, uResolve);
  vec3 outCol = mix(proof, color, reveal);
  outCol += (hash(vUv * uRes) - 0.5) * 0.012;

  gl_FragColor = vec4(outCol, 1.0);
}
`

interface PrintProofProps {
  src: string
}

export function PrintProof({ src }: PrintProofProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    })
    if (!gl) return

    const fail = () => {
      canvas.dataset.failed = 'true'
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('shader')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || 'shader compile')
      }
      return shader
    }

    let program: WebGLProgram
    let buffer: WebGLBuffer | null = null
    let texture: WebGLTexture | null = null

    try {
      program = gl.createProgram() as WebGLProgram
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT))
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link')
    } catch {
      fail()
      return
    }

    gl.useProgram(program)

    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(program, 'uRes') as WebGLUniformLocation
    const uImage = gl.getUniformLocation(program, 'uImage') as WebGLUniformLocation
    const uResolve = gl.getUniformLocation(program, 'uResolve') as WebGLUniformLocation
    const uMap = gl.getUniformLocation(program, 'uMap') as WebGLUniformLocation

    texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.uniform1i(uMap, 0)

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))

      // A fresh program needs uRes even when the canvas keeps its size
      // (React remounts reuse the same canvas element).
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uRes, width, height)
    }

    resize()
    const observer = 'ResizeObserver' in window ? new ResizeObserver(resize) : null
    observer?.observe(canvas)

    let raf = 0
    let start = 0
    let cancelled = false
    let startTimer = 0

    const draw = (time: number) => {
      if (!start) start = time
      const progress = Math.min(1, (time - start) / 700)
      const eased = 1 - Math.pow(1 - progress, 3)

      gl.uniform1f(uResolve, eased)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      if (progress < 1) {
        raf = requestAnimationFrame(draw)
      } else {
        canvas.dataset.done = 'true'
      }
    }

    const onLost = (event: Event) => {
      event.preventDefault()
      fail()
    }
    canvas.addEventListener('webglcontextlost', onLost)

    const image = new Image()
    image.decoding = 'async'

    image.onload = async () => {
      try {
        if (image.decode) await image.decode()
        if (cancelled) return

        // Upload through a 2D canvas: reliable across decoders and keeps the
        // texture inside MAX_TEXTURE_SIZE without changing the display image.
        const maxSide = 1400
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
        const tw = Math.max(1, Math.round(image.naturalWidth * scale))
        const th = Math.max(1, Math.round(image.naturalHeight * scale))
        const source = document.createElement('canvas')
        source.width = tw
        source.height = th
        const ctx = source.getContext('2d')
        if (!ctx) throw new Error('2d')
        ctx.drawImage(image, 0, 0, tw, th)

        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
        gl.uniform2f(uImage, tw, th)

        // Let the deck and plate finish their quick entrance before the proof
        // starts, otherwise the first half of the effect happens off-screen.
        startTimer = window.setTimeout(() => {
          if (cancelled) return
          draw(performance.now())
          canvas.dataset.active = 'true'
        }, 180)
      } catch {
        fail()
      }
    }

    image.onerror = fail
    image.src = src

    const cleanup = () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.clearTimeout(startTimer)
      observer?.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      if (texture) gl.deleteTexture(texture)
      if (buffer) gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }

    return cleanup
  }, [src])

  return <canvas ref={canvasRef} className={styles.proof} aria-hidden="true" />
}
