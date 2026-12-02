// CripsOS gyorsbeállítások – tálca gomb (Wi-Fi + hang + akku ikon, mint Windowsban)
// és a felugró panel (QuickPanel.qml).
import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami
import org.kde.plasma.plasma5support as P5Support

PlasmoidItem {
    id: root

    preferredRepresentation: compactRepresentation
    toolTipMainText: "Gyorsbeállítások"
    toolTipSubText: "Wi-Fi, Bluetooth, hangerő, fényerő, energia"

    property int counter: 0
    property bool wifiOn: true
    property bool muted: false
    property int battery: -1

    // parancsfuttató: run("parancs", function(stdout, exitCode) {...})
    P5Support.DataSource {
        id: exec
        engine: "executable"
        connectedSources: []
        property var callbacks: ({})
        onNewData: function (source, data) {
            var cb = callbacks[source]
            delete callbacks[source]
            disconnectSource(source)
            if (cb) cb(data["stdout"] || "", data["exit code"])
        }
    }
    function run(cmd, cb) {
        root.counter++
        var src = cmd + " #" + root.counter
        exec.callbacks[src] = cb
        exec.connectSource(src)
    }

    // a tálcaikonok állapota
    Timer {
        interval: 5000; running: true; repeat: true; triggeredOnStart: true
        onTriggered: {
            root.run("nmcli -t -f WIFI radio", function (o) { root.wifiOn = o.trim() === "enabled" })
            root.run("wpctl get-volume @DEFAULT_AUDIO_SINK@", function (o) { root.muted = o.indexOf("MUTED") >= 0 })
            root.run("cat /sys/class/power_supply/BAT*/capacity 2>/dev/null | head -1", function (o) { root.battery = o.trim() !== "" ? parseInt(o) : -1 })
        }
    }

    compactRepresentation: MouseArea {
        id: compact
        Layout.minimumWidth: iconRow.implicitWidth + Kirigami.Units.smallSpacing * 4
        Layout.preferredWidth: Layout.minimumWidth
        hoverEnabled: true
        onClicked: root.expanded = !root.expanded

        Rectangle {
            anchors.fill: parent
            anchors.margins: Kirigami.Units.smallSpacing / 2
            radius: 2
            color: root.expanded ? "#26ffffff" : (compact.containsMouse ? "#14ffffff" : "transparent")
        }
        Row {
            id: iconRow
            anchors.centerIn: parent
            spacing: Kirigami.Units.smallSpacing * 2
            Kirigami.Icon { width: Kirigami.Units.iconSizes.small; height: width; source: root.wifiOn ? "network-wireless-signal-good-symbolic" : "network-wireless-disconnected-symbolic" }
            Kirigami.Icon { width: Kirigami.Units.iconSizes.small; height: width; source: root.muted ? "audio-volume-muted-symbolic" : "audio-volume-high-symbolic" }
            Kirigami.Icon {
                visible: root.battery >= 0
                width: Kirigami.Units.iconSizes.small; height: width
                source: root.battery >= 90 ? "battery-100-symbolic" : root.battery >= 60 ? "battery-080-symbolic" : root.battery >= 30 ? "battery-040-symbolic" : "battery-020-symbolic"
            }
        }
    }

    fullRepresentation: Item {
        Layout.preferredWidth: panel.width
        Layout.preferredHeight: panel.height
        Layout.minimumWidth: panel.width
        Layout.minimumHeight: panel.height
        QuickPanel {
            id: panel
            run: root.run
            drawBackground: false
            visible: root.expanded
            onRequestClose: root.expanded = false
        }
    }
}
