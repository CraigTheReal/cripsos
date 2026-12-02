// CripsOS gyorsbeállítások panel – a Windows gyorsbeállítások mintájára,
// a CripsOS CSS stílusával (sötét panel, éles sarkok, fehér aktív csempék, türkiz jelzés).
// Tiszta QtQuick: a parancsokat a "run(cmd, callback)" függvény futtatja.
import QtQuick

Rectangle {
    id: qs
    width: 372
    height: col.implicitHeight + 32
    color: "transparent"

    property var run: function (cmd, cb) {}
    property url iconDir: Qt.resolvedUrl("../icons/")
    property bool drawBackground: true   // a Plasma felugró ablakában a téma rajzolja a hátteret
    signal requestClose()

    // paletta
    readonly property color slot: "#0b0b0b"
    readonly property color slotHi: "#1c1c1c"
    readonly property color line: "#14ffffff"
    readonly property color ink: "#f2f2f2"
    readonly property color dim: "#99ffffff"
    readonly property color faint: "#59ffffff"
    readonly property color dark: "#111111"
    readonly property color accent: "#16fdad"
    readonly property string fontFamily: "Inter"

    // állapot
    property bool wifiOn: false
    property string wifiName: ""
    property bool btOn: false
    property bool btAvailable: true
    property bool airplane: false
    property bool nightOn: false
    property bool perfOn: false
    property bool islandOn: false
    property real volume: 0.5
    property bool muted: false
    property real brightness: -1      // -1: nincs háttérvilágítás (asztali gép)
    property int battery: -1
    property bool charging: false
    property string userName: ""

    function icon(n, v) { return qs.iconDir + n + "-" + (v || "light") + ".svg" }

    function refresh() {
        run("nmcli -t -f WIFI radio", function (o) { qs.wifiOn = o.trim() === "enabled" })
        run("nmcli -t -f active,ssid dev wifi 2>/dev/null | grep '^yes' | head -1 | cut -d: -f2", function (o) { qs.wifiName = o.trim() })
        run("bluetoothctl show 2>/dev/null | grep -E 'Powered:' | head -1", function (o) {
            qs.btAvailable = o.trim() !== ""
            qs.btOn = o.indexOf("yes") >= 0
        })
        // repülő mód = a Wi-Fi és a mobilnet rádió is ki van kapcsolva
        run("nmcli -t -f WIFI,WWAN radio", function (o) {
            qs.airplane = o.trim() !== "" && o.indexOf("enabled") < 0
        })
        run("qdbus6 org.kde.KWin /org/kde/KWin/NightLight org.freedesktop.DBus.Properties.Get org.kde.KWin.NightLight running 2>/dev/null", function (o) { qs.nightOn = o.trim() === "true" })
        run("cripsos-island status", function (o) { qs.islandOn = o.trim() === "on" })
        run("powerprofilesctl get 2>/dev/null", function (o) { qs.perfOn = o.trim() === "performance" })
        run("wpctl get-volume @DEFAULT_AUDIO_SINK@", function (o) {
            var m = o.match(/Volume:\s*([0-9.]+)/)
            if (m) qs.volume = Math.min(1, parseFloat(m[1]))
            qs.muted = o.indexOf("MUTED") >= 0
        })
        run("brightnessctl -m -c backlight 2>/dev/null | head -1", function (o) {
            var p = o.trim().split(",")
            qs.brightness = p.length >= 4 ? parseInt(p[3]) / 100 : -1
        })
        run("cat /sys/class/power_supply/BAT*/capacity 2>/dev/null | head -1; cat /sys/class/power_supply/BAT*/status 2>/dev/null | head -1", function (o) {
            var l = o.trim().split("\n")
            qs.battery = l[0] !== "" ? parseInt(l[0]) : -1
            qs.charging = l.length > 1 && (l[1] === "Charging" || l[1] === "Full")
        })
        run("getent passwd \"$USER\" | cut -d: -f5 | cut -d, -f1", function (o) { qs.userName = o.trim() })
    }

    Timer { interval: 4000; running: qs.visible; repeat: true; triggeredOnStart: true; onTriggered: qs.refresh() }

    // ---------- komponensek ----------
    component Tile: Item {
        id: t
        property string iconName
        property string label
        property string sub: ""
        property bool on: false
        property bool hasMore: false
        signal toggled()
        signal more()
        width: (col.width - 2 * 8) / 3
        height: 92

        Rectangle {
            id: btn
            width: parent.width; height: 52; radius: 2
            color: t.on ? (bma.containsMouse ? "#ffffff" : qs.ink) : (bma.containsMouse ? qs.slotHi : qs.slot)
            border.width: t.on ? 0 : 1
            border.color: qs.line
            Behavior on color { ColorAnimation { duration: 120 } }
            Row {
                anchors.centerIn: parent
                anchors.horizontalCenterOffset: t.hasMore ? -13 : 0
                spacing: 0
                Image { source: qs.icon(t.iconName, t.on ? "dark" : "light"); width: 18; height: 18; sourceSize.width: 48; sourceSize.height: 48; anchors.verticalCenter: parent.verticalCenter }
            }
            MouseArea { id: bma; anchors.fill: parent; anchors.rightMargin: t.hasMore ? 26 : 0; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: t.toggled() }
            Rectangle {
                visible: t.hasMore
                anchors { right: parent.right; top: parent.top; bottom: parent.bottom }
                width: 26; radius: 2
                color: mma.containsMouse ? (t.on ? "#14000000" : "#14ffffff") : "transparent"
                Rectangle { anchors.left: parent.left; anchors.verticalCenter: parent.verticalCenter; width: 1; height: 22; color: t.on ? "#26000000" : qs.line }
                Image { anchors.centerIn: parent; source: qs.icon("chevron", t.on ? "dark" : "dim"); width: 12; height: 12; sourceSize.width: 48; sourceSize.height: 48 }
                MouseArea { id: mma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: t.more() }
            }
        }
        Column {
            anchors { top: btn.bottom; topMargin: 7; horizontalCenter: parent.horizontalCenter }
            width: parent.width
            Text { width: parent.width; horizontalAlignment: Text.AlignHCenter; text: t.label; color: "#ffffff"; elide: Text.ElideRight; font.family: qs.fontFamily; font.pixelSize: 12; font.weight: Font.DemiBold }
            Text { width: parent.width; horizontalAlignment: Text.AlignHCenter; visible: t.sub !== ""; text: t.sub; color: qs.faint; elide: Text.ElideRight; font.family: qs.fontFamily; font.pixelSize: 10 }
        }
    }

    component Slider: Row {
        id: s
        property string iconName
        property real value: 0.5
        property bool dimmed: false
        signal moved(real v)
        signal iconClicked()
        spacing: 12
        width: col.width
        height: 36
        Rectangle {
            width: 36; height: 36; radius: 2
            color: ima.containsMouse ? "#14ffffff" : "transparent"
            anchors.verticalCenter: parent.verticalCenter
            Image { anchors.centerIn: parent; source: qs.icon(s.iconName, s.dimmed ? "dim" : "light"); width: 18; height: 18; sourceSize.width: 48; sourceSize.height: 48 }
            MouseArea { id: ima; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: s.iconClicked() }
        }
        Item {
            width: s.width - 36 - 12 - 44 - 12
            height: 36
            anchors.verticalCenter: parent.verticalCenter
            Rectangle {
                id: track
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width; height: 4; radius: 0.8
                color: "#1fffffff"
                Rectangle { width: track.width * s.value; height: parent.height; radius: 0.8; color: s.dimmed ? qs.faint : qs.ink }
            }
            Rectangle {
                x: track.width * s.value - width / 2
                anchors.verticalCenter: parent.verticalCenter
                width: 14; height: 14; radius: 2
                color: "#ffffff"
                border.width: 3; border.color: "#80000000"
                scale: sma.pressed ? 1.15 : 1
                Behavior on scale { NumberAnimation { duration: 100 } }
            }
            MouseArea {
                id: sma
                anchors.fill: parent
                cursorShape: Qt.PointingHandCursor
                function upd(mx) { var v = Math.max(0, Math.min(1, mx / track.width)); s.value = v; s.moved(v) }
                onPressed: function (m) { upd(m.x) }
                onPositionChanged: function (m) { if (pressed) upd(m.x) }
            }
        }
        Text {
            width: 44
            anchors.verticalCenter: parent.verticalCenter
            horizontalAlignment: Text.AlignRight
            text: Math.round(s.value * 100)
            color: qs.dim
            font.family: "JetBrains Mono"; font.pixelSize: 12; font.weight: Font.Bold
        }
    }

    // ---------- tartalom ----------
    Rectangle {
        visible: qs.drawBackground
        anchors.fill: parent
        radius: 3
        color: "#f0141414"
        border.width: 1
        border.color: qs.line
    }

    Column {
        id: col
        x: 16; y: 16
        width: qs.width - 32
        spacing: 14

        Grid {
            columns: 3
            columnSpacing: 8
            rowSpacing: 4
            Tile {
                iconName: qs.wifiOn ? "wifi" : "wifi-off"; label: "Wi-Fi"; on: qs.wifiOn
                sub: qs.wifiOn ? (qs.wifiName || "Nincs csatlakozva") : "Ki"
                hasMore: true
                onToggled: { qs.wifiOn = !qs.wifiOn; qs.run("nmcli radio wifi " + (qs.wifiOn ? "on" : "off"), function () {}) }
                onMore: { qs.run("kcmshell6 kcm_networkmanagement >/dev/null 2>&1 &", function () {}); qs.requestClose() }
            }
            Tile {
                iconName: "bluetooth"; label: "Bluetooth"; on: qs.btOn; sub: !qs.btAvailable ? "Nem elérhető" : (qs.btOn ? "Be" : "Ki")
                hasMore: true
                onToggled: { if (!qs.btAvailable) return; qs.btOn = !qs.btOn; qs.run("bluetoothctl power " + (qs.btOn ? "on" : "off"), function () {}) }
                onMore: { qs.run("kcmshell6 kcm_bluetooth >/dev/null 2>&1 &", function () {}); qs.requestClose() }
            }
            Tile {
                iconName: "plane"; label: "Repülő mód"; on: qs.airplane
                onToggled: {
                    qs.airplane = !qs.airplane
                    qs.run(qs.airplane ? "nmcli radio all off; bluetoothctl power off" : "nmcli radio all on; bluetoothctl power on", function () { qs.refresh() })
                }
            }
            Tile {
                iconName: "moon"; label: "Éjszakai fény"; on: qs.nightOn
                onToggled: {
                    qs.nightOn = !qs.nightOn
                    qs.run("qdbus6 org.kde.kglobalaccel /component/kwin org.kde.kglobalaccel.Component.invokeShortcut 'Toggle Night Color'", function () {})
                }
            }
            Tile {
                iconName: "bolt"; label: "Teljesítmény"; on: qs.perfOn; sub: qs.perfOn ? "Játék mód" : "Kiegyensúlyozott"
                onToggled: { qs.perfOn = !qs.perfOn; qs.run("powerprofilesctl set " + (qs.perfOn ? "performance" : "balanced"), function () {}) }
            }
            Tile {
                iconName: "camera"; label: "Képernyőkép"
                onToggled: { qs.requestClose(); qs.run("sleep 0.4; spectacle -r >/dev/null 2>&1 &", function () {}) }
            }
            Tile {
                iconName: "island"; label: "Dynamic Island"; on: qs.islandOn; sub: qs.islandOn ? "Be" : "Ki"
                onToggled: { qs.islandOn = !qs.islandOn; qs.run("cripsos-island " + (qs.islandOn ? "on" : "off"), function () {}) }
            }
            Tile {
                iconName: "gamepad"; label: "Konzol mód"; sub: "Steam Big Picture"
                onToggled: { qs.requestClose(); qs.run("setsid -f cripsos-mode konzol >/dev/null 2>&1", function () {}) }
            }
            Tile {
                iconName: "code"; label: "Fejlesztő mód"; sub: "VS Code + Claude"
                onToggled: { qs.requestClose(); qs.run("setsid -f cripsos-mode fejleszto >/dev/null 2>&1", function () {}) }
            }
        }

        Rectangle { width: parent.width; height: 1; color: qs.line }

        Slider {
            visible: qs.brightness >= 0
            iconName: "sun"; value: Math.max(0, qs.brightness)
            onMoved: function (v) { qs.brightness = v; qs.run("brightnessctl -q -c backlight set " + Math.max(1, Math.round(v * 100)) + "%", function () {}) }
        }
        Slider {
            iconName: qs.muted ? "mute" : "volume"; value: qs.volume; dimmed: qs.muted
            onMoved: function (v) { qs.volume = v; qs.run("wpctl set-volume @DEFAULT_AUDIO_SINK@ " + v.toFixed(2) + (qs.muted ? "; wpctl set-mute @DEFAULT_AUDIO_SINK@ 0" : ""), function () {}); qs.muted = false }
            onIconClicked: { qs.muted = !qs.muted; qs.run("wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle", function () {}) }
        }

        // alsó sáv: akku, felhasználó, beállítások, kikapcsolás
        Rectangle {
            width: parent.width; height: 48; radius: 2
            color: qs.slot
            border.width: 1; border.color: qs.line
            Row {
                anchors { left: parent.left; leftMargin: 12; verticalCenter: parent.verticalCenter }
                spacing: 10
                Rectangle {
                    width: 28; height: 28; radius: 2; color: qs.ink
                    anchors.verticalCenter: parent.verticalCenter
                    Text { anchors.centerIn: parent; text: (qs.userName || "?").charAt(0).toUpperCase(); color: qs.dark; font.family: qs.fontFamily; font.weight: Font.ExtraBold; font.pixelSize: 13 }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    Text { text: qs.userName; color: "#ffffff"; font.family: qs.fontFamily; font.pixelSize: 12; font.weight: Font.Bold }
                    Row {
                        spacing: 5
                        visible: qs.battery >= 0
                        Image { source: qs.icon("battery", "dim"); width: 13; height: 13; sourceSize.width: 48; sourceSize.height: 48; anchors.verticalCenter: parent.verticalCenter }
                        Text { text: qs.battery + "%" + (qs.charging ? " · töltés" : ""); color: qs.battery <= 15 && !qs.charging ? "#ff4848" : qs.dim; font.family: qs.fontFamily; font.pixelSize: 11 }
                    }
                }
            }
            Row {
                anchors { right: parent.right; rightMargin: 6; verticalCenter: parent.verticalCenter }
                spacing: 2
                Repeater {
                    model: [
                        { ic: "lock", cmd: "loginctl lock-session" },
                        { ic: "settings", cmd: "cripsos-center >/dev/null 2>&1 &" },
                        { ic: "power", cmd: "qdbus6 org.kde.LogoutPrompt /LogoutPrompt org.kde.LogoutPrompt.promptShutDown" }
                    ]
                    delegate: Rectangle {
                        width: 36; height: 36; radius: 2
                        color: fma.containsMouse ? (modelData.ic === "power" ? "#52ff4848" : "#262626") : "transparent"
                        Image { anchors.centerIn: parent; source: qs.icon(modelData.ic, "light"); width: 17; height: 17; sourceSize.width: 48; sourceSize.height: 48 }
                        MouseArea { id: fma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: { qs.requestClose(); qs.run(modelData.cmd, function () {}) } }
                    }
                }
            }
        }
    }
}
