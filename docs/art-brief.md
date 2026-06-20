# Инструкция для нейросети-генератора: ассеты игры «Последний гудок»

Ты — агент-генератор изображений (модель уровня **Nano Banana / Gemini Image**). Твоя задача —
сгенерировать визуальные ассеты для нуар-детектива и сохранить каждый файл под точным именем в
точную папку. Стиль игры: **кинематографичный чёрно-белый фотонуар, 1948 год.**

## Как работать
- Выполняй **ЗАДАЧИ по порядку, сверху вниз, по одной за раз** (можно «потихоньку» — спешки нет).
- В каждой задаче указано: **что сгенерировать**, **какие прошлые файлы приложить референсом**,
  **промпт**, **имя файла**, **папку**, **критерий приёмки**.
- Промпты — на английском, не переводи и не сокращай их.
- Если результат не проходит «Проверку» — перегенерируй эту же задачу, не двигайся дальше.
- Генерация кода НЕ входит в твою задачу (подключение слоёв в проект делает отдельный кодовый шаг).

## Глобальные правила (соблюдай во ВСЕХ задачах)
1. **Стиль-преамбула** — добавляй её в начало каждого промпта дословно:
   ```
   Cinematic 1948 film-noir, black-and-white photographic still, hard chiaroscuro key light
   with deep crushed shadows, volumetric haze, wet reflective surfaces, fine 35mm film grain,
   anamorphic look, shallow depth of field, moody and desaturated, a single warm practical light.
   Negative: color, text, letters, logos, watermark, modern objects, cartoon, oversaturated.
   ```
2. **Консистентность через референсы.** Первой генерируется ЗАДАЧА 1 (мастер-кадр). Дальше
   **прикладывай указанные референс-изображения** к каждой генерации — так весь мир будет в одном стиле,
   а персонажи/сцены не «поплывут».
3. **Соотношение сторон:** сцены и их слои — **16:9**; портреты — **3:4**.
4. **Разрешение:** генерируй максимально крупно (4K если доступно), сохраняй сцены ~**2560×1440**,
   портреты ~**1200 px** по большей стороне.
5. **Формат и фон зависят от типа слоя — это критично:**

   | Тип | Фон при генерации | Формат файла |
   |---|---|---|
   | фон сцены (`bg`) | непрозрачный | `.webp` |
   | средний/передний план (`mid`,`fg`) | **полностью прозрачный (alpha)** | **`.png`** |
   | свет (`light`), туман (`fog`) | **чисто чёрный** | `.webp` |
   | портреты, предметы | прозрачный (alpha) | `.png` |

   (Свет и туман на чёрном фоне — так задумано: движок убирает чёрный режимом наложения `screen`.)
6. **Вес файла** — оптимизируй до **< 600 КБ**.
7. Если прозрачность выходит грязной — добавь в промпт `clean cut-out, fully transparent background,
   sharp alpha edges` или прогони результат через удаление фона.

---

# ЗАДАЧИ — Приоритет A (обязательно: сцена «Морг» + персонажи)

## ЗАДАЧА 1 — Мастер-кадр стиля
- **Референсы:** нет (это эталон).
- **Промпт:**
  ```
  [СТИЛЬ-ПРЕАМБУЛА]
  Establishing wide shot of a rain-soaked 1948 harbor city at night: cobbled street, glowing gas
  lamps, fog rolling off the docks, wet pavement reflections, a distant lighthouse beam.
  This frame defines the visual style of the whole game. 16:9.
  ```
- **Файл:** `master-style.png` → **Папка:** `mvp/art-source/`
- **Проверка:** ч/б, дождь, туман, жёсткий свет/тени, без цвета и текста.

## ЗАДАЧА 2 — Лист персонажа: Судмедэксперт
- **Референсы:** `master-style.png`.
- **Промпт:**
  ```
  [СТИЛЬ-ПРЕАМБУЛА]
  Character reference sheet of ONE consistent man: a 1948 forensic coroner. Late 40s, gaunt,
  round wire glasses, slicked grey hair, white lab coat over a waistcoat. Show front view, 3/4 view
  and profile, plus four expression headshots (neutral, suspicious, tired, alarmed). Identical face
  and wardrobe in every view. Plain dark studio background, single hard key light. 16:9.
  ```
