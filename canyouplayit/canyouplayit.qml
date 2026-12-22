import QtQuick 2.9
import QtQuick.Controls 2.2
import QtQuick.Layouts 1.3
import MuseScore 3.0
import "rules.js" as Rules
import "reader.js" as Reader

MuseScore {
    id: plugin
    menuPath: "Plugins.Can You Play It"
    description: "Finds what no human can play: chords for three hands, double stops on one string, notes without a breath."
    version: "0.1.0"
    pluginType: "dialog"
    requiresScore: true
    width: 560
    height: 520

    readonly property color paper: "#fbf8f1"
    readonly property color ink: "#1f2530"
    readonly property color quiet: "#625d52"
    readonly property color rule: "#d9d2c3"
    readonly property color mark: "#c02a1b"
    readonly property var reaches: [12, 14, 16]

    property var findings: []
    property int chosen: -1
    property int reach: 1
    property bool coloured: false

    Component.onCompleted: {
        if (mscoreMajorVersion >= 4) {
            plugin.title = "Can You Play It"
            plugin.categoryCode = "composing-arranging-tools"
        }
    }

    onRun: look()

    function look() {
        if (!curScore) return
        var parts = Reader.read(curScore, { Element: Element, Segment: Segment, NoteHeadGroup: NoteHeadGroup, division: division })
        chosen = -1
        findings = Rules.checkAll(parts, { reach: reaches[reach] })
    }

    function again() {
        if (coloured) paint(false)
        look()
    }

    function show(i) {
        chosen = i
        curScore.startCmd()
        curScore.selection.clear()
        findings[i].notes.forEach(function (n, k) { curScore.selection.select(n.ref, k > 0) })
        curScore.endCmd()
    }

    function paint(on) {
        curScore.startCmd()
        findings.forEach(function (f) { f.notes.forEach(function (n) { n.ref.color = on ? mark : "#000000" }) })
        curScore.endCmd()
        coloured = on
    }

    Rectangle {
        anchors.fill: parent
        color: plugin.paper

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 20
            spacing: 0

            Text {
                text: plugin.findings.length === 0 ? "A human can play this" : plugin.findings.length === 1 ? "1 thing that nobody can play" : plugin.findings.length + " things that nobody can play"
                color: plugin.ink
                font.pixelSize: 24
                font.bold: true
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
            }

            Text {
                text: plugin.findings.length === 0 ? "Nothing is too wide, too much at once or without a breath. Whether it is easy is another question." : "The number is the measure. Click a line to select its notes."
                color: plugin.quiet
                font.pixelSize: 14
                Layout.fillWidth: true
                Layout.topMargin: 4
                Layout.bottomMargin: 16
                wrapMode: Text.WordWrap
            }

            Rectangle { color: plugin.rule; height: 1; Layout.fillWidth: true }

            ListView {
                id: list
                Layout.fillWidth: true
                Layout.fillHeight: true
                clip: true
                model: plugin.findings
                boundsBehavior: Flickable.StopAtBounds
                activeFocusOnTab: true
                keyNavigationEnabled: true
                Keys.onReturnPressed: if (currentIndex >= 0) plugin.show(currentIndex)
                ScrollBar.vertical: ScrollBar { }

                delegate: Rectangle {
                    width: list.width
                    height: words.height + 24
                    color: plugin.chosen === index ? "#f0e4d2" : over.containsMouse || (list.activeFocus && list.currentIndex === index) ? "#f5efe2" : "transparent"

                    Text {
                        id: bar
                        x: 4
                        y: 10
                        width: 64
                        text: modelData.measure
                        color: plugin.mark
                        font.pixelSize: 24
                        font.bold: true
                    }
                    Column {
                        id: words
                        anchors.left: bar.right
                        anchors.right: parent.right
                        anchors.rightMargin: 16
                        y: 12
                        spacing: 3
                        Text { text: modelData.text; color: plugin.ink; font.pixelSize: 15; width: parent.width; wrapMode: Text.WordWrap }
                        Text {
                            text: modelData.part + (modelData.more.length ? ", " + Rules.again(modelData) : "")
                            color: plugin.quiet
                            font.pixelSize: 13
                            width: parent.width
                            wrapMode: Text.WordWrap
                        }
                    }
                    Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: plugin.rule }
                    MouseArea {
                        id: over
                        anchors.fill: parent
                        hoverEnabled: true
                        onClicked: { list.currentIndex = index; plugin.show(index) }
                    }
                }
            }

            RowLayout {
                Layout.fillWidth: true
                Layout.topMargin: 14
                spacing: 10

                Text { text: "Hands reach"; color: plugin.ink; font.pixelSize: 14 }
                Row {
                    spacing: -1
                    Repeater {
                        model: ["an octave", "a ninth", "a tenth"]
                        PlainButton {
                            text: modelData
                            strong: plugin.reach === index
                            onClicked: { plugin.reach = index; plugin.again() }
                        }
                    }
                }
                Item { Layout.fillWidth: true }
                PlainButton {
                    text: plugin.coloured ? "Take the red away" : "Mark in red"
                    enabled: plugin.findings.length > 0
                    onClicked: plugin.paint(!plugin.coloured)
                }
                PlainButton { text: "Check again"; onClicked: plugin.again() }
            }
        }
    }
}
