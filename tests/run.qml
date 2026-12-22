import QtQuick 2.9
import MuseScore 3.0
import "../canyouplayit/rules.js" as Rules
import "../canyouplayit/reader.js" as Reader

// Says in the terminal what the plugin finds in the open score
MuseScore {
    menuPath: "Plugins.Can You Play It test"
    onRun: {
        var parts = Reader.read(curScore, { Element: Element, Segment: Segment, NoteHeadGroup: NoteHeadGroup, division: division })
        parts.forEach(function (p) { console.log("PART " + p.name + " | " + p.id + " | " + Rules.kindOf(p) + " | " + p.notes.length) })
        Rules.checkAll(parts, { reach: 14 }).forEach(function (f) { console.log("FOUND " + f.measure + " | " + f.part + " | " + f.text + " | " + Rules.again(f)) })
        Qt.quit()
    }
}
