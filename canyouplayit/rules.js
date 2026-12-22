// What a human can play. Knows nothing about MuseScore, so it can be tested alone.
//
// A part is { name, id, strings, drums, staves, breaths: [seconds], notes }.
// A note is { tick, end, from, to, pitch, staff, voice, chord, rolled, div, harmonic, measure, ref },
// where from and to are seconds, and chord is a number that the notes of one chord share.

var NAMES = ["C", "C\u266f", "D", "E\u266d", "E", "F", "F\u266f", "G", "A\u266d", "A", "B\u266d", "B"]

// Open strings, and how many semitones the hand reaches on the neck: low down, and with the thumb on the strings
var BOWED = {
    violin: { strings: [55, 62, 69, 76], reach: 6, high: 6 },
    viola: { strings: [48, 55, 62, 69], reach: 6, high: 6 },
    cello: { strings: [36, 43, 50, 57], reach: 5, high: 8 },
    contrabass: { strings: [28, 33, 38, 43], reach: 3, high: 7 }
}
var FEET = [35, 36, 44]

function pitchName(p) {
    return NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1)
}

function names(pitches) {
    return pitches.map(pitchName).join(" ")
}

function up(a, b) {
    return a - b
}

function kindOf(part) {
    var id = (part.id || "").toLowerCase()
    var name = (part.name || "").toLowerCase()
    function has(words) {
        return words.some(function (w) { return id.indexOf(w) >= 0 })
    }
    if (part.drums) return "drums"
    if (has(["harp"]) && !has(["harpsichord"])) return "harp"
    if (has(["keyboard.piano", "keyboard.harpsichord", "keyboard.organ", "keyboard.celesta", "piano", "organ", "celesta", "harpsichord"])) return "keys"
    if (has(["violoncello", "cello"])) return "cello"
    if (has(["contrabass", "double-bass"]) && has(["strings"])) return "contrabass"
    if (has(["viola"]) && !has(["viola-da", "viola.da"])) return "viola"
    if (has(["violin"])) return "violin"
    if (has(["pluck.", "guitar"]) && part.strings && part.strings.length > 2) return "frets"
    if (id.indexOf("voice.") === 0 || has(["vocal"])) return "voice"
    if (id.indexOf("wind.") === 0 || id.indexOf("brass.") === 0) return /flute|tuba|piccolo/.test(id + name) ? "windy" : "wind"
    return "other"
}

/** Can two hands hold these keys? The lower ones go to the left, the others to the right. */
function twoHands(pitches, reach, fingers) {
    function hand(list) {
        return list.length === 0 || (list.length <= fingers && list[list.length - 1] - list[0] <= reach)
    }
    for (var k = 0; k <= pitches.length; k++) {
        if (hand(pitches.slice(0, k)) && hand(pitches.slice(k))) return true
    }
    return false
}

/** Gives each pitch a string of its own. fits(stops) says whether a hand can hold it: [[string, stop], ...] */
function onStrings(pitches, strings, most, fits) {
    function next(i, used) {
        if (i === pitches.length) return fits(used)
        for (var s = 0; s < strings.length; s++) {
            var stop = pitches[i] - strings[s]
            if (stop < 0 || stop > most || used.some(function (u) { return u[0] === s })) continue
            if (next(i + 1, used.concat([[s, stop]]))) return true
        }
        return false
    }
    return next(0, [])
}

function pressed(used) {
    return used.map(function (u) { return u[1] }).filter(function (s) { return s > 0 }).sort(up)
}

function bowed(pitches, instrument) {
    if (pitches.length > 4) return false
    return onStrings(pitches, instrument.strings, 36, function (used) {
        var s = used.map(function (u) { return u[0] }).sort(up)
        // The bow cannot jump over a string
        if (s[s.length - 1] - s[0] !== s.length - 1) return false
        var p = pressed(used)
        return p.length < 2 || p[p.length - 1] - p[0] <= (p[0] >= 7 ? instrument.high : instrument.reach)
    })
}

function fretted(pitches, strings) {
    return onStrings(pitches, strings, 24, function (used) {
        var p = pressed(used)
        if (p.length === 0) return true
        // One finger can lie across all strings at the lowest fret
        var barre = p.filter(function (f) { return f === p[0] }).length
        return p.length - barre + 1 <= 4 && p[p.length - 1] - p[0] <= (p[0] >= 7 ? 5 : 4)
    })
}

/** Calls each(notes that begin, notes that sound) for every moment at which something begins */
function moments(notes, each) {
    var sorted = notes.slice().sort(function (a, b) { return a.tick - b.tick || a.pitch - b.pitch })
    var on = []
    for (var i = 0; i < sorted.length;) {
        var tick = sorted[i].tick
        var begin = []
        while (i < sorted.length && sorted[i].tick === tick) begin.push(sorted[i++])
        on = on.filter(function (n) { return n.end > tick }).concat(begin)
        each(begin, on)
    }
}

