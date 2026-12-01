# Csomaglisták

A `build.sh` ezekből rakja össze a `profile/packages.x86_64` fájlt.

| Fájl | Hova kerül | Ha egy csomag hiányzik a tárolóból |
|---|---|---|
| `base.list` | live ISO + telepített rendszer | a build **leáll** |
| `desktop.list` | live ISO + telepített rendszer | figyelmeztetés, kimarad |
| `live.list` | csak a live ISO | a build **leáll** |
| `installed.list` | csak a telepített rendszer (pacstrap) | figyelmeztetés, kimarad |
| `drivers.list` | live ISO + telepített rendszer | figyelmeztetés, kimarad |
| `gaming.list`, `emulators.list`, `office.list`, `dev.list` | csak a telepített rendszer | figyelmeztetés, kimarad |
| `flatpak.list` | első indításkor települ Flathubról | – |

Soronként egy csomagnév, a `#` utáni rész megjegyzés.

A live ISO szándékosan karcsú (asztal + driverek): a játékokat, emulátorokat, irodai és fejlesztői programokat a telepítő tölti le, így az ISO kisebb, és mindig a legfrissebb csomagok kerülnek a gépre.
