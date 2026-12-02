// CripsOS SDDM téma – Windows-szerű bejelentkezés a CripsOS stílusával:
// elmosott háttér, középen a felhasználó és a jelszó, bal alul a többi
// felhasználó, jobb alul az óra, a munkamenet és az energiagombok.
import QtQuick
import QtQuick.Effects

Rectangle {
    id: root
    width: 1920
    height: 1080
    color: "#0b0b0b"

    readonly property real u: height / 1080
    readonly property string fontFamily: (typeof config !== "undefined" && config.font) ? config.font : "Inter"

    // paletta (a CSS-ből)
    readonly property color panelBg: "#b8141414"
    readonly property color slotBg: "#990b0b0b"
    readonly property color line: "#0fffffff"
    readonly property color lineHi: "#59ffffff"
    readonly property color ink: "#f2f2f2"
    readonly property color inkDim: "#99ffffff"
    readonly property color inkFaint: "#4dffffff"
    readonly property color darkInk: "#111111"

    property int userIndex: userModel.lastIndex >= 0 ? userModel.lastIndex : 0
    property int sessionIndex: sessionModel.lastIndex >= 0 ? sessionModel.lastIndex : 0
    property bool busy: false
    property string errorText: ""
    property string curName: ""
    property string curReal: ""
    property string curIcon: ""

    function doLogin() {
        if (busy) return
        busy = true
        errorText = ""
        sddm.login(root.curName, password.text, root.sessionIndex)
    }
    function stepSession(dir) {
        var n = sessionModel.rowCount()
        if (n > 0) sessionIndex = (sessionIndex + dir + n) % n
    }

    Connections {
        target: sddm
        function onLoginFailed() {
            root.busy = false
            root.errorText = "Hibás jelszó. Próbáld újra."
            password.text = ""
            password.forceActiveFocus()
            shake.restart()
        }
        function onLoginSucceeded() { root.busy = false }
    }

    // ---------- háttér: elmosott háttérkép (mint a Windows bejelentkezés) ----------
    Image {
        id: bg
        anchors.fill: parent
        source: (typeof config !== "undefined" && config.background) ? config.background : "background.png"
        fillMode: Image.PreserveAspectCrop
        // látható marad: ha a GPU-s elmosás nem érhető el (pl. virtuális gép), az éles kép látszik
    }
    MultiEffect {
        anchors.fill: bg
        source: bg
        blurEnabled: true
        blur: 1.0
        blurMax: 64
        saturation: 0.6
    }
    Rectangle { anchors.fill: parent; color: "#40000000" }

    // ---------- komponensek ----------
    component IconButton: Rectangle {
        id: ib
        property string iconSource
        property string tip
        property bool dangerHover: false
        signal clicked()
        width: 44 * root.u; height: width; radius: 2.4 * root.u
        color: ma.pressed ? "#333333" : ma.containsMouse ? (dangerHover ? "#52ff4848" : "#262626") : root.panelBg
        border.width: 1; border.color: root.line
        Behavior on color { ColorAnimation { duration: 120 } }
        Image { anchors.centerIn: parent; source: ib.iconSource; width: 18 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48 }
        MouseArea { id: ma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: ib.clicked() }
        Rectangle {
            visible: ma.containsMouse && ib.tip !== ""
            anchors.bottom: parent.top; anchors.bottomMargin: 8 * root.u; anchors.horizontalCenter: parent.horizontalCenter
            width: tipText.implicitWidth + 18 * root.u; height: 28 * root.u; radius: 2 * root.u
            color: "#f0141414"; border.width: 1; border.color: "#1affffff"
            Text { id: tipText; anchors.centerIn: parent; text: ib.tip; color: root.ink; font.family: root.fontFamily; font.pixelSize: 11.5 * root.u; font.weight: Font.DemiBold }
        }
    }

    // ---------- középen: felhasználó + jelszó ----------
    Column {
        id: center
        anchors.centerIn: parent
        anchors.verticalCenterOffset: -40 * root.u
        spacing: 18 * root.u
        property real shakeX: 0
        transform: Translate { x: center.shakeX }

        SequentialAnimation {
            id: shake
            NumberAnimation { target: center; property: "shakeX"; to: 10 * root.u; duration: 50 }
            NumberAnimation { target: center; property: "shakeX"; to: -10 * root.u; duration: 70 }
            NumberAnimation { target: center; property: "shakeX"; to: 5 * root.u; duration: 60 }
            NumberAnimation { target: center; property: "shakeX"; to: 0; duration: 50 }
        }

        // profilkép: kép, vagy fehér négyzet a kezdőbetűvel
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            width: 148 * root.u; height: width; radius: 3 * root.u
            color: root.ink
            clip: true
            Text {
                anchors.centerIn: parent
                visible: face.status !== Image.Ready
                text: (root.curReal || root.curName || "?").charAt(0).toUpperCase()
                color: root.darkInk
                font.family: root.fontFamily; font.weight: Font.ExtraBold; font.pixelSize: 64 * root.u
            }
            Image { id: face; anchors.fill: parent; source: root.curIcon; fillMode: Image.PreserveAspectCrop; visible: status === Image.Ready }
        }

        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            text: root.curReal || root.curName
            color: "#ffffff"
            font.family: root.fontFamily; font.weight: Font.ExtraBold; font.italic: true; font.capitalization: Font.AllUppercase; font.letterSpacing: 0.6 * root.u; font.pixelSize: 36 * root.u
        }

        // jelszó mező + nyíl gomb
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            width: 340 * root.u; height: 44 * root.u; radius: 2 * root.u
            color: root.slotBg
            border.width: 1
            border.color: password.activeFocus ? root.lineHi : root.line
            TextInput {
                id: password
                anchors { left: parent.left; right: go.left; verticalCenter: parent.verticalCenter; leftMargin: 14 * root.u; rightMargin: 8 * root.u }
                echoMode: TextInput.Password
                passwordCharacter: "●"
                color: "#ffffff"
                selectionColor: root.ink
                selectedTextColor: root.darkInk
                font.family: root.fontFamily; font.pixelSize: 14 * root.u; font.letterSpacing: 2 * root.u
                clip: true
                focus: true
                enabled: !root.busy
                onAccepted: root.doLogin()
                Keys.onPressed: function (e) {
                    if (e.key === Qt.Key_F10) { root.stepSession(1); e.accepted = true }
                }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: password.text.length === 0
                    text: "Jelszó"
                    color: root.inkFaint
                    font.family: root.fontFamily; font.pixelSize: 13.5 * root.u
                }
            }
            Rectangle {
                id: go
                anchors { right: parent.right; verticalCenter: parent.verticalCenter; rightMargin: 5 * root.u }
                width: 34 * root.u; height: width; radius: 2 * root.u
                color: gma.containsMouse ? "#ffffff" : root.ink
                Text { anchors.centerIn: parent; text: root.busy ? "…" : "→"; color: root.darkInk; font.pixelSize: 17 * root.u; font.bold: true }
                MouseArea { id: gma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: root.doLogin() }
            }
        }

        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            text: root.errorText !== "" ? root.errorText : " "
            color: "#ff4848"
            font.family: root.fontFamily; font.weight: Font.DemiBold; font.pixelSize: 13 * root.u
        }
    }

    // ---------- bal alul: felhasználók ----------
    ListView {
        id: userList
        anchors { left: parent.left; bottom: parent.bottom; leftMargin: 32 * root.u; bottomMargin: 32 * root.u }
        width: 300 * root.u
        height: Math.max(1, Math.min(count, 5)) * 58 * root.u
        spacing: 6 * root.u
        interactive: count > 5
        verticalLayoutDirection: ListView.BottomToTop
        model: userModel
        currentIndex: root.userIndex
        opacity: count > 1 ? 1 : 0
        enabled: count > 1
        onCurrentIndexChanged: root.userIndex = currentIndex
        delegate: Rectangle {
            id: item
            readonly property bool current: ListView.isCurrentItem
            function pick() { root.curName = model.name; root.curReal = model.realName || ""; root.curIcon = model.icon || "" }
            width: userList.width; height: 52 * root.u; radius: 2.4 * root.u
            color: current ? root.ink : (uma.containsMouse ? "#cc161616" : root.slotBg)
            border.width: current ? 0 : 1; border.color: uma.containsMouse ? root.lineHi : root.line
            Behavior on color { ColorAnimation { duration: 120 } }
            Component.onCompleted: if (current) pick()
            onCurrentChanged: if (current) pick()
            Row {
                anchors { left: parent.left; leftMargin: 10 * root.u; verticalCenter: parent.verticalCenter }
                spacing: 12 * root.u
                Rectangle {
                    width: 34 * root.u; height: width; radius: 2 * root.u
                    color: item.current ? root.darkInk : "#26ffffff"
                    Text {
                        anchors.centerIn: parent
                        text: (model.realName || model.name).charAt(0).toUpperCase()
                        color: item.current ? root.ink : "#ffffff"
                        font.family: root.fontFamily; font.weight: Font.ExtraBold; font.pixelSize: 15 * root.u
                    }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    Text { text: model.realName || model.name; color: item.current ? root.darkInk : "#ffffff"; font.family: root.fontFamily; font.weight: Font.Bold; font.pixelSize: 13.5 * root.u }
                    Text { text: model.name; color: item.current ? "#99000000" : root.inkFaint; font.family: root.fontFamily; font.pixelSize: 10.5 * root.u }
                }
            }
            MouseArea {
                id: uma
                anchors.fill: parent
                hoverEnabled: true
                cursorShape: Qt.PointingHandCursor
                onClicked: { userList.currentIndex = index; password.text = ""; root.errorText = ""; password.forceActiveFocus() }
            }
        }
    }

    // ---------- jobb alul: óra, munkamenet, billentyűzet, energia ----------
    Row {
        anchors { right: parent.right; bottom: parent.bottom; rightMargin: 32 * root.u; bottomMargin: 32 * root.u }
        spacing: 6 * root.u

        Column {
            anchors.verticalCenter: parent.verticalCenter
            rightPadding: 14 * root.u
            Text { id: clock; anchors.right: parent.right; color: "#ffffff"; font.family: root.fontFamily; font.weight: Font.DemiBold; font.pixelSize: 15 * root.u; text: Qt.formatTime(new Date(), "HH:mm") }
            Text { id: date; anchors.right: parent.right; color: root.inkDim; font.family: root.fontFamily; font.pixelSize: 11.5 * root.u; text: Qt.formatDate(new Date(), "yyyy. MM. dd.") }
            Timer { interval: 1000; running: true; repeat: true; onTriggered: { var d = new Date(); clock.text = Qt.formatTime(d, "HH:mm"); date.text = Qt.formatDate(d, "yyyy. MM. dd.") } }
        }

        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            height: 44 * root.u; width: sessRow.implicitWidth + 24 * root.u; radius: 2.4 * root.u
            color: sma.containsMouse ? "#262626" : root.panelBg
            border.width: 1; border.color: root.line
            Row {
                id: sessRow
                anchors.centerIn: parent
                spacing: 8 * root.u
                Image { anchors.verticalCenter: parent.verticalCenter; source: "icons/layers-light.svg"; width: 17 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48 }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    color: "#ffffff"; font.family: root.fontFamily; font.weight: Font.DemiBold; font.pixelSize: 12.5 * root.u
                    text: sessionRepeater.count > root.sessionIndex && sessionRepeater.itemAt(root.sessionIndex) ? sessionRepeater.itemAt(root.sessionIndex).sName : "Plasma"
                }
            }
            MouseArea { id: sma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: root.stepSession(1) }
            Repeater { id: sessionRepeater; model: sessionModel; delegate: Item { property string sName: model.name; visible: false } }
        }

        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            height: 44 * root.u; width: kbRow.implicitWidth + 24 * root.u; radius: 2.4 * root.u
            color: root.panelBg
            border.width: 1; border.color: root.line
            Row {
                id: kbRow
                anchors.centerIn: parent
                spacing: 8 * root.u
                Image { anchors.verticalCenter: parent.verticalCenter; source: "icons/keyboard-light.svg"; width: 17 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48 }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    color: "#ffffff"; font.family: root.fontFamily; font.weight: Font.DemiBold; font.pixelSize: 12.5 * root.u
                    text: (keyboard && keyboard.layouts.length > 0) ? keyboard.layouts[keyboard.currentLayout].shortName.toUpperCase() : "HU"
                }
            }
        }

        IconButton { visible: sddm.canSuspend; iconSource: "icons/moon-light.svg"; tip: "Alvó állapot"; onClicked: sddm.suspend() }
        IconButton { visible: sddm.canReboot; iconSource: "icons/reset-light.svg"; tip: "Újraindítás"; onClicked: sddm.reboot() }
        IconButton { visible: sddm.canPowerOff; iconSource: "icons/power-light.svg"; tip: "Leállítás"; dangerHover: true; onClicked: sddm.powerOff() }
    }

    // bal felül: logó és a gép neve, halványan
    Row {
        anchors { left: parent.left; top: parent.top; leftMargin: 32 * root.u; topMargin: 28 * root.u }
        spacing: 10 * root.u
        opacity: 0.85
        Image { source: "icons/logo.svg"; width: 26 * root.u; height: width; sourceSize.width: 128; sourceSize.height: 128 }
        Text { anchors.verticalCenter: parent.verticalCenter; text: sddm.hostName; color: root.inkDim; font.family: root.fontFamily; font.weight: Font.DemiBold; font.pixelSize: 12.5 * root.u }
    }

    Component.onCompleted: password.forceActiveFocus()
}
