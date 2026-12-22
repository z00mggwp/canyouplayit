"""Writes tests/example.musicxml: a small score with things that nobody can play."""
import pathlib

STEPS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def note(pitch, length, chord=False, tie="", staff=0, unpitched=None):
    kind = {1: "quarter", 2: "half", 4: "whole"}[length]
    where = f"<unpitched><display-step>{pitch[0]}</display-step><display-octave>{pitch[1]}</display-octave></unpitched>" if unpitched else \
        "<rest/>" if pitch is None else f"<pitch><step>{pitch[0]}</step><octave>{pitch[1]}</octave></pitch>"
    ties = "".join(f'<tie type="{t}"/>' for t in tie.split())
    tied = "".join(f'<tied type="{t}"/>' for t in tie.split())
    return (f"<note>{'<chord/>' if chord else ''}{where}<duration>{length}</duration>{ties}"
            + (f'<instrument id="{unpitched}"/>' if unpitched else "") + f"<voice>{1 + 4 * max(staff - 1, 0)}</voice><type>{kind}</type>"
            + (f"<staff>{staff}</staff>" if staff else "") + (f"<notations>{tied}</notations>" if tied else "") + "</note>")


def chord(pitches, length, **more):
    return "".join(note(p, length, i > 0, **more) for i, p in enumerate(pitches.split()))


OBOE = [note("B4", 4, tie=("" if i == 0 else "stop ") + ("start" if i < 11 else "")) for i in range(12)]
VIOLIN = [chord("G3 D4", 2) + chord("G3 B3", 2), chord("G3 D4 B4 G5", 4), chord("G3 E5", 4)] + [note("D5", 4)] * 9
PIANO = [chord("C3 E3 G3", 4, staff=2) + "<backup><duration>4</duration></backup>" + chord("C5 E5 G5", 4, staff=1),
         chord("C2 C4", 4, staff=2) + "<backup><duration>4</duration></backup>" + chord("C6", 4, staff=1),
         chord("C2 G4", 4, staff=2) + "<backup><duration>4</duration></backup>" + chord("C5", 4, staff=1)]
PIANO += [PIANO[0]] * 5 + [PIANO[1]] + [PIANO[0]] * 3
PARTS = [("P1", "Oboe", "wind.reed.oboe", 0, OBOE), ("P2", "Violin", "strings.violin", 0, VIOLIN), ("P3", "Piano", "keyboard.piano", 2, PIANO)]


def main():
    out = '<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="3.1"><work><work-title>For Three Hands</work-title></work><part-list>'
    for id, name, sound, staves, measures in PARTS:
        out += (f'<score-part id="{id}"><part-name>{name}</part-name><score-instrument id="{id}-I1"><instrument-name>{name}</instrument-name>'
                f"<instrument-sound>{sound}</instrument-sound></score-instrument></score-part>")
    out += "</part-list>"
    for id, name, sound, staves, measures in PARTS:
        out += f'<part id="{id}">'
        for i, m in enumerate(measures):
            head = ""
            if i == 0:
                clefs = "<clef><sign>G</sign><line>2</line></clef>"
                if staves:
                    clefs = '<clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>'
                head = ("<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>"
                        + (f"<staves>{staves}</staves>" if staves else "") + clefs + "</attributes>")
                if id == "P1":
                    head += ('<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>90</per-minute></metronome>'
                             '</direction-type><sound tempo="90"/></direction>')
            out += f'<measure number="{i + 1}">{head}{m}</measure>'
        out += "</part>"
    pathlib.Path(__file__).with_name("example.musicxml").write_text(out + "</score-partwise>\n", encoding="utf-8")


main()