- **Файл:** `expert.png` → **Папка:** `mvp/public/assets/characters/`
- **Проверка:** одно и то же лицо во всех ракурсах.

## ЗАДАЧА 3 — Лист персонажа: Детектив
- **Референсы:** `master-style.png`.
- **Промпт:**
  ```
  [СТИЛЬ-ПРЕАМБУЛА]
  Character reference sheet of ONE consistent man: a 1948 police detective sergeant. 30s, broad,
  stubble, grey fedora, rumpled trench coat over shirt and loosened tie, holding a cigarette.
  Front, 3/4 and profile views plus four expressions. Identical face and wardrobe everywhere.
  Plain dark studio background, hard key light. 16:9.
  ```
- **Файл:** `cop.png` → **Папка:** `mvp/public/assets/characters/`

## ЗАДАЧА 4 — Портрет NPC: санитар Дойл
- **Референсы:** `master-style.png`.
- **Промпт:**
  ```
  [СТИЛЬ-ПРЕАМБУЛА]
  Half-body portrait of a nervous young 1948 morgue orderly, late 20s, thin, stained white apron,
  sweaty, glancing sideways with unease, standing in a dim tiled morgue. 3:4 portrait.
  ```
- **Файл:** `doyle.png` → **Папка:** `mvp/public/assets/characters/`

## ЗАДАЧА 5 — Базовый кадр локации «Морг» (внутренний эталон сцены)
- **Референсы:** `master-style.png`.
- **Важно — сохрани раскладку:** шкаф СЛЕВА, стол с телом В ЦЕНТРЕ, санитар СПРАВА у двери,
  окно справа сзади, лампа сверху по центру. (От этого зависят кликабельные зоны в игре.)
- **Промпт:**
  ```
  [СТИЛЬ-ПРЕАМБУЛА]
  Interior of a 1948 city morgue at night. A steel autopsy table with a sheeted body in the CENTER;
  a tall instrument cabinet / drawer wall on the LEFT; a tall barred window with cold moonlight on the
  RIGHT-back; a nervous orderly standing on the RIGHT near a doorway; wet tiled floor; a single overhead
  surgical lamp casting a hard cone of light from the TOP-center; haze in the air. Wide static eye-level
  shot. 16:9.
  ```
- **Файл:** `morgue-base.png` → **Папка:** `mvp/art-source/`

## ЗАДАЧИ 6–10 — Слои морга (к КАЖДОЙ прикладывай `morgue-base.png` референсом)
Цель — разобрать базовый кадр на слои для эффекта глубины. Сохраняй кадрировку и положение объектов.

**ЗАДАЧА 6 — фон (непрозрачный):**
```
Using THIS exact scene and camera, keep ONLY the background: the back wall, the barred window with
moonlight, and the tiled floor. Remove the table, body, cabinet, lamp and any people; fill the gaps
plausibly. Keep identical framing. Opaque. 16:9.
```
→ **Файл:** `bg.webp` → **Папка:** `mvp/public/assets/scenes/morgue/`

**ЗАДАЧА 7 — средний план (ПРОЗРАЧНЫЙ фон):**
```
Using THIS exact scene and camera, keep ONLY the autopsy table with the sheeted body (center),
the instrument cabinet (left) and the standing orderly (right). Everything else FULLY TRANSPARENT.
Output PNG with clean alpha. Keep exact positions and framing.
```
→ **Файл:** `mid.png` → **Папка:** `mvp/public/assets/scenes/morgue/`

**ЗАДАЧА 8 — передний план (ПРОЗРАЧНЫЙ фон):**
```
Using THIS exact scene and camera, keep ONLY the foreground: the hanging overhead surgical lamp
fixture at the top, and the dark doorframe edge on the right side. Everything else FULLY TRANSPARENT.
Output PNG with clean alpha. Keep exact framing.
```
→ **Файл:** `fg.png` → **Папка:** `mvp/public/assets/scenes/morgue/`

**ЗАДАЧА 9 — свет (на ЧЁРНОМ фоне):**
```
Using THIS exact scene and camera, render ONLY the light: the hard cone of light from the overhead
lamp and the bright warm pool it casts on the table, as soft white-warm glow on a PURE BLACK
background. No objects, no outlines. 16:9.
```
→ **Файл:** `light.webp` → **Папка:** `mvp/public/assets/scenes/morgue/`

