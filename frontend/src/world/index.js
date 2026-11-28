// Contract: docs/contracts/world.md
// createWorld(canvas, input, { onEnter, onReady, onStep({ surface, pace }) }) -> { pause, resume, teleportTo, destroy }
import { glyph } from '../input/glyphs.js'
import { drawBubble } from './bubble.js'
import { updateCamera, snapCamera } from './camera.js'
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
import { prerenderGround, drawWaterShimmer, drawDuck } from './tiles.js'
import { makeCanvas, hash } from './util.js'

const VIEW = { w: 320, h: 180 }
const MAP_PX = { w: MAP.w * TILE, h: MAP.h * TILE }
const WALK_SPEED = 70 // px/s at full stick deflection
const RUN_MULT = 1.6
const HINT_RANGE = 56 // px: how close to the start signpost the controls bubble appears

export function createWorld(canvas, input, { onEnter, onReady, onStep } = {}) {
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
  let nav = null // { pts: [{x,y}], i, enter: sectionId | null }
  let door = findDoorNear(player, player.facing, MAP.buildings)
  const camTarget = () => ({ x: player.x, y: player.y - 8 })
  snapCamera(cam, camTarget(), VIEW, MAP_PX)

  function fireEnter(section) {
    try { onEnter?.(section) } catch (err) { console.error(err) }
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
        nav = null
        player.moving = false
        if (enter) {
          player.facing = 'up'
          fireEnter(enter)
        }
      }
    }

    door = findDoorNear(player, player.facing, MAP.buildings)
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

    for (const l of lamps) {
      const sx = l.x - cx
      const sy = l.y - cy
      if (sx < -20 || sx > VIEW.w + 20 || sy < -20 || sy > VIEW.h + 20) continue
      drawLampGlow(g, sx, sy, t, l.seed)
    }
    if (chimney) smoke.draw(g, chimney.x - cx, chimney.y - cy)

    const dev = input.activeDevice
    if (door) {
      const bx = door.door.x * TILE + TILE / 2 - cx
      const by = door.door.y * TILE - 2 - cy
      drawBubble(g, bx, by, [{ key: glyph('confirm', dev), text: `Enter ${door.label}` }], t, VIEW)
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
      canvas.style.cursor = w && buildingAt(w.x, w.y) ? 'pointer' : ''
      return
    }
    if (ev.type !== 'click' || ev.button !== 0 || !w) return
    const b = buildingAt(w.x, w.y)
    if (!b) {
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
    if (destroyed || paused || !door) return
    nav = null
    fireEnter(door.section)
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
