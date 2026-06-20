<script setup lang="ts">
// VIS-0: атмосферный слой — canvas-частицы (дождь / туман / пыль) + CSS-оверлеи
// (зерно, виньетка, леттербокс). Всё pointer-events:none, не мешает UI.
import { onMounted, onBeforeUnmount, ref } from 'vue'

const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
let ro: ResizeObserver | null = null
const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface Drop { x: number; y: number; len: number; spd: number; a: number }
interface Fog { x: number; y: number; r: number; spd: number; a: number }
interface Dust { x: number; y: number; r: number; vx: number; vy: number; a: number }

let drops: Drop[] = []
let fog: Fog[] = []
let dust: Dust[] = []
let W = 0, H = 0, DPR = 1
const mouse = { x: 0, y: 0 }

function seed() {
  drops = Array.from({ length: Math.round((W * H) / 14000) }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    len: 8 + Math.random() * 16, spd: 6 + Math.random() * 10, a: 0.06 + Math.random() * 0.16,
  }))
  fog = Array.from({ length: 5 }, () => ({
    x: Math.random() * W, y: H * (0.3 + Math.random() * 0.6),
    r: 180 + Math.random() * 260, spd: 0.15 + Math.random() * 0.35, a: 0.04 + Math.random() * 0.05,
  }))
  dust = Array.from({ length: 36 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.6,
    vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, a: 0.1 + Math.random() * 0.25,
  }))
}

function resize() {
  const c = canvas.value!
  DPR = Math.min(window.devicePixelRatio || 1, 1.5)
  W = c.clientWidth; H = c.clientHeight
  c.width = Math.round(W * DPR); c.height = Math.round(H * DPR)
  const ctx = c.getContext('2d')!
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
  seed()
}

function frame() {
  const ctx = canvas.value!.getContext('2d')!
  ctx.clearRect(0, 0, W, H)
  const mx = (mouse.x / W - 0.5)
  const my = (mouse.y / H - 0.5)

  // туман
  for (const f of fog) {
    f.x += f.spd
    if (f.x - f.r > W) f.x = -f.r
    const gx = f.x + mx * 30, gy = f.y + my * 18
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, f.r)
    g.addColorStop(0, `rgba(180,185,195,${f.a})`)
    g.addColorStop(1, 'rgba(180,185,195,0)')
    ctx.fillStyle = g
    ctx.fillRect(gx - f.r, gy - f.r, f.r * 2, f.r * 2)
  }

  // дождь
  ctx.strokeStyle = 'rgba(200,210,225,1)'
  ctx.lineWidth = 1
  for (const d of drops) {
    d.y += d.spd; d.x += d.spd * 0.18
    if (d.y > H) { d.y = -d.len; d.x = Math.random() * W }
    ctx.globalAlpha = d.a
    ctx.beginPath()
    ctx.moveTo(d.x, d.y)
    ctx.lineTo(d.x - d.len * 0.18, d.y - d.len)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // пыль
  for (const p of dust) {
    p.x += p.vx + mx * 0.4; p.y += p.vy + my * 0.4
    if (p.x < 0) p.x = W; if (p.x > W) p.x = 0
    if (p.y < 0) p.y = H; if (p.y > H) p.y = 0
    ctx.fillStyle = `rgba(220,225,235,${p.a})`
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
  }

  raf = requestAnimationFrame(frame)
}

function onMove(e: PointerEvent) { mouse.x = e.clientX; mouse.y = e.clientY }

onMounted(() => {
  resize()
  ro = new ResizeObserver(resize)
  ro.observe(canvas.value!)
  window.addEventListener('pointermove', onMove)
  if (reduce) { frameOnce() } else { raf = requestAnimationFrame(frame) }
})
function frameOnce() { // статичный кадр при reduced-motion
  const ctx = canvas.value!.getContext('2d')!
  ctx.clearRect(0, 0, W, H)
  ctx.globalAlpha = 0.12; ctx.strokeStyle = 'rgba(200,210,225,1)'
  for (const d of drops) { ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y - d.len); ctx.stroke() }
  ctx.globalAlpha = 1
}
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  window.removeEventListener('pointermove', onMove)
})
</script>

<template>
  <canvas ref="canvas" class="fx-canvas" aria-hidden="true"></canvas>
  <div class="fx-vignette" aria-hidden="true"></div>
  <div class="fx-grain" aria-hidden="true"></div>
  <div class="fx-bar fx-bar-top" aria-hidden="true"></div>
  <div class="fx-bar fx-bar-bottom" aria-hidden="true"></div>
</template>
