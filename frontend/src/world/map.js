// Contract: docs/contracts/world.md
// World map: DATA ONLY. Validated by physics.validateMap (see map.test.js).
// Legend:  .  grass     ,  grass + flower cluster   #  dirt path   ~  water
//          T  tree (solid trunk)   f  fence   L  lamp post   S  start signpost   s  signpost
import { SECTIONS } from '../sections.js'

export const TILE = 16
export const MAP_W = 40
export const MAP_H = 30

// 40 columns x 30 rows. Rows are written in 10-column chunks so they are easy to eyeball.
const ground = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT', //  0
  'TTT.TT.TTTT.TT.TTT.TTTT.TT.TTT.TTT.TT.TT', //  1
  'T......,.T' + '....T....,' + '..........' + '.........T', //  2
  'T..T......' + '.T........' + '..........' + ',..,.....T', //  3
  'T.........' + '..........' + '..........' + '.......T.T', //  4
  'T.,.......' + ',..T.,....' + '..........' + '.........T', //  5
  'T.........' + '..........' + '..........' + '.........T', //  6
  'T.....#...' + '..,......#' + '.......#..' + '.........T', //  7  doors: about (6,7), projects (19,7), experience (27,7)
  'T.T...#...' + '.,.......#' + '....,.,#..' + '...#..,.TT', //  8  door: skills (33,8)
  'T..,..#.L.' + ',..s.....#' + '.L....s#..' + '.L.#.....T', //  9
  'T..s.,####' + '##########' + '##########' + '####.....T', // 10  east-west road
  'T.........' + '....L#####' + '#####L....' + '.........T', // 11  plaza starts
  'T.,fffffff' + 'fff..#####' + 'S####.T..,' + '.........T', // 12
  'T.........' + '..,..#####' + '#####.....' + '.........T', // 13
  'T.........' + '.,..,#####' + '#####..fff' + 'ffffffff.T', // 14  spawn (19,14)
  'T..T......' + ',....#####' + '#####.....' + '.........T', // 15
  'T.........' + '..T.L#####' + '#####L....' + '....,.,..T', // 16  plaza ends
  'T.....#...' + '.........#' + '..........' + '.......T.T', // 17  door: github (6,17)
  'T.....#.L.' + '...,...,.#' + '..........' + '.........T', // 18
  'T..T..####' + '##########' + '..,.T..,..' + '.........T', // 19
  'T.........' + '...T..,.L#' + '...,......' + '.#....T..T', // 20  door: contact (31,20)
  'T.........' + '.....,...#' + '##########' + '##.......T', // 21
  'T.T...~~~~' + '....,.....' + '.....,..s.' + '.........T', // 22  pond
  'T....~~~~~' + '~.........' + '..........' + '.........T', // 23
  'T...~~~~~~' + '~~.T......' + '..T.......' + '....T....T', // 24
  'T..,~~~~~~' + '~~........' + ',......T..' + '..,......T', // 25
  'T.,..~~~~~' + '~......T..' + '....T.....' + '.........T', // 26
  'T.....~~~~' + '....T.....' + '.,......,.' + 'T....T...T', // 27
  'T..T....T.' + '..T....T..' + '...T....T.' + '..T....T.T', // 28
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT', // 29
]

// Footprints are in tiles. The door tile lies on the footprint's bottom row.
const buildings = [
  { section: SECTIONS.ABOUT, label: 'About', kind: 'house', roof: 'red',
    x: 4, y: 4, w: 5, h: 4, door: { x: 6, y: 7 } },
  { section: SECTIONS.PROJECTS, label: 'Projects', kind: 'hall', roof: 'blue',
    x: 16, y: 3, w: 7, h: 5, door: { x: 19, y: 7 } },
  { section: SECTIONS.SKILLS, label: 'Skills', kind: 'forge', roof: 'orange',
    x: 31, y: 5, w: 5, h: 4, door: { x: 33, y: 8 }, chimney: { dx: 3 } },
  { section: SECTIONS.GITHUB, label: 'GitHub', kind: 'library', roof: 'purple',
    x: 4, y: 13, w: 6, h: 5, door: { x: 6, y: 17 } },
  { section: SECTIONS.CONTACT, label: 'Contact', kind: 'post', roof: 'teal',
    x: 29, y: 17, w: 5, h: 4, door: { x: 31, y: 20 }, mailbox: { x: 34, y: 20 } },
  { section: SECTIONS.EXPERIENCE, label: 'Experience', kind: 'office', roof: 'gold',
    x: 24, y: 3, w: 6, h: 5, door: { x: 27, y: 7 } },
]

export const MAP = {
  tile: TILE,
  w: MAP_W,
  h: MAP_H,
  ground,
  buildings,
  spawn: { x: 19, y: 14 },
  // Pond bounding box in tiles (the duck paddles inside it).
  pond: { x0: 4, y0: 22, x1: 11, y1: 27 },
}

export const SOLID_CHARS = 'Tf~LSs'
export const LEGAL_CHARS = '.,#~TfLSs'
