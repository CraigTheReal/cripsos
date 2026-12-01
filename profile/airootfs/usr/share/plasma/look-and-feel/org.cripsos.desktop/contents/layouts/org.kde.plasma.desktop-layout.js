// CripsOS alap asztal-elrendezés – Windows-szerű:
// teljes szélességű tálca alul, Start bal oldalt, programok mellette,
// tálcaikonok + óra/dátum jobbra, a sarokban "Asztal megjelenítése".
var WALLPAPER = "file:///usr/share/wallpapers/CripsOS/contents/images/3840x2160.png";

var panel = new Panel;
panel.location = "bottom";
panel.height = 2 * Math.floor(gridUnit * 2.4 / 2);
panel.floating = false;
panel.lengthMode = "fill";
panel.hiding = "none";

// Start menü (Windows gomb / Meta billentyű)
var kickoff = panel.addWidget("org.kde.plasma.kickoff");
kickoff.currentConfigGroup = ["Shortcuts"];
kickoff.writeConfig("global", "Alt+F1");
kickoff.currentConfigGroup = ["General"];
kickoff.writeConfig("icon", "cripsos");
kickoff.writeConfig("favoritesDisplay", 0);       // kedvencek rácsban, mint a Start
kickoff.writeConfig("applicationsDisplay", 1);    // programok listában
kickoff.writeConfig("showActionButtonCaptions", true);

// Keresés gomb (KRunner), mint a Windows keresőmező
panel.addWidget("org.kde.milou");

// Rögzített és futó programok (ikonok, csoportosítva – mint a Windows tálca)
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
tasks.writeConfig("showOnlyCurrentDesktop", false);
tasks.writeConfig("indicateAudioStreams", true);

panel.addWidget("org.kde.plasma.marginsseparator");

// Rendszertálca, óra dátummal (két sorban, mint Windowsban), Asztal megjelenítése
panel.addWidget("org.kde.plasma.systemtray");
var clock = panel.addWidget("org.kde.plasma.digitalclock");
clock.currentConfigGroup = ["Appearance"];
clock.writeConfig("showDate", true);
clock.writeConfig("dateDisplayFormat", "BelowTime");
clock.writeConfig("dateFormat", "shortDate");
clock.writeConfig("use24hFormat", 2);
panel.addWidget("org.kde.plasma.showdesktop");

// Asztal: háttérkép + ikonok az asztalon (mappanézet)
var all = desktops();
for (var i = 0; i < all.length; i++) {
    var d = all[i];
    d.wallpaperPlugin = "org.kde.image";
    d.currentConfigGroup = ["Wallpaper", "org.kde.image", "General"];
    d.writeConfig("Image", WALLPAPER);
    d.currentConfigGroup = ["General"];
    d.writeConfig("arrangement", 1);      // oszlopokba rendezve, balról, mint Windowsban
    d.writeConfig("alignment", 0);
    d.writeConfig("iconSize", 3);
}
