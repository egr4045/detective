// VIS-1: манифест слоистых 2.5D-сцен. Сейчас слои — это нарисованные SVG-плейсхолдеры
// (нуар-морг). Когда будут 4K-слои из Nano Banana — меняем `svg` на `img: '/assets/scenes/...'`,
// движок SceneStage не трогаем. Координаты хотспотов — в % от сцены (viewBox 1600×900, 16:9).

export interface SceneLayer {
  id: string
  depth: number // сила параллакса (0 = почти статичен, 0.15 = сильный передний план)
  svg?: string
  img?: string
}

export interface Hotspot {
  nodeId: string // узел из content.ts; клик = то же действие, что и кнопка узла
  x: number; y: number; w: number; h: number // % от сцены
  label: string
}

export interface Scene {
  layers: SceneLayer[]
  hotspots: Hotspot[]
}

const SLICE = `preserveAspectRatio="xMidYMid slice"`

const bg = `<svg viewBox="0 0 1600 900" ${SLICE} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#262a30"/><stop offset="0.6" stop-color="#15181c"/><stop offset="1" stop-color="#0a0b0d"/>
    </linearGradient>
    <linearGradient id="bgFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b1e22"/><stop offset="1" stop-color="#070809"/>
    </linearGradient>
    <linearGradient id="moon" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#717e8a"/><stop offset="1" stop-color="#2b323a"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="640" fill="url(#bgWall)"/>
  <rect y="640" width="1600" height="260" fill="url(#bgFloor)"/>
  <g stroke="#2f343b" stroke-width="2" opacity="0.5">
    <line x1="0" y1="170" x2="1600" y2="170"/><line x1="0" y1="330" x2="1600" y2="330"/><line x1="0" y1="490" x2="1600" y2="490"/>
    <line x1="260" y1="0" x2="260" y2="640"/><line x1="560" y1="0" x2="560" y2="640"/><line x1="1080" y1="0" x2="1080" y2="640"/><line x1="1380" y1="0" x2="1380" y2="640"/>
  </g>
  <g>
    <rect x="1120" y="110" width="360" height="430" fill="url(#moon)" opacity="0.85"/>
    <g stroke="#3c434c" stroke-width="10" fill="none">
      <rect x="1120" y="110" width="360" height="430"/>
      <line x1="1300" y1="110" x2="1300" y2="540"/><line x1="1120" y1="325" x2="1480" y2="325"/>
    </g>
  </g>
  <ellipse cx="720" cy="760" rx="520" ry="120" fill="#20252b" opacity="0.6"/>
</svg>`

const mid = `<svg viewBox="0 0 1600 900" ${SLICE} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b727b"/><stop offset="1" stop-color="#2a2f35"/></linearGradient>
    <linearGradient id="sheet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd3d8"/><stop offset="1" stop-color="#7d838b"/></linearGradient>
  </defs>
  <g>
    <rect x="40" y="430" width="250" height="320" rx="6" fill="#3a4046"/>
    <rect x="40" y="430" width="250" height="320" rx="6" fill="none" stroke="#23272c" stroke-width="4"/>
    <g fill="#2b3035"><rect x="60" y="455" width="210" height="80" rx="4"/><rect x="60" y="555" width="210" height="80" rx="4"/><rect x="60" y="655" width="210" height="75" rx="4"/></g>
    <g fill="#7c848d"><circle cx="165" cy="495" r="6"/><circle cx="165" cy="595" r="6"/><circle cx="165" cy="692" r="6"/></g>
    <rect x="70" y="405" width="180" height="28" rx="6" fill="#565d65"/>
    <rect x="95" y="386" width="40" height="22" rx="3" fill="#8a929b"/>
    <rect x="150" y="390" width="26" height="18" rx="3" fill="#8a929b"/>
  </g>
  <g>
    <rect x="470" y="560" width="660" height="40" rx="10" fill="url(#steel)"/>
    <rect x="500" y="600" width="26" height="170" fill="#23272c"/><rect x="1074" y="600" width="26" height="170" fill="#23272c"/>
    <path d="M500 560 q60 -70 150 -64 q120 8 360 6 q120 -2 120 58 z" fill="url(#sheet)"/>
    <path d="M650 512 q40 -34 86 0 q-44 18 -86 0z" fill="#bcc1c7" opacity="0.8"/>
    <rect x="1085" y="556" width="40" height="26" rx="3" fill="#e7e0cf" transform="rotate(8 1105 569)"/>
  </g>
  <g opacity="0.55" fill="#101315">
    <ellipse cx="1300" cy="430" rx="46" ry="54"/>
    <rect x="1252" y="470" width="96" height="250" rx="36"/>
  </g>
</svg>`

const light = `<svg viewBox="0 0 1600 900" ${SLICE} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6da" stop-opacity="0.55"/><stop offset="1" stop-color="#fff6da" stop-opacity="0"/></linearGradient>
    <radialGradient id="pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9b0" stop-opacity="0.5"/><stop offset="100%" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M770 140 L520 600 H1090 L838 140 Z" fill="url(#cone)"/>
  <ellipse cx="800" cy="575" rx="300" ry="70" fill="url(#pool)"/>
</svg>`

const fog = `<svg viewBox="0 0 1600 900" ${SLICE} xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="f" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#aab2bd" stop-opacity="0.18"/><stop offset="100%" stop-color="#aab2bd" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="420" cy="720" rx="520" ry="130" fill="url(#f)"/>
  <ellipse cx="1100" cy="780" rx="560" ry="150" fill="url(#f)"/>
  <ellipse cx="780" cy="300" rx="640" ry="120" fill="url(#f)"/>
</svg>`

const fg = `<svg viewBox="0 0 1600 900" ${SLICE} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="vig" cx="50%" cy="46%" r="62%"><stop offset="58%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.78"/></radialGradient>
  </defs>
  <g>
    <line x1="800" y1="0" x2="800" y2="70" stroke="#1a1d20" stroke-width="6"/>
    <path d="M720 70 h160 l-34 70 h-92 z" fill="#15181b"/>
    <ellipse cx="800" cy="140" rx="46" ry="10" fill="#0e1012"/>
    <circle cx="800" cy="140" r="14" fill="#fff3d0" opacity="0.9"/>
  </g>
  <rect x="1500" y="0" width="100" height="900" fill="#070809"/>
  <rect x="1470" y="0" width="40" height="900" fill="#0c0e10"/>
  <rect width="1600" height="900" fill="url(#vig)"/>
</svg>`

export const SCENES: Record<string, Scene> = {
  morgue: {
    // порядок = back → front
    layers: [
      { id: 'bg', depth: 0.02, svg: bg },
      { id: 'mid', depth: 0.06, svg: mid },
      { id: 'light', depth: 0.05, svg: light },
      { id: 'fog', depth: 0.035, svg: fog },
      { id: 'fg', depth: 0.13, svg: fg },
    ],
    hotspots: [
      { nodeId: 'e_body', x: 33, y: 50, w: 34, h: 22, label: 'Тело' },
      { nodeId: 'e_tox', x: 2, y: 42, w: 18, h: 40, label: 'Токсикология' },
      { nodeId: 'e_orderly', x: 75, y: 40, w: 16, h: 45, label: 'Санитар' },
    ],
  },
}