/** Different pitches from low to high */
function pitchesOf(notes) {
    return notes.map(function (n) { return n.pitch }).sort(up).filter(function (p, i, all) { return i === 0 || p !== all[i - 1] })
}

function seconds(n) {
    return Math.round(n) + " seconds"
}

/** options.reach: how many semitones a hand reaches at the piano */
function check(part, options) {
    var reach = (options && options.reach) || 14
    var kind = kindOf(part)
    var found = []
    var seen = {}

    function add(type, notes, text) {
        var key = type + ":" + (type === "breath" ? notes[0].tick : pitchesOf(notes).join())
        if (seen[key]) {
            seen[key].more.push(notes[0].measure)
            seen[key].notes = seen[key].notes.concat(notes)
            return
        }
        seen[key] = { type: type, part: part.name, tick: notes[0].tick, measure: notes[0].measure, text: text, notes: notes.slice(), more: [] }
        found.push(seen[key])
    }

    if (kind === "keys" || kind === "harp") {
        var fingers = kind === "harp" ? 4 : 5
        var hand = kind === "harp" ? 16 : reach
        // The third staff of an organ is for the feet
        moments(part.notes.filter(function (n) { return n.staff < 2 }), function (begin, on) {
            if (on.some(function (n) { return n.rolled })) return
            var p = pitchesOf(on)
            if (twoHands(p, hand, fingers)) return
            add("hands", on, p.length > 2 * fingers ? p.length + " notes at once, but there are " + 2 * fingers + " fingers"
                : names(p) + " is too wide for two hands")
        })
    } else if (BOWED[kind]) {
        var instrument = BOWED[kind]
        var chords = {}
        part.notes.forEach(function (n) {
            if (!n.div && !n.harmonic) (chords[n.chord] = chords[n.chord] || []).push(n)
        })
        Object.keys(chords).forEach(function (c) {
            var p = pitchesOf(chords[c])
            if (p.length < 2 || p[0] < instrument.strings[0] || bowed(p, instrument)) return
            var second = instrument.strings[1]
            add("strings", chords[c], p.length > 4 ? p.length + " notes, but there are 4 strings"
                : p[1] < second ? names(p.filter(function (x) { return x < second })) + " are all on the lowest string"
                    : names(p) + " does not fit the left hand")
        })
    } else if (kind === "frets") {
        var strings = part.strings.slice().sort(up)
        moments(part.notes, function (begin, on) {
            var p = pitchesOf(on.filter(function (n) { return !n.harmonic }))
            if (p.length < 2 || p[0] < strings[0] || fretted(p, strings)) return
            add("frets", on, p.length > strings.length ? p.length + " notes, but there are " + strings.length + " strings"
                : names(p) + " cannot be held with four fingers")
        })
    } else if (kind === "drums") {
        moments(part.notes, function (begin) {
            var p = pitchesOf(begin.filter(function (n) { return FEET.indexOf(n.pitch) < 0 }))
            if (p.length > 2) add("drums", begin, "Needs " + p.length + " sticks at once")
        })
    } else if (kind === "voice" || kind === "wind" || kind === "windy") {
        var longest = { voice: 14, wind: 16, windy: 10 }[kind]
        var run = []
        var till = -1
        function breathe() {
            if (run.length > 1 && till - run[0].from > 40) add("breath", [run[0]], seconds(till - run[0].from) + " without a rest to breathe")
            run = []
        }
        moments(part.notes, function (begin) {
            var n = begin[0]
            var marked = (part.breaths || []).some(function (b) { return run.length && b > run[run.length - 1].from && b <= n.from + 0.001 })
            if (n.from - till > 0.15 || marked) breathe()
            run.push(n)
            begin.forEach(function (b) {
                till = Math.max(till, b.to)
                if (b.to - b.from > longest) add("long", [b], pitchName(b.pitch) + " is held for " + seconds(b.to - b.from))
            })
        })
        breathe()
    }
    return found
}

function checkAll(parts, options) {
    var all = []
    parts.forEach(function (p) { all = all.concat(check(p, options)) })
    return all.sort(function (a, b) { return a.tick - b.tick })
}

/** "and 3 more times, next in measure 12" */
function again(finding) {
    var n = finding.more.length
    return n === 0 ? "" : n === 1 ? "again in measure " + finding.more[0] : n + " more times, next in measure " + finding.more[0]
}

if (typeof module !== "undefined") module.exports = { check: check, checkAll: checkAll, kindOf: kindOf, twoHands: twoHands, bowed: bowed, fretted: fretted, again: again, BOWED: BOWED }
