// CripsOS SDDM téma – a RyneX menü dizájnjára építve
// (majdnem fekete panelek, fehér kiemelés, zöld csak jelzésre)
import QtQuick

Rectangle {
    id: root
    width: 1920
    height: 1080
    color: "#0b0b0b"

    // --- méretezés: 1080p-re tervezve, mint az eredeti menü ---
    readonly property real u: height / 1080
    readonly property string fontFamily: (typeof config !== "undefined" && config.font) ? config.font : "Inter"
    readonly property color accent: (typeof config !== "undefined" && config.accent) ? config.accent : "#16fdad"

    // paletta
    readonly property color bgPanel: "#f0141414"
    readonly property color bgHead: "#e60f0f0f"
    readonly property color bgSlot: "#0b0b0b"
    readonly property color bgSlotHi: "#121212"
    readonly property color line: "#0fffffff"
    readonly property color lineHi: "#59ffffff"
    readonly property color ink: "#f2f2f2"
    readonly property color inkDim: "#80ffffff"
    readonly property color inkFaint: "#4dffffff"
    readonly property color darkInk: "#111111"
    readonly property color danger: "#ff4848"

    property int userIndex: userModel.lastIndex >= 0 ? userModel.lastIndex : 0
    property int sessionIndex: sessionModel.lastIndex >= 0 ? sessionModel.lastIndex : 0
    property string currentUser: userList.currentItem ? userList.currentItem.userName : userModel.lastUser
    property bool busy: false
    property string errorText: ""

    function doLogin() {
        if (busy) return
        busy = true
        errorText = ""
        sddm.login(root.currentUser, password.text, root.sessionIndex)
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
        function onLoginSucceeded() {
            root.busy = false
        }
    }

    // ---------- háttér ----------
    Image {
        anchors.fill: parent
        source: (typeof config !== "undefined" && config.background) ? config.background : "background.png"
        fillMode: Image.PreserveAspectCrop
        asynchronous: true
    }
    Rectangle { anchors.fill: parent; color: "#59000000" }

    // ---------- újrahasznosított elemek ----------
    component Chip: Rectangle {
        id: chip
        property alias text: label.text
        property string iconSource: ""
        property bool accentStyle: false
        property bool closeStyle: false
        property bool clickable: false
        property bool square: false
        signal clicked()

        height: 40 * root.u
        width: square ? height : row.implicitWidth + 28 * root.u
        radius: 6 * root.u
        color: accentStyle ? (ma.containsMouse ? "#ffffff" : root.ink)
             : closeStyle && ma.containsMouse ? "#52ff4848"
             : clickable && ma.containsMouse ? "#262626" : root.bgPanel
        border.width: accentStyle ? 0 : 1
        border.color: root.line
        Behavior on color { ColorAnimation { duration: 140 } }

        Row {
            id: row
            anchors.centerIn: parent
            spacing: 9 * root.u
            Image {
                visible: chip.iconSource !== ""
                source: chip.iconSource
                width: 14 * root.u; height: width
                sourceSize.width: 48; sourceSize.height: 48
                anchors.verticalCenter: parent.verticalCenter
            }
            Text {
                id: label
                visible: text !== ""
                anchors.verticalCenter: parent.verticalCenter
                font.family: root.fontFamily
                font.weight: Font.Bold
                font.pixelSize: 11.5 * root.u
                font.letterSpacing: 0.04 * 11.5 * root.u
                font.capitalization: Font.AllUppercase
                color: chip.accentStyle ? root.darkInk
                     : chip.closeStyle ? (ma.containsMouse ? "#ffffff" : "#ffb0b0") : root.ink
            }
        }
        MouseArea {
            id: ma
            anchors.fill: parent
            hoverEnabled: true
            enabled: chip.clickable
            cursorShape: chip.clickable ? Qt.PointingHandCursor : Qt.ArrowCursor
            onClicked: chip.clicked()
        }
    }

    component Kbd: Rectangle {
        property alias text: t.text
        width: t.implicitWidth + 14 * root.u
        height: t.implicitHeight + 6 * root.u
        radius: 4 * root.u
        color: root.bgPanel
        border.width: 1
        border.color: "#26ffffff"
        Text {
            id: t
            anchors.centerIn: parent
            font.family: "JetBrains Mono"
            font.pixelSize: 10 * root.u
            font.bold: true
            color: "#ffffff"
        }
    }

    // ---------- felső sáv ----------
    Item {
        id: top
        anchors { top: parent.top; left: parent.left; right: parent.right; topMargin: 24 * root.u; leftMargin: 38 * root.u; rightMargin: 38 * root.u }
        height: 40 * root.u

        // márka
        Rectangle {
            anchors.left: parent.left
            height: parent.height
            width: brandRow.implicitWidth + 20 * root.u
            radius: 6 * root.u
            color: root.bgPanel
            border.width: 1; border.color: root.line
            Row {
                id: brandRow
                anchors { left: parent.left; leftMargin: 6 * root.u; verticalCenter: parent.verticalCenter }
                spacing: 9 * root.u
                Image {
                    source: "icons/logo.svg"
                    width: 28 * root.u; height: width
                    sourceSize.width: 128; sourceSize.height: 128
                }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    text: "CRIPSOS"
                    font.family: root.fontFamily
                    font.weight: Font.Bold
                    font.pixelSize: 12 * root.u
                    font.letterSpacing: 0.08 * 12 * root.u
                    color: root.ink
                }
            }
        }

        // óra középen
        Row {
            anchors.centerIn: parent
            spacing: 6 * root.u
            Chip { id: clockChip; text: Qt.formatTime(new Date(), "HH:mm") }
            Chip { id: dateChip; text: Qt.formatDate(new Date(), "yyyy. MMMM d., dddd") }
            Timer {
                interval: 1000; running: true; repeat: true
                onTriggered: {
                    var d = new Date()
                    clockChip.text = Qt.formatTime(d, "HH:mm")
                    dateChip.text = Qt.formatDate(d, "yyyy. MMMM d., dddd")
                }
            }
        }

        // jobb: munkamenet + energia
        Row {
            anchors.right: parent.right
            height: parent.height
            spacing: 8 * root.u

            // ‹ munkamenet ›
            Rectangle {
                height: parent.height
                width: 250 * root.u
                radius: 6 * root.u
                color: root.bgPanel
                border.width: 1; border.color: root.line
                Row {
                    anchors.fill: parent
                    anchors.margins: 4 * root.u
                    Rectangle {
                        width: 30 * root.u; height: parent.height; radius: 4 * root.u
                        color: prevMa.containsMouse ? "#14ffffff" : "transparent"
                        Text { anchors.centerIn: parent; text: "‹"; color: prevMa.containsMouse ? "#fff" : root.inkDim; font.pixelSize: 15 * root.u; font.bold: true }
                        MouseArea { id: prevMa; anchors.fill: parent; hoverEnabled: true; onClicked: root.stepSession(-1) }
                    }
                    Item {
                        width: parent.width - 60 * root.u; height: parent.height
                        Row {
                            anchors.centerIn: parent
                            spacing: 8 * root.u
                            Image { source: "icons/layers-dim.svg"; width: 14 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48; anchors.verticalCenter: parent.verticalCenter }
                            Text {
                                id: sessionName
                                anchors.verticalCenter: parent.verticalCenter
                                width: Math.min(implicitWidth, 160 * root.u)
                                elide: Text.ElideRight
                                font.family: root.fontFamily
                                font.weight: Font.ExtraBold
                                font.pixelSize: 10 * root.u
                                font.letterSpacing: 0.06 * 10 * root.u
                                font.capitalization: Font.AllUppercase
                                color: root.ink
                                text: sessionRepeater.count > root.sessionIndex && sessionRepeater.itemAt(root.sessionIndex)
                                      ? sessionRepeater.itemAt(root.sessionIndex).sName : "Plasma"
                            }
                        }
                    }
                    Rectangle {
                        width: 30 * root.u; height: parent.height; radius: 4 * root.u
                        color: nextMa.containsMouse ? "#14ffffff" : "transparent"
                        Text { anchors.centerIn: parent; text: "›"; color: nextMa.containsMouse ? "#fff" : root.inkDim; font.pixelSize: 15 * root.u; font.bold: true }
                        MouseArea { id: nextMa; anchors.fill: parent; hoverEnabled: true; onClicked: root.stepSession(1) }
                    }
                }
                // a munkamenetek nevei (rejtve, csak az adat miatt)
                Repeater {
                    id: sessionRepeater
                    model: sessionModel
                    delegate: Item { property string sName: model.name; visible: false }
                }
            }

            Chip { visible: sddm.canSuspend; clickable: true; iconSource: "icons/moon-light.svg"; text: "Alvó"; onClicked: sddm.suspend() }
            Chip { visible: sddm.canReboot; clickable: true; iconSource: "icons/reset-light.svg"; text: "Újraindítás"; onClicked: sddm.reboot() }
            Chip { visible: sddm.canPowerOff; clickable: true; closeStyle: true; iconSource: "icons/power-red.svg"; text: "Kikapcsolás"; onClicked: sddm.powerOff() }
        }
    }

    // ---------- bejelentkezés panel ----------
    Rectangle {
        id: panel
        x: 38 * root.u
        y: 80 * root.u
        width: 460 * root.u
        height: col.implicitHeight + 12 * root.u
        radius: 6 * root.u
        color: root.bgPanel
        border.width: 1; border.color: root.line
        clip: true

        SequentialAnimation {
            id: shake
            NumberAnimation { target: panel; property: "x"; to: 38 * root.u + 8 * root.u; duration: 50 }
            NumberAnimation { target: panel; property: "x"; to: 38 * root.u - 8 * root.u; duration: 70 }
            NumberAnimation { target: panel; property: "x"; to: 38 * root.u + 4 * root.u; duration: 60 }
            NumberAnimation { target: panel; property: "x"; to: 38 * root.u; duration: 50 }
        }

        Column {
            id: col
            width: parent.width

            // fejléc
            Rectangle {
                width: parent.width
                height: 50 * root.u
                color: root.bgHead
                radius: 6 * root.u
                Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 6 * root.u; color: root.bgHead }
                Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: root.line }
                Row {
                    anchors { left: parent.left; leftMargin: 12 * root.u; verticalCenter: parent.verticalCenter }
                    spacing: 10 * root.u
                    Rectangle {
                        width: 30 * root.u; height: width; radius: 5 * root.u; color: root.ink
                        Image { anchors.centerIn: parent; source: "icons/lock-dark.svg"; width: 15 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48 }
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 1 * root.u
                        Text { text: "BEJELENTKEZÉS"; color: root.ink; font.family: root.fontFamily; font.weight: Font.ExtraBold; font.pixelSize: 11.5 * root.u; font.letterSpacing: 0.1 * 11.5 * root.u }
                        Text { text: "Válassz felhasználót, és add meg a jelszavad"; color: root.inkFaint; font.family: root.fontFamily; font.pixelSize: 9 * root.u }
                    }
                }
            }

            Item { width: 1; height: 12 * root.u }

            // felhasználók
            Text {
                x: 14 * root.u
                text: "FELHASZNÁLÓK"
                color: root.inkDim
                font.family: root.fontFamily; font.weight: Font.ExtraBold
                font.pixelSize: 9.5 * root.u; font.letterSpacing: 0.1 * 9.5 * root.u
            }
            Item { width: 1; height: 7 * root.u }

            ListView {
                id: userList
                x: 12 * root.u
                width: parent.width - 24 * root.u
                height: Math.min(count, 4) * 51 * root.u
                spacing: 5 * root.u
                clip: true
                interactive: count > 4
                model: userModel
                currentIndex: root.userIndex
                onCurrentIndexChanged: root.userIndex = currentIndex
                delegate: Rectangle {
                    id: navitem
                    property string userName: model.name
                    readonly property bool current: ListView.isCurrentItem
                    width: userList.width
                    height: 46 * root.u
                    radius: 5 * root.u
                    color: current ? root.ink : (uma.containsMouse ? root.bgSlotHi : root.bgSlot)
                    border.width: current ? 0 : 1
                    border.color: uma.containsMouse ? root.lineHi : root.line
                    Behavior on color { ColorAnimation { duration: 120 } }
                    Row {
                        anchors { left: parent.left; leftMargin: 11 * root.u; verticalCenter: parent.verticalCenter }
                        spacing: 11 * root.u
                        Rectangle {
                            width: 28 * root.u; height: width; radius: 5 * root.u
                            color: navitem.current ? root.darkInk : "#14ffffff"
                            clip: true
                            Image {
                                id: face
                                anchors.fill: parent
                                source: model.icon ? model.icon : ""
                                fillMode: Image.PreserveAspectCrop
                                visible: status === Image.Ready
                            }
                            Image {
                                anchors.centerIn: parent
                                visible: face.status !== Image.Ready
                                source: navitem.current ? "icons/user-light.svg" : "icons/user-dim.svg"
                                width: 14 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48
                            }
                        }
                        Column {
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 1 * root.u
                            Text {
                                text: model.realName ? model.realName : model.name
                                color: navitem.current ? root.darkInk : root.ink
                                font.family: root.fontFamily; font.weight: Font.Bold; font.pixelSize: 12 * root.u
                            }
                            Text {
                                text: model.name
                                color: navitem.current ? "#99000000" : root.inkFaint
                                font.family: root.fontFamily; font.pixelSize: 9.5 * root.u
                            }
                        }
                    }
                    MouseArea {
                        id: uma
                        anchors.fill: parent
                        hoverEnabled: true
                        onClicked: { userList.currentIndex = index; password.forceActiveFocus() }
                    }
                }
            }

            Item { width: 1; height: 16 * root.u }
            Text {
                x: 14 * root.u
                text: "JELSZÓ"
                color: root.inkDim
                font.family: root.fontFamily; font.weight: Font.ExtraBold
                font.pixelSize: 9.5 * root.u; font.letterSpacing: 0.1 * 9.5 * root.u
            }
            Item { width: 1; height: 7 * root.u }

            // jelszó mező (a menü keresőmezőjének stílusában)
            Row {
                x: 12 * root.u
                spacing: 6 * root.u
                Rectangle {
                    width: panel.width - 24 * root.u - 6 * root.u - loginBtn.width
                    height: 38 * root.u
                    radius: 5 * root.u
                    color: root.bgSlot
                    border.width: 1
                    border.color: password.activeFocus ? root.lineHi : root.line
                    Behavior on border.color { ColorAnimation { duration: 140 } }
                    Row {
                        anchors { fill: parent; leftMargin: 11 * root.u; rightMargin: 11 * root.u }
                        spacing: 8 * root.u
                        Image {
                            anchors.verticalCenter: parent.verticalCenter
                            source: password.activeFocus ? "icons/lock-light.svg" : "icons/lock-dim.svg"
                            width: 14 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48
                        }
                        Item {
                            width: parent.width - 22 * root.u
                            height: parent.height
                            TextInput {
                                id: password
                                anchors.fill: parent
                                verticalAlignment: TextInput.AlignVCenter
                                echoMode: TextInput.Password
                                passwordCharacter: "●"
                                color: "#ffffff"
                                selectionColor: root.ink
                                selectedTextColor: root.darkInk
                                font.family: root.fontFamily
                                font.pixelSize: 12 * root.u
                                font.letterSpacing: 2 * root.u
                                clip: true
                                focus: true
                                enabled: !root.busy
                                onAccepted: root.doLogin()
                                Keys.onUpPressed: userList.decrementCurrentIndex()
                                Keys.onDownPressed: userList.incrementCurrentIndex()
                                Keys.onPressed: function (event) {
                                    if (event.key === Qt.Key_F10) { root.stepSession(1); event.accepted = true }
                                }
                            }
                            Text {
                                anchors.verticalCenter: parent.verticalCenter
                                visible: password.text.length === 0
                                text: "Jelszó…"
                                color: root.inkFaint
                                font.family: root.fontFamily
                                font.pixelSize: 11.5 * root.u
                            }
                        }
                    }
                }
                Rectangle {
                    id: loginBtn
                    width: loginRow.implicitWidth + 28 * root.u
                    height: 38 * root.u
                    radius: 5 * root.u
                    color: lma.containsMouse ? "#ffffff" : root.ink
                    scale: lma.pressed ? 0.98 : 1
                    Row {
                        id: loginRow
                        anchors.centerIn: parent
                        spacing: 7 * root.u
                        Image { anchors.verticalCenter: parent.verticalCenter; source: "icons/exit-dark.svg"; width: 14 * root.u; height: width; sourceSize.width: 48; sourceSize.height: 48; rotation: 180 }
                        Text {
                            anchors.verticalCenter: parent.verticalCenter
                            text: root.busy ? "…" : "BELÉPÉS"
                            color: root.darkInk
                            font.family: root.fontFamily; font.weight: Font.Bold
                            font.pixelSize: 11.5 * root.u; font.letterSpacing: 0.04 * 11.5 * root.u
                        }
                    }
                    MouseArea { id: lma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: root.doLogin() }
                }
            }

            // hibaüzenet
            Item { width: 1; height: root.errorText !== "" ? 10 * root.u : 0 }
            Rectangle {
                visible: root.errorText !== ""
                x: 12 * root.u
                width: panel.width - 24 * root.u
                height: visible ? errTxt.implicitHeight + 20 * root.u : 0
                radius: 5 * root.u
                color: "#1fff4848"
                border.width: 1; border.color: "#59ff4848"
                Row {
                    anchors { left: parent.left; leftMargin: 12 * root.u; verticalCenter: parent.verticalCenter }
                    spacing: 9 * root.u
                    Rectangle { width: 8 * root.u; height: width; radius: width / 2; color: root.danger; anchors.verticalCenter: parent.verticalCenter }
                    Text { id: errTxt; text: root.errorText; color: "#ffd0d0"; font.family: root.fontFamily; font.weight: Font.Bold; font.pixelSize: 11 * root.u }
                }
            }
            Item { width: 1; height: 8 * root.u }
        }
    }

    // ---------- alsó sávok ----------
    Row {
        anchors { left: parent.left; bottom: parent.bottom; leftMargin: 38 * root.u; bottomMargin: 24 * root.u }
        spacing: 6 * root.u
        Chip { height: 36 * root.u; iconSource: "icons/server-dim.svg"; text: sddm.hostName }
        Chip { height: 36 * root.u; iconSource: "icons/keyboard-dim.svg"; text: keyboard && keyboard.layouts.length > 0 ? keyboard.layouts[keyboard.currentLayout].shortName : "hu" }
    }

    Row {
        anchors { right: parent.right; bottom: parent.bottom; rightMargin: 38 * root.u; bottomMargin: 30 * root.u }
        spacing: 18 * root.u
        Repeater {
            model: [["ENTER", "Belépés"], ["↑↓", "Felhasználó"], ["F10", "Munkamenet"]]
            delegate: Row {
                spacing: 7 * root.u
                Kbd { text: modelData[0]; anchors.verticalCenter: parent.verticalCenter }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    text: modelData[1].toUpperCase()
                    color: "#b3ffffff"
                    font.family: root.fontFamily; font.weight: Font.Bold
                    font.pixelSize: 10.5 * root.u; font.letterSpacing: 0.04 * 10.5 * root.u
                }
            }
        }
    }

    Component.onCompleted: password.forceActiveFocus()
}
