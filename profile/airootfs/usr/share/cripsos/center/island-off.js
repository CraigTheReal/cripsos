// CripsOS: Dynamic Island kikapcsolása – a szigetet tartalmazó panel törlése.
var ps = panels();
for (var i = 0; i < ps.length; i++) {
    if (ps[i].widgets("org.cripsos.island").length > 0) ps[i].remove();
}
