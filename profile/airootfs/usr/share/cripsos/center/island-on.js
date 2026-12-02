// CripsOS: Dynamic Island bekapcsolása – lebegő, tartalomhoz igazodó panel felül középen.
// A cripsos-island futtatja a plasmashell evaluateScript hívásával.
var ps = panels();
for (var i = 0; i < ps.length; i++) {
    if (ps[i].widgets("org.cripsos.island").length > 0) ps[i].remove();
}
var panel = new Panel;
panel.location = "top";
panel.alignment = "center";
panel.lengthMode = "fit";
panel.floating = true;
panel.hiding = "windowsgobelow"; // az ablakok alá is benyúlhatnak, nem foglal helyet
panel.height = 2 * Math.floor(gridUnit * 2 / 2);
panel.addWidget("org.cripsos.island");
