const test = require("node:test")
const assert = require("node:assert")
const R = require("../canyouplayit/rules.js")

let chord = 0
/** Notes that begin at a beat (one second each) */
function at(beat, pitches, more = {}) {
  chord++
  const long = more.long || 1
  return pitches.map(pitch => ({ tick: beat * 480, end: (beat + long) * 480, from: beat, to: beat + long, pitch, staff: 0, voice: 0, chord, measure: Math.floor(beat / 4) + 1, ...more }))
}
const part = (id, notes, more) => ({ name: "X", id, notes: notes.flat(), ...more })
const says = (p, options) => R.check(p, options).map(f => f.text)

const PIANO = "keyboard.piano"
const GUITAR = [40, 45, 50, 55, 59, 64]

test("piano", () => {
  assert.deepEqual(says(part(PIANO, [at(0, [48, 52, 55, 60]), at(0, [64, 67, 72], { staff: 1 })])), [])
  // The right hand takes the top note of a wide chord in the left staff
  assert.deepEqual(says(part(PIANO, [at(0, [36, 43, 64])])), [])
  assert.deepEqual(says(part(PIANO, [at(0, [36, 60, 84])])), ["C2 C4 C6 is too wide for two hands"])
  assert.deepEqual(says(part(PIANO, [at(0, [36, 60, 84], { rolled: true })])), [])
  assert.equal(says(part(PIANO, [at(0, [36, 37, 38, 39, 40, 41, 60, 61, 62, 63, 64])])).join(), "11 notes at once, but there are 10 fingers")
})

test("a held note still needs a finger", () => {
  assert.deepEqual(says(part(PIANO, [at(0, [36], { long: 4 }), at(1, [60]), at(2, [84])])), [])
  assert.equal(says(part(PIANO, [at(0, [36], { long: 4 }), at(1, [60], { long: 2 }), at(2, [84])])).length, 1)
})

test("hands of different sizes", () => {
  const tenths = part(PIANO, [at(0, [36, 52, 72, 88])])
  assert.equal(says(tenths, { reach: 14 }).length, 1)
  assert.equal(says(tenths, { reach: 16 }).length, 0)
})

test("the feet of an organist", () => {
  assert.deepEqual(says(part("keyboard.organ", [at(0, [48, 60]), at(0, [84], { staff: 1 }), at(0, [24], { staff: 2 })])), [])
})

test("violin", () => {
  const ok = [[55, 62], [55, 62, 69, 76], [57, 65], [60, 67], [55, 62, 71, 79], [76, 88], [69, 81]]
  for (const p of ok) assert.deepEqual(says(part("strings.violin", [at(0, p)])), [], p.join())
  assert.deepEqual(says(part("strings.violin", [at(0, [55, 59])])), ["G3 B3 are all on the lowest string"])
  assert.deepEqual(says(part("strings.violin", [at(0, [56, 76])])), ["A\u266d3 E5 does not fit the left hand"])
  assert.equal(says(part("strings.violin", [at(0, [55, 62, 69, 76, 81])])).join(), "5 notes, but there are 4 strings")
  assert.deepEqual(says(part("strings.violin", [at(0, [55, 59], { div: true })])), [])
  assert.deepEqual(says(part("strings.violin", [at(0, [55]), at(0, [59], { voice: 1 })])), [], "two voices are two players")
  assert.deepEqual(says(part("strings.violin", [at(0, [57, 62], { harmonic: true })])), [])
})

test("cello and viola", () => {
  assert.deepEqual(says(part("strings.cello", [at(0, [36, 43, 52, 60])])), [])
  assert.equal(says(part("strings.cello", [at(0, [36, 40])])).length, 1)
  assert.equal(says(part("strings.viola", [at(0, [48, 52])])).length, 1)
  assert.equal(R.kindOf({ id: "strings.violoncello" }), "cello")
  assert.equal(R.kindOf({ id: "strings.contrabass" }), "contrabass")
})

test("guitar", () => {
  const g = p => says(part("pluck.guitar", [at(0, p)], { strings: GUITAR }))
  // E, G, C, F with a barre, A minor, a high shape
  for (const p of [[40, 47, 52, 56, 59, 64], [43, 47, 50, 55, 59, 67], [48, 52, 55, 60, 64], [41, 48, 53, 57, 60, 65], [45, 52, 57, 60, 64], [64, 69, 73, 76]]) {
    assert.deepEqual(g(p), [], p.join())
  }
  assert.deepEqual(g([40, 41]), ["E2 F2 cannot be held with four fingers"])
  assert.equal(g([40, 45, 50, 55, 59, 64, 69]).join(), "7 notes, but there are 6 strings")
  // Without strings it is not known what fits
  assert.deepEqual(says(part("pluck.guitar", [at(0, [40, 41])])), [])
})

test("drums", () => {
  const d = p => says(part("drumset", [at(0, p)], { drums: true }))
  assert.deepEqual(d([36, 38, 42]), [])
  assert.deepEqual(d([36, 44, 49, 38]), [])
  assert.deepEqual(d([36, 38, 42, 49]), ["Needs 3 sticks at once"])
})

test("breath", () => {
  const line = (n, gap) => Array.from({ length: n }, (_, i) => at(i + (gap && i >= n / 2 ? 1 : 0), [70 + (i % 3)]))
  assert.deepEqual(says(part("wind.reed.oboe", line(50))), ["50 seconds without a rest to breathe"])
  assert.deepEqual(says(part("wind.reed.oboe", line(50, true))), [])
  assert.deepEqual(says(part("wind.reed.oboe", line(50), { breaths: [25] })), [])
  assert.deepEqual(says(part("wind.reed.oboe", [at(0, [70], { long: 20 })])), ["B\u266d4 is held for 20 seconds"])
  assert.equal(says(part("brass.tuba", [at(0, [40], { long: 12 })])).length, 1)
  assert.equal(says(part("brass.trumpet", [at(0, [60], { long: 12 })])).length, 0)
  assert.equal(says(part("voice.soprano", [at(0, [70], { long: 15 })])).length, 1)
})

test("the same chord is told once", () => {
  const f = R.check(part(PIANO, [at(0, [36, 60, 84]), at(4, [36, 60, 84]), at(8, [36, 60, 84])]))
  assert.equal(f.length, 1)
  assert.equal(R.again(f[0]), "2 more times, next in measure 2")
  assert.equal(f[0].notes.length, 9)
})

test("other instruments are left alone", () => {
  assert.deepEqual(says(part("pitched-percussion.marimba", [at(0, [40, 60, 80, 90, 95])])), [])
})

test("in the order of the score", () => {
  const a = part(PIANO, [at(4, [36, 60, 84])])
  const b = part("strings.violin", [at(0, [55, 59])])
  assert.deepEqual(R.checkAll([a, b]).map(f => f.measure), [1, 2])
})

test("a long score", () => {
  const notes = Array.from({ length: 20000 }, (_, i) => at(i, [40 + (i % 12), 47, 52, 56, 59, 64]))
  const t = Date.now()
  R.check(part("pluck.guitar", notes, { strings: GUITAR }))
  assert.ok(Date.now() - t < 3000)
})
