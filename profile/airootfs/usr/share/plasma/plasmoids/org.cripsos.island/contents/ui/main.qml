// CripsOS Dynamic Island – fekete sziget a képernyő tetején, középen.
// Alapból az órát mutatja; ha valami szól (bármely MPRIS lejátszó: Spotify,
// Firefox, VLC…), kinyílik: borító, cím és türkiz hangszint-animáció.
// Kattintásra lenyíló vezérlő. Ki/be: cripsos-island on|off (CripsOS Center).
import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami
import org.kde.plasma.private.mpris as Mpris

PlasmoidItem {
    id: root

    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    preferredRepresentation: compactRepresentation

    readonly property color ink: "#f2f2f2"
    readonly property color dim: "#99ffffff"
    readonly property color faint: "#4dffffff"
    readonly property color accent: "#16fdad"
    readonly property string fontFamily: "Inter"

    Mpris.Mpris2Model { id: mpris }
    readonly property var player: mpris.currentPlayer
    readonly property bool hasMedia: !!player && (player.track || "") !== ""
    readonly property bool playing: hasMedia && player.playbackStatus === Mpris.PlaybackStatus.Playing

    property string now: ""
    property string today: ""
    Timer {
        interval: 1000; running: true; repeat: true; triggeredOnStart: true
        onTriggered: { var d = new Date(); root.now = Qt.formatTime(d, "HH:mm"); root.today = Qt.formatDate(d, "yyyy. MM. dd., dddd") }
    }

    toolTipMainText: hasMedia ? player.track : root.now
    toolTipSubText: hasMedia ? (player.artist || player.identity || "") : root.today

    // türkiz hangszint oszlopok (lejátszás közben mozognak)
    component Bars: Row {
        spacing: 2
        Repeater {
            model: 4
            Rectangle {
                id: bar
                required property int index
                width: 3; radius: 0.8
                anchors.verticalCenter: parent.verticalCenter
                color: root.accent
                height: 4
                SequentialAnimation on height {
                    running: root.playing
                    loops: Animation.Infinite
                    onRunningChanged: if (!running) bar.height = 4
                    NumberAnimation { to: 14; duration: 260 + bar.index * 70; easing.type: Easing.InOutSine }
                    NumberAnimation { to: 4; duration: 300 + bar.index * 50; easing.type: Easing.InOutSine }
                }
            }
        }
    }

    component CtlButton: Rectangle {
        id: cb
        property string iconName
        property bool big: false
        property bool enabledBtn: true
        signal clicked()
        width: big ? 44 : 36; height: width; radius: 2
        opacity: enabledBtn ? 1 : 0.35
        color: big ? (cma.containsMouse ? "#ffffff" : root.ink) : (cma.containsMouse ? "#262626" : "#1a1a1a")
        border.width: big ? 0 : 1; border.color: "#0fffffff"
        Kirigami.Icon {
            anchors.centerIn: parent; width: cb.big ? 22 : 18; height: width
            source: cb.iconName; color: cb.big ? "#111111" : root.ink; isMask: true
        }
        MouseArea { id: cma; anchors.fill: parent; hoverEnabled: true; enabled: cb.enabledBtn; cursorShape: Qt.PointingHandCursor; onClicked: cb.clicked() }
    }

    // ---------- a sziget a panelen ----------
    compactRepresentation: MouseArea {
        id: pill
        // a szélesség animálva követi a tartalmat: így "nyílik ki" a sziget
        property real w: content.implicitWidth + 30
        Behavior on w { NumberAnimation { duration: 320; easing.type: Easing.OutBack; easing.overshoot: 1.2 } }
        Layout.minimumWidth: w
        Layout.preferredWidth: w
        Layout.maximumWidth: w
        hoverEnabled: true
        onClicked: root.expanded = !root.expanded

        Rectangle {
            anchors.fill: parent
            anchors.topMargin: 2; anchors.bottomMargin: 2
            radius: height / 2
            color: "#000000"
            border.width: 1
            border.color: pill.containsMouse || root.expanded ? "#40ffffff" : "#1affffff"
            Behavior on border.color { ColorAnimation { duration: 140 } }
        }

        Row {
            id: content
            anchors.centerIn: parent
            spacing: 9

            // nyugalmi állapot: türkiz pont + óra
            Rectangle {
                visible: !root.hasMedia
                width: 6; height: 6; radius: 3; color: root.accent
                anchors.verticalCenter: parent.verticalCenter
            }
            Text {
                visible: !root.hasMedia
                anchors.verticalCenter: parent.verticalCenter
                text: root.now; color: root.ink
                font.family: root.fontFamily; font.pixelSize: 12.5; font.weight: Font.ExtraBold; font.italic: true
            }

            // lejátszás: borító + cím + hangszint
            Rectangle {
                visible: root.hasMedia
                width: 20; height: 20; radius: 4; color: "#1a1a1a"; clip: true
                anchors.verticalCenter: parent.verticalCenter
                Image {
                    anchors.fill: parent
                    source: root.hasMedia ? (root.player.artUrl || "") : ""
                    fillMode: Image.PreserveAspectCrop
                    sourceSize.width: 64; sourceSize.height: 64
                }
            }
            Text {
                visible: root.hasMedia
                anchors.verticalCenter: parent.verticalCenter
                width: Math.min(implicitWidth, 240)
                elide: Text.ElideRight
                text: root.hasMedia ? root.player.track : ""
                color: root.ink
                font.family: root.fontFamily; font.pixelSize: 12; font.weight: Font.Bold
            }
            Bars { visible: root.hasMedia; height: 16; anchors.verticalCenter: parent.verticalCenter }
        }
    }

    // ---------- lenyíló rész ----------
    fullRepresentation: Item {
        Layout.preferredWidth: 360
        Layout.minimumWidth: 360
        Layout.preferredHeight: col.implicitHeight + 28
        Layout.minimumHeight: col.implicitHeight + 28

        Column {
            id: col
            x: 14; y: 14
            width: parent.width - 28
            spacing: 14

            // nincs lejátszás: nagy óra és dátum
            Column {
                visible: !root.hasMedia
                width: parent.width
                spacing: 2
                Text { text: root.now; color: "#ffffff"; font.family: root.fontFamily; font.pixelSize: 40; font.weight: Font.ExtraBold; font.italic: true }
                Text { text: root.today; color: root.dim; font.family: root.fontFamily; font.pixelSize: 12; font.weight: Font.DemiBold }
                Text { topPadding: 8; text: "Most nem szól semmi."; color: root.faint; font.family: root.fontFamily; font.pixelSize: 12 }
            }

            // lejátszás
            Row {
                visible: root.hasMedia
                spacing: 14
                Rectangle {
                    width: 72; height: 72; radius: 3; color: "#1a1a1a"; clip: true
                    Image {
                        anchors.fill: parent
                        source: root.hasMedia ? (root.player.artUrl || "") : ""
                        fillMode: Image.PreserveAspectCrop
                        sourceSize.width: 256; sourceSize.height: 256
                    }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    width: col.width - 72 - 14
                    spacing: 3
                    Text {
                        width: parent.width; elide: Text.ElideRight
                        text: root.hasMedia ? root.player.track : ""
                        color: "#ffffff"; font.family: root.fontFamily; font.pixelSize: 17; font.weight: Font.ExtraBold; font.italic: true
                        font.capitalization: Font.AllUppercase
                    }
                    Text {
                        width: parent.width; elide: Text.ElideRight
                        text: root.hasMedia ? (root.player.artist || "") : ""
                        color: root.dim; font.family: root.fontFamily; font.pixelSize: 12.5; font.weight: Font.DemiBold
                    }
                    Row {
                        spacing: 8; topPadding: 4
                        Bars { height: 16 }
                        Text {
                            anchors.verticalCenter: parent.verticalCenter
                            text: root.hasMedia ? (root.player.identity || "") : ""
                            color: root.faint; font.family: root.fontFamily; font.pixelSize: 11; font.weight: Font.Bold
                        }
                    }
                }
            }
            Row {
                visible: root.hasMedia
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: 8
                CtlButton {
                    anchors.verticalCenter: parent.verticalCenter
                    iconName: "media-skip-backward"; enabledBtn: root.hasMedia && root.player.canGoPrevious
                    onClicked: root.player.Previous()
                }
                CtlButton {
                    big: true
                    iconName: root.playing ? "media-playback-pause" : "media-playback-start"
                    onClicked: root.player.PlayPause()
                }
                CtlButton {
                    anchors.verticalCenter: parent.verticalCenter
                    iconName: "media-skip-forward"; enabledBtn: root.hasMedia && root.player.canGoNext
                    onClicked: root.player.Next()
                }
            }
        }
    }
}
