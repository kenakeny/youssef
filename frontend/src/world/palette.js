// Contract: docs/contracts/world.md
// The one and only place colours live. Everything in world/ draws from this table.
export const PALETTE = Object.freeze({
  // ink / shadow (plum instead of pure black; shadows are `outline` at ~0.3 alpha)
  outline: '#2b1d2e',
  black: '#000000',

  // grass
  grass1: '#3f7a3a',
  grass2: '#5a9a3f',
  grass3: '#78b84a',
  grass4: '#a6d65a',

  // dirt
  dirt1: '#8a5a3b',
  dirt2: '#b07c4f',
  dirt3: '#cfa26b',

  // water
  water1: '#2f5d8a',
  water2: '#3f86b8',
  water3: '#7cc3e0',
  foam: '#d8f1f5',

  // wood
  wood1: '#5a3826',
  wood2: '#7d5034',
  wood3: '#a8703f',

  // stone
  stone1: '#5e5a6b',
  stone2: '#8a8698',
  stone3: '#c2bfcc',

  // plaster walls
  plaster1: '#efe0b9',
  plaster2: '#d4bf8f',

  // roofs: [light, dark]
  roofRedL: '#c4473a',
  roofRedD: '#8f2f2a',
  roofBlueL: '#3f6fb0',
  roofBlueD: '#2b4a7d',
  roofOrangeL: '#d98236',
  roofOrangeD: '#a65a22',
  roofPurpleL: '#7d4f9e',
  roofPurpleD: '#55336f',
  roofTealL: '#3c9a8a',
  roofTealD: '#276b60',
  roofGoldL: '#d9b83a',
  roofGoldD: '#9c7d1e',

  // flowers
  flowerPink: '#f28bb0',
  flowerYellow: '#f6d55c',
  flowerWhite: '#f4f1e8',

  // misc
  glass: '#4a6b8a',
  glow: '#ffd87a',
  skin: '#f2c29b',
  hair: '#6b3f26',
  shirt: '#d9534f',
  trousers: '#3f4a7d',
  bubble: '#fdf6e3',
  ember: '#f2a03c',
  night: '#141936',
})

/** Roof colour pair by name used in map.js. */
export const ROOFS = Object.freeze({
  red: [PALETTE.roofRedL, PALETTE.roofRedD],
  blue: [PALETTE.roofBlueL, PALETTE.roofBlueD],
  orange: [PALETTE.roofOrangeL, PALETTE.roofOrangeD],
  purple: [PALETTE.roofPurpleL, PALETTE.roofPurpleD],
  teal: [PALETTE.roofTealL, PALETTE.roofTealD],
  gold: [PALETTE.roofGoldL, PALETTE.roofGoldD],
})
