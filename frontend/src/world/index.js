// Contract: docs/contracts/world.md
// createWorld(canvas, input, { onEnter, onReady, onStep, onDuckTalk, onAchievement, onCollect })
//   -> { pause, resume, teleportTo, setNight, isNight, destroy }
import { glyph } from '../input/glyphs.js'
import { drawBubble, wrapText } from './bubble.js'
import { updateCamera, snapCamera } from './camera.js'
import { createCollectibles, drawCoffeeCup, drawFireflies } from './collectibles.js'
import {
  createDuckDialogue, isNearPond, isDuckHit, pondShoreTile, DUCK_SPEECH_DURATION,
} from './duck.js'
import { createLoop } from './loop.js'
import { MAP, TILE } from './map.js'
import { PALETTE as P } from './palette.js'
import {
  buildSolidGrid, moveAndSlide, findDoorNear, findPath, feetOfTile, tileOfFeet, doorApproach,
} from './physics.js'
import {
  makeBuildingSprite, makeTreeSprite, makeLampSprite, makeSignSprite, makeMailboxSprite,
  makePlayerSheet, drawPlayer, createSmoke, drawLampGlow, TREE, LAMP, SIGN, MAILBOX, WALK_FRAME_T,
} from './sprites.js'
import { surfaceUnder } from './surface.js'
import { prerenderGround, drawWaterShimmer, drawDuck, duckPosition } from './tiles.js'
import { makeCanvas, hash } from './util.js'

const VIEW = { w: 320, h: 180 }
const MAP_PX = { w: MAP.w * TILE, h: MAP.h * TILE }
const WALK_SPEED = 70 // px/s at full stick deflection
const RUN_MULT = 1.6
const HINT_RANGE = 56 // px: how close to the start signpost the controls bubble appears

