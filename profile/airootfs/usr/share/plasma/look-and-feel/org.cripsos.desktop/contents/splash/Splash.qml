// CripsOS bejelentkezés utáni betöltőképernyő (KSplash)
import QtQuick

Rectangle {
    id: root
    color: "#0b0b0b"
    property int stage

    readonly property real u: Math.max(1, height / 1080)

    Column {
        anchors.centerIn: parent
        spacing: 26 * root.u

        Image {
            anchors.horizontalCenter: parent.horizontalCenter
            source: "images/logo.svg"
            sourceSize.width: 88 * root.u
            sourceSize.height: 88 * root.u
        }

        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            text: "CRIPSOS"
            color: "#f2f2f2"
            font.family: "Inter"
            font.weight: Font.ExtraBold
            font.pixelSize: 34 * root.u
            font.italic: true
            font.letterSpacing: 0.7 * root.u
        }

        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            width: 180 * root.u
            height: 4 * root.u
            radius: 0.8 * root.u
            color: "#1affffff"

            Rectangle {
                height: parent.height
                radius: parent.radius
                color: "#f2f2f2"
                width: parent.width * Math.min(1, root.stage / 6)
                Behavior on width { NumberAnimation { duration: 400; easing.type: Easing.OutCubic } }
            }
        }
    }

    Row {
        anchors { left: parent.left; bottom: parent.bottom; margins: 38 * root.u }
        spacing: 9 * root.u
        Rectangle {
            width: 8 * root.u; height: 8 * root.u; radius: 1.6 * root.u
            color: "#16fdad"
            anchors.verticalCenter: parent.verticalCenter
            SequentialAnimation on opacity {
                loops: Animation.Infinite
                NumberAnimation { from: 1; to: 0.3; duration: 700 }
                NumberAnimation { from: 0.3; to: 1; duration: 700 }
            }
        }
        Text {
            text: "BETÖLTÉS"
            color: "#80ffffff"
            font.family: "Inter"
            font.weight: Font.ExtraBold
            font.pixelSize: 15 * root.u
            font.italic: true
            font.letterSpacing: 0.3 * root.u
        }
    }
}
