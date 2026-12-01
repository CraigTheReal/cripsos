// CripsOS alap asztal-elrendezés – Windows-szerű:
// teljes szélességű tálca alul, bal szélen a CripsOS logó (Start menü),
// középen a programok, jobb oldalt a tálcaikonok, a gyorsbeállítások
// (Wi-Fi, Bluetooth, hangerő, fényerő…), az óra és az "Asztal megjelenítése".
var WALLPAPER = "file:///usr/share/wallpapers/CripsOS/contents/images/3840x2160.png";

var panel = new Panel;
panel.location = "bottom";
panel.height = 2 * Math.floor(gridUnit * 2.4 / 2);
panel.floating = false;
panel.lengthMode = "fill";
panel.hiding = "none";

// bal szélen: CripsOS logó = Start menü
var kickoff = panel.addWidget("org.kde.plasma.kickoff");
kickoff.currentConfigGroup = ["Shortcuts"];
kickoff.writeConfig("global", "Alt+F1");
kickoff.currentConfigGroup = ["General"];
kickoff.writeConfig("icon", "cripsos");
kickoff.writeConfig("favoritesDisplay", 0);
kickoff.writeConfig("applicationsDisplay", 1);
kickoff.writeConfig("showActionButtonCaptions", true);
panel.addWidget("org.kde.milou");
var spacerL = panel.addWidget("org.kde.plasma.panelspacer");
spacerL.currentConfigGroup = ["General"];
spacerL.writeConfig("expanding", true);
// programok (rögzített és futó)
var tasks = panel.addWidget("org.kde.plasma.icontasks");
tasks.currentConfigGroup = ["General"];
tasks.writeConfig("launchers", [
    "applications:org.kde.dolphin.desktop",
    "applications:firefox.desktop",
    "applications:steam.desktop",
    "applications:cripsos-center.desktop",
    "applications:org.kde.konsole.desktop"
]);
tasks.writeConfig("groupingStrategy", 1);
tasks.writeConfig("indicateAudioStreams", true);
tasks.writeConfig("fill", false);
var spacerR = panel.addWidget("org.kde.plasma.panelspacer");
spacerR.currentConfigGroup = ["General"];
spacerR.writeConfig("expanding", true);

// jobb oldal: tálcaikonok (a hálózat/hang/akku a gyorsbeállításokba költözik),
// gyorsbeállítások gomb, óra, asztal megjelenítése
var tray = panel.addWidget("org.kde.plasma.systemtray");
var trayId = tray.readConfig("SystrayContainmentId");
if (trayId) {
    var trayCont = desktopById(trayId);
    if (trayCont) {
        trayCont.currentConfigGroup = ["General"];
        trayCont.writeConfig("hiddenItems", [
            "org.kde.plasma.networkmanagement",
            "org.kde.plasma.volume",
            "org.kde.plasma.battery",
            "org.kde.plasma.brightness",
            "org.kde.plasma.bluetooth"
        ]);
    }
}
panel.addWidget("org.cripsos.quicksettings");
var clock = panel.addWidget("org.kde.plasma.digitalclock");
clock.currentConfigGroup = ["Appearance"];
clock.writeConfig("showDate", true);
clock.writeConfig("dateDisplayFormat", "BelowTime");
clock.writeConfig("dateFormat", "shortDate");
clock.writeConfig("use24hFormat", 2);
panel.addWidget("org.kde.plasma.showdesktop");

// asztal: háttérkép + ikonok az asztalon
var all = desktops();
for (var i = 0; i < all.length; i++) {
    var d = all[i];
    d.wallpaperPlugin = "org.kde.image";
    d.currentConfigGroup = ["Wallpaper", "org.kde.image", "General"];
    d.writeConfig("Image", WALLPAPER);
    d.currentConfigGroup = ["General"];
    d.writeConfig("arrangement", 1);
    d.writeConfig("alignment", 0);
    d.writeConfig("iconSize", 3);
}