export function createWorld(canvas, input, { onEnter, onReady, onStep, onDuckTalk, onAchievement, onCollect } = {}) {
  let lastStride = -1 // which leg-swap the last footstep sound belonged to (-1 = standing)
  let lastStepAt = -1
  const ctx = canvas.getContext('2d')
  const back = makeCanvas(VIEW.w, VIEW.h)
  const g = back.ctx
  let scale = 1
  let offX = 0
  let offY = 0
  let paused = false
  let destroyed = false
  let t = 0

  // ---- static content, pre-rendered once -------------------------------------------------
  const groundImg = prerenderGround(MAP)
  const grid = buildSolidGrid(MAP)
  const sheet = makePlayerSheet()
  const treeImgs = [makeTreeSprite(0), makeTreeSprite(1), makeTreeSprite(2)]
  const lampImg = makeLampSprite()
  const signBig = makeSignSprite(true)
  const signSmall = makeSignSprite(false)
  const mailboxImg = makeMailboxSprite()

  const props = [] // { img, x, y, sortY }
  const lamps = []
  let startSign = null
  let chimney = null

  for (const b of MAP.buildings) {
    const s = makeBuildingSprite(b)
    props.push({ img: s.canvas, x: s.x, y: s.y, sortY: (b.y + b.h) * TILE })
    if (s.smoke) chimney = s.smoke
    if (b.mailbox) {
      props.push({
        img: mailboxImg,
        x: b.mailbox.x * TILE + 1,
        y: b.mailbox.y * TILE + 14 - MAILBOX.baseY,
        sortY: b.mailbox.y * TILE + 14,
      })
    }
  }
  for (let ty = 0; ty < MAP.h; ty++) {
    for (let tx = 0; tx < MAP.w; tx++) {
      const c = MAP.ground[ty][tx]
      const baseY = ty * TILE + 14
      if (c === 'T') {
        const v = [0, 0, 1, 2][hash(tx, ty, 3) % 4]
        props.push({ img: treeImgs[v], x: tx * TILE - 8, y: baseY - TREE.baseY, sortY: baseY })
      } else if (c === 'L') {
        const y = baseY - LAMP.baseY
        props.push({ img: lampImg, x: tx * TILE, y, sortY: baseY })
        lamps.push({ x: tx * TILE + LAMP.lanternX, y: y + LAMP.lanternY, seed: hash(tx, ty, 9) % 10 })
      } else if (c === 'S' || c === 's') {
        const y = baseY - SIGN.baseY
        props.push({ img: c === 'S' ? signBig : signSmall, x: tx * TILE - 2, y, sortY: baseY })
        if (c === 'S') startSign = { x: tx * TILE + 8, y: y + 2 }
      }
    }
  }
  props.sort((a, b) => a.sortY - b.sortY)

  // ---- state -----------------------------------------------------------------------------
  const spawn = feetOfTile(MAP.spawn.x, MAP.spawn.y)
  const player = { x: spawn.x, y: spawn.y, facing: 'down', moving: false, animT: 0 }
  const cam = { x: 0, y: 0 }
  const smoke = createSmoke()
  const duckTalk = createDuckDialogue()
  const collectibles = createCollectibles()
  let night = false
  let greetingUntil = 4.5
  let duckSpeech = null // { lines: [{ text }], until }
  let nav = null // { pts: [{x,y}], i, enter: sectionId | null, talkDuck?: boolean }
  let door = findDoorNear(player, player.facing, MAP.buildings)
  let nearPond = isNearPond(player, MAP)
  const camTarget = () => ({ x: player.x, y: player.y - 8 })
  snapCamera(cam, camTarget(), VIEW, MAP_PX)

  function fireEnter(section) {
    greetingUntil = 0
    try { onEnter?.(section) } catch (err) { console.error(err) }
  }

  function talkToDuck() {
    greetingUntil = 0
    const res = duckTalk.next()
    duckSpeech = {
      lines: wrapText(res.text, 175).map((text) => ({ text })),
      until: t + DUCK_SPEECH_DURATION,
    }
    try { onDuckTalk?.(res) } catch (err) { console.error(err) }
    if (res.achievement) {
      try { onAchievement?.(res.achievement) } catch (err) { console.error(err) }
    }
  }

  // ---- simulation ------------------------------------------------------------------------
  function update(dt) {
    t += dt
    const m = input.getMove()
    const mag = Math.hypot(m.x, m.y)
    const speed = WALK_SPEED * (input.isHeld('run') ? RUN_MULT : 1)
    let dx = 0
    let dy = 0
    let arrived = false

    if (mag > 0.01) {
      nav = null
      dx = m.x * speed * dt
      dy = m.y * speed * dt
      player.facing = Math.abs(m.x) > Math.abs(m.y) ? (m.x < 0 ? 'left' : 'right') : (m.y < 0 ? 'up' : 'down')
    } else if (nav) {
      const p = nav.pts[nav.i]
      const vx = p.x - player.x
      const vy = p.y - player.y
      const dist = Math.hypot(vx, vy)
      const stepLen = speed * dt
      if (dist <= stepLen) {
        dx = vx
        dy = vy
        arrived = true
      } else {
        dx = (vx / dist) * stepLen
        dy = (vy / dist) * stepLen
      }
      if (dist > 0.01) player.facing = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down')
    }

    const wantsMove = dx !== 0 || dy !== 0
    if (wantsMove) {
      const r = moveAndSlide(grid, player, dx, dy)
      const moved = Math.hypot(r.x - player.x, r.y - player.y)
      player.x = r.x
      player.y = r.y
      // pace: 1 = walking, 1.6 = running, < 1 for a half-tilted stick. The legs swing faster when
      // running (pace^0.6 so a sprint doesn't turn into a drum roll); each leg swap is one footstep.
      const pace = dt > 0 ? moved / dt / WALK_SPEED : 0
      player.animT += dt * Math.max(0.5, Math.pow(Math.min(pace, RUN_MULT), 0.6))
      const stride = Math.floor(player.animT / WALK_FRAME_T)
      if (moved > 0.05 && stride !== lastStride && t - lastStepAt > 0.12) {
        lastStride = stride
        lastStepAt = t
        try { onStep?.({ surface: surfaceUnder(MAP, player.x, player.y), pace }) } catch (err) { console.error(err) }
      }
      // A walk-to target stops on collision (no auto-detour around obstacles).
      if (nav && (r.hitX || r.hitY) && moved < Math.hypot(dx, dy) * 0.5) {
        nav = null
        arrived = false
      }
    }
    player.moving = wantsMove
    if (!wantsMove) { player.animT = 0; lastStride = -1 }

    if (nav && arrived) {
      nav.i++
      if (nav.i >= nav.pts.length) {
        const enter = nav.enter
        const talkDuck = nav.talkDuck
        nav = null
        player.moving = false
        if (enter) {
          player.facing = 'up'
          fireEnter(enter)
        } else if (talkDuck) {
          talkToDuck()
        }
      }
    }

    door = findDoorNear(player, player.facing, MAP.buildings)
    nearPond = isNearPond(player, MAP)
    if (duckSpeech && (t >= duckSpeech.until || !isNearPond(player, MAP, 80))) duckSpeech = null
    if (greetingUntil > 0 && (t >= greetingUntil || Math.hypot(player.x - spawn.x, player.y - spawn.y) > 48)) {
      greetingUntil = 0
    }
    const picked = collectibles.check(player)
    if (picked) {
      try { onCollect?.(picked) } catch (err) { console.error(err) }
      if (picked.achievement) {
        try { onAchievement?.(picked.achievement) } catch (err) { console.error(err) }
      }
    }
    smoke.update(dt)
    updateCamera(cam, camTarget(), dt, VIEW, MAP_PX)
  }

  // ---- drawing ---------------------------------------------------------------------------
  function drawWorld() {
    const cx = Math.round(cam.x)
    const cy = Math.round(cam.y)
    g.fillStyle = P.black
    g.fillRect(0, 0, VIEW.w, VIEW.h)
    g.drawImage(groundImg, -cx, -cy)
    drawWaterShimmer(g, MAP, cx, cy, t, VIEW.w, VIEW.h)
    drawDuck(g, MAP.pond, cx, cy, t)

    for (let i = 0; i < collectibles.items.length; i++) {
      const c = collectibles.items[i]
      if (c.collected) continue
      const sx = c.x - cx
      const sy = c.y - cy
      if (sx < -12 || sx > VIEW.w + 12 || sy < -12 || sy > VIEW.h + 12) continue
      drawCoffeeCup(g, sx, sy, t, i * 1.3)
    }

    // props and the player, sorted by their base line
    let playerDrawn = false
    for (const p of props) {
      if (!playerDrawn && player.y < p.sortY) {
        drawPlayer(g, sheet, player, cx, cy, t)
        playerDrawn = true
      }
      const sx = p.x - cx
      const sy = p.y - cy
      if (sx > VIEW.w || sy > VIEW.h || sx + p.img.width < 0 || sy + p.img.height < 0) continue
      g.drawImage(p.img, sx, sy)
    }
    if (!playerDrawn) drawPlayer(g, sheet, player, cx, cy, t)
    if (chimney) smoke.draw(g, chimney.x - cx, chimney.y - cy)

    if (night) {
      g.globalAlpha = 0.4
      g.fillStyle = P.night
      g.fillRect(0, 0, VIEW.w, VIEW.h)
      g.globalAlpha = 1
      drawFireflies(g, MAP, cx, cy, t, VIEW)
    }

    for (const l of lamps) {
      const sx = l.x - cx
      const sy = l.y - cy
      if (sx < -30 || sx > VIEW.w + 30 || sy < -30 || sy > VIEW.h + 30) continue
      drawLampGlow(g, sx, sy, t, l.seed, night)
    }

    const dev = input.activeDevice
    if (door) {
      const bx = door.door.x * TILE + TILE / 2 - cx
      const by = door.door.y * TILE - 2 - cy
      drawBubble(g, bx, by, [{ key: glyph('confirm', dev), text: `Enter ${door.label}` }], t, VIEW)
    } else if (duckSpeech && t < duckSpeech.until) {
      const dp = duckPosition(MAP.pond, t)
      drawBubble(g, dp.x - cx, dp.y - 6 - cy, duckSpeech.lines, t, VIEW)
    } else if (nearPond) {
      const dp = duckPosition(MAP.pond, t)
      drawBubble(g, dp.x - cx, dp.y - 6 - cy, [{ key: glyph('confirm', dev), text: 'Talk to duck' }], t, VIEW)
    } else if (greetingUntil > t) {
      drawBubble(g, player.x - cx, player.y - 22 - cy, [
        { text: "Hey, I'm Youssef!" },
        { text: 'Walk into a building or press M.' },
      ], t, VIEW)
    } else if (startSign && Math.hypot(player.x - startSign.x, player.y - startSign.y) < HINT_RANGE) {
      drawBubble(g, startSign.x - cx, startSign.y - cy, [
        { key: glyph('move', dev), text: 'Move' },
        { key: glyph('run', dev), text: 'Run' },
        { key: glyph('confirm', dev), text: 'Open doors' },
      ], t, VIEW)
    }
  }

  function present() {
    ctx.imageSmoothingEnabled = false // resizing a canvas resets this
    ctx.fillStyle = P.black
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(back.canvas, 0, 0, VIEW.w, VIEW.h, offX, offY, VIEW.w * scale, VIEW.h * scale)
  }

  function render() {
    drawWorld()
    present()
  }

  // ---- canvas sizing ---------------------------------------------------------------------
  const parent = canvas.parentElement
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  canvas.style.imageRendering = 'pixelated'

  function layout() {
    const rect = canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const cssW = rect.width || parent?.clientWidth || window.innerWidth
    const cssH = rect.height || parent?.clientHeight || window.innerHeight
    const cw = Math.max(1, Math.round(cssW * dpr))
    const ch = Math.max(1, Math.round(cssH * dpr))
    if (canvas.width !== cw) canvas.width = cw
    if (canvas.height !== ch) canvas.height = ch
    scale = Math.max(1, Math.floor(Math.min(cw / VIEW.w, ch / VIEW.h)))
    offX = Math.floor((cw - VIEW.w * scale) / 2)
    offY = Math.floor((ch - VIEW.h * scale) / 2)
  }

  function onResize() {
    if (destroyed) return
    layout()
    render() // redraw even while paused so the frame survives a resize
  }

  let observer = null
  if (typeof ResizeObserver !== 'undefined' && parent) {
    observer = new ResizeObserver(onResize)
    observer.observe(parent)
  } else {
    window.addEventListener('resize', onResize)
  }

  // ---- pointer ---------------------------------------------------------------------------
  const camX = () => Math.round(cam.x)
  const camY = () => Math.round(cam.y)

  /** Client coords -> world px, or null when the point is in the letterbox bars. */
  function toWorld(ev) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const px = (ev.x - rect.left) * (canvas.width / rect.width)
    const py = (ev.y - rect.top) * (canvas.height / rect.height)
    const vx = Math.floor((px - offX) / scale)
    const vy = Math.floor((py - offY) / scale)
    if (vx < 0 || vy < 0 || vx >= VIEW.w || vy >= VIEW.h) return null
    return { x: vx + camX(), y: vy + camY() }
  }

  function buildingAt(wx, wy) {
    for (const b of MAP.buildings) {
      if (wx >= b.x * TILE - 4 && wx < (b.x + b.w) * TILE + 4 && wy >= b.y * TILE - 14 && wy < (b.y + b.h) * TILE) return b
    }
    return null
  }

  const offPointer = input.onPointer((ev) => {
    // Pointer events come from window: ignore anything not aimed at our canvas (UI overlays).
    if (destroyed || paused || ev.target !== canvas) return
    const w = toWorld(ev)
    if (ev.type === 'move') {
      const over = w && (buildingAt(w.x, w.y) || isDuckHit(w.x, w.y, duckPosition(MAP.pond, t), MAP))
      canvas.style.cursor = over ? 'pointer' : ''
      return
    }
    if (ev.type !== 'click' || ev.button !== 0 || !w) return
    const b = buildingAt(w.x, w.y)
    if (!b) {
      if (isDuckHit(w.x, w.y, duckPosition(MAP.pond, t), MAP)) {
        if (nearPond) {
          nav = null
          talkToDuck()
          return
        }
        const shore = pondShoreTile(grid, MAP, tileOfFeet(player.x, player.y))
        if (shore) {
          const path = findPath(grid, tileOfFeet(player.x, player.y), shore)
          if (path && path.length === 0) {
            nav = null
            talkToDuck()
            return
          }
          if (path) {
            nav = { pts: path.map((p) => feetOfTile(p.x, p.y)), i: 0, enter: null, talkDuck: true }
            return
          }
        }
      }
      nav = { pts: [{ x: w.x, y: w.y }], i: 0, enter: null }
      return
    }
    const path = findPath(grid, tileOfFeet(player.x, player.y), b.door)
    if (path && path.length === 0) {
      nav = null
      player.facing = 'up'
      fireEnter(b.section)
    } else if (path) {
      nav = { pts: path.map((p) => feetOfTile(p.x, p.y)), i: 0, enter: b.section }
    } else {
      const a = doorApproach(b)
      nav = { pts: [feetOfTile(a.x, a.y)], i: 0, enter: null }
    }
  })

  const offConfirm = input.on('confirm', () => {
    if (destroyed || paused) return
    if (door) {
      nav = null
      fireEnter(door.section)
    } else if (nearPond) {
      nav = null
      talkToDuck()
    }
  })

  // ---- go --------------------------------------------------------------------------------
  const loop = createLoop({ update, render })
  layout()
  render()
  loop.start()
  onReady?.()

  return {
    pause() {
      if (paused || destroyed) return
      paused = true
      loop.pause() // no more updates; the last frame stays on the canvas
    },
    resume() {
      if (!paused || destroyed) return
      paused = false
      nav = null
      player.moving = false
      loop.resume()
    },
    teleportTo(sectionId) {
      const b = MAP.buildings.find((x) => x.section === sectionId)
      if (!b) throw new Error(`teleportTo: unknown section "${sectionId}"`)
      const a = doorApproach(b)
      const f = feetOfTile(a.x, a.y)
      player.x = f.x
      player.y = f.y
      player.facing = 'up' // so the "Enter" prompt shows straight away
      player.moving = false
      player.animT = 0
      nav = null
      door = findDoorNear(player, player.facing, MAP.buildings)
      snapCamera(cam, camTarget(), VIEW, MAP_PX)
      if (!destroyed) render()
    },
    setNight(v) {
      night = !!v
      if (!destroyed) render()
    },
    isNight() {
      return night
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      loop.stop()
      offPointer()
      offConfirm()
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
      canvas.style.cursor = ''
    },
  }
}
