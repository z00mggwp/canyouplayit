// Takes the notes out of an open score, in the form that rules.js wants.
// api has the names that only a plugin knows: Element, Segment, NoteHeadGroup, division.

function read(score, api) {
    var tempo = [{ tick: 0, at: 0, speed: 2 }] // quarter notes in a second

    function time(tick) {
        var i = tempo.length - 1
        while (i > 0 && tempo[i].tick > tick) i--
        return tempo[i].at + (tick - tempo[i].tick) / api.division / tempo[i].speed
    }

    var measures = []
    var number = 0
    for (var m = score.firstMeasure; m; m = m.nextMeasure) {
        // A pickup is not counted
        if (!m.irregular) number++
        if (m.firstSegment) measures.push({ tick: m.firstSegment.tick, number: Math.max(number, 1) })
    }

    var parts = []
    var ofTrack = []
    for (var i = 0; i < score.parts.length; i++) {
        var p = score.parts[i]
        var instrument = p.instruments && p.instruments.length ? p.instruments[0] : null
        var strings = null
        if (instrument && instrument.stringData && instrument.stringData.strings) {
            strings = []
            for (var s = 0; s < instrument.stringData.strings.length; s++) strings.push(instrument.stringData.strings[s].pitch)
        }
        var part = {
            name: p.longName || p.partName || "Part " + (i + 1),
            id: p.instrumentId || (instrument && instrument.instrumentId) || p.musicXmlId || "",
            strings: strings, drums: !!p.hasDrumStaff, first: p.startTrack, breaths: [], notes: [], div: {}
        }
        parts.push(part)
        for (var t = p.startTrack; t < p.endTrack; t++) ofTrack[t] = part
    }

    var last = {} // the last note of each staff and pitch, for ties
    var chords = 0
    var at = 0

    for (var seg = score.firstSegment(); seg; seg = seg.next) {
        var tick = seg.tick
        while (at + 1 < measures.length && measures[at + 1].tick <= tick) at++

        for (var a = 0; a < seg.annotations.length; a++) {
            var note = seg.annotations[a]
            if (note.type === api.Element.TEMPO_TEXT && note.tempo > 0) {
                var now = time(tick)
                if (tempo[tempo.length - 1].tick === tick) tempo.pop()
                tempo.push({ tick: tick, at: now, speed: note.tempo })
            } else if (note.type === api.Element.STAFF_TEXT && ofTrack[note.track]) {
                var words = String(note.text).replace(/<[^>]*>/g, "").toLowerCase()
                var staff = Math.floor(note.track / 4)
                if (/unis|non div|tutti/.test(words)) ofTrack[note.track].div[staff] = false
                else if (/\bdiv/.test(words)) ofTrack[note.track].div[staff] = true
            }
        }

        for (var track = 0; track < ofTrack.length; track++) {
            var el = seg.elementAt(track)
            if (!el) continue
            var owner = ofTrack[track]
            if (el.type === api.Element.BREATH) owner.breaths.push(tick)
            if (el.type !== api.Element.CHORD) continue
            chords++
            var end = tick + (el.actualDuration || el.duration).ticks
            var absolute = Math.floor(track / 4)
            for (var k = 0; k < el.notes.length; k++) {
                var n = el.notes[k]
                if (n.play === false) continue
                var key = absolute + ":" + n.pitch
                if (n.tieBack && last[key] && last[key].end === tick) {
                    last[key].end = end
                    continue
                }
                last[key] = {
                    tick: tick, end: end, pitch: n.pitch, staff: absolute - Math.floor(owner.first / 4), voice: track % 4, chord: chords,
                    rolled: !!el.arpeggio, div: !!owner.div[absolute], harmonic: n.headGroup === api.NoteHeadGroup.HEAD_DIAMOND,
                    measure: measures.length ? measures[at].number : 1, ref: n
                }
                owner.notes.push(last[key])
            }
        }
    }

    // Only now all tempos are known
    parts.forEach(function (part) {
        part.breaths = part.breaths.map(time)
        part.notes.forEach(function (n) {
            n.from = time(n.tick)
            n.to = time(n.end)
        })
    })
    return parts
}