**ЗАДАЧА 10 — туман (на ЧЁРНОМ фоне):**
```
Using THIS exact scene and camera, render ONLY soft drifting fog and haze as pale grey mist on a
PURE BLACK background. No objects. 16:9.
```
→ **Файл:** `fog.webp` → **Папка:** `mvp/public/assets/scenes/morgue/`

---

# ЗАДАЧИ — Приоритет B (после A, по тем же правилам)

## ЗАДАЧА 11 — Сцена «Маяк» (5 слоёв по схеме задач 5–10)
Базовый кадр (референс `master-style.png`):
```
[СТИЛЬ-ПРЕАМБУЛА]
A storm-lashed rocky shore at the foot of a 1948 lighthouse at night; the beam sweeps through rain;
crashing surf; a covered body on the rocks in the foreground-left; wet black stones. Wide shot. 16:9.
```
Слои `bg/mid/fg/light/fog` — теми же формулировками, что в задачах 6–10 (подставь объекты маяка).
→ **Папка слоёв:** `mvp/public/assets/scenes/scene/`

## ЗАДАЧА 12 — Сцена «Полицейский участок» (5 слоёв)
Базовый кадр:
```
[СТИЛЬ-ПРЕАМБУЛА]
A smoky 1948 detective's office at night: a desk with a green-shaded lamp, stacked case files,
venetian blinds casting hard light stripes, a coat rack, frosted-glass door. Wide shot. 16:9.
```
→ **Папка слоёв:** `mvp/public/assets/scenes/precinct/`

## ЗАДАЧА 13 — Дополнительные портреты (3:4, alpha)
- Капитан порта Морл: `A composed, heavyset 1948 harbor master in uniform, calm cold stare.`
  → `captain.png` → `mvp/public/assets/characters/`
- Певица Вера Лэнг (жертва, для флешбэков): `A glamorous 1948 nightclub singer, sequined dress, sorrowful.`
  → `vera.png` → `mvp/public/assets/characters/`

## ЗАДАЧА 14 — Предметы-улики (каждый отдельным файлом, ПРОЗРАЧНЫЙ фон, alpha)
Шаблон промпта:
```
[СТИЛЬ-ПРЕАМБУЛА]
A single 1948 {ПРЕДМЕТ} isolated on a fully transparent background, top-down studio shot,
hard key light, fine detail, clean cut-out. PNG with clean alpha.
```
Сгенерируй: `protocol.png` (протокол вскрытия), `ticket.png` (билет в один конец),
`redbook.png` (потёртая красная учётная книга), `scalpel.png` (скальпель).
→ **Папка:** `mvp/public/assets/items/`

## ЗАДАЧА 15 — Документ для головоломки (осмотр с деталью)
```
[СТИЛЬ-ПРЕАМБУЛА]
A worn 1948 autopsy report sheet / telegram with a faint suspicious detail to spot, photographed flat,
top-down, hard light. 4:3.
```
→ `tox-report.png` → **Папка:** `mvp/public/assets/puzzles/`

---

# ГОТОВО, КОГДА
- Приоритет A: лежат `master-style.png`, `morgue-base.png` (в `art-source/`); `expert.png`, `cop.png`,
  `doyle.png` (в `characters/`); `bg.webp`, `mid.png`, `fg.png`, `light.webp`, `fog.webp`
  (в `scenes/morgue/`).
- Все файлы — в правильном формате/фоне по таблице правил, < 600 КБ, единый стиль.
- После этого человек/кодовый агент подключит слои в `src/data/scenes.ts` (не твоя задача).

## Карта папок (куда что класть)
```
mvp/art-source/                      master-style.png, morgue-base.png, *-sheet.png   (референсы, в игру не идут)
mvp/public/assets/characters/        expert.png  cop.png  doyle.png  captain.png  vera.png
mvp/public/assets/scenes/morgue/     bg.webp  mid.png  fg.png  light.webp  fog.webp
mvp/public/assets/scenes/scene/      (маяк, те же 5 файлов)
mvp/public/assets/scenes/precinct/   (участок, те же 5 файлов)
mvp/public/assets/items/             protocol.png  ticket.png  redbook.png  scalpel.png
mvp/public/assets/puzzles/           tox-report.png
```
