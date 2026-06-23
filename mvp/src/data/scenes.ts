// VIS-1: манифест слоистых 2.5D-сцен. Слои — картинки из Nano Banana (ч/б фотонуар).
// Порядок = back → front. light/fog сгенерены на ЧЁРНОМ фоне и накладываются режимом
// `screen` (см. styles.css), поэтому чёрный исчезает. Координаты хотспотов — в % от сцены.
// SVG-поле оставлено в типе для возможных рисованных плейсхолдеров.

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

// Стандартная стопка 5 слоёв для локации (файлы в public/assets/scenes/<loc>/).
function imgLayers(loc: string): SceneLayer[] {
  return [
    { id: 'bg', depth: 0.02, img: `/assets/scenes/${loc}/bg.webp` },
    { id: 'mid', depth: 0.06, img: `/assets/scenes/${loc}/mid.png` },
    { id: 'light', depth: 0.05, img: `/assets/scenes/${loc}/light.webp` },
    { id: 'fog', depth: 0.035, img: `/assets/scenes/${loc}/fog.webp` },
    { id: 'fg', depth: 0.13, img: `/assets/scenes/${loc}/fg.png` },
  ]
}

export const SCENES: Record<string, Scene> = {
  // Морг — стартовая локация Судмедэксперта.
  morgue: {
    layers: imgLayers('morgue'),
    hotspots: [
      { nodeId: 'e_body', x: 33, y: 50, w: 34, h: 22, label: 'Тело' },
      { nodeId: 'e_tox', x: 2, y: 42, w: 18, h: 40, label: 'Токсикология' },
      { nodeId: 'e_orderly', x: 75, y: 40, w: 16, h: 45, label: 'Санитар' },
    ],
  },
  // Маяк — стартовая локация Детектива (id локации в content.ts = 'scene').
  scene: {
    layers: imgLayers('scene'),
    hotspots: [
      { nodeId: 'c_photos', x: 16, y: 56, w: 36, h: 32, label: 'Тело на камнях' },
    ],
  },
  // Полицейский участок (вторая локация Детектива). c_captain скрыт до передачи —
  // его хотспот сам появится (v-show по game.nodesHere).
  precinct: {
    layers: imgLayers('precinct'),
    hotspots: [
      { nodeId: 'c_records', x: 36, y: 52, w: 28, h: 26, label: 'Дело Веры' },
      { nodeId: 'c_captain', x: 60, y: 36, w: 20, h: 46, label: 'Капитан' },
    ],
  },
}
