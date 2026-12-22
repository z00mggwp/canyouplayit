import QtQuick 2.9
import QtQuick.Controls 2.2

Button {
    id: button
    property bool strong: false
    readonly property color ink: "#1f2530"

    leftPadding: 11
    rightPadding: 11
    height: 34
    implicitHeight: 34
    hoverEnabled: true

    contentItem: Text {
        text: button.text
        color: button.strong ? "#fbf8f1" : button.enabled ? button.ink : "#857f72"
        font.pixelSize: 13
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
    }
    background: Rectangle {
        color: button.strong ? button.ink : button.down ? "#e9dcc6" : button.hovered && button.enabled ? "#f3ebdb" : "#fbf8f1"
        border.color: button.visualFocus ? "#c02a1b" : button.enabled ? button.ink : "#d9d2c3"
        border.width: button.visualFocus ? 2 : 1
    }
}
