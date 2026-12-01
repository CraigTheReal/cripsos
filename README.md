# CripsOS

Saját, játékra hangolt Linux disztribúció **Arch Linux** alapon, Windows-szerű asztallal,
a RyneX menü dizájnjára épülő egyedi kinézettel (majdnem fekete panelek, fehér kiemelés,
zöld `#16fdad` jelzőszín).

![Bejelentkezés](docs/bejelentkezes.jpg)

## Mi van benne?

| | |
|---|---|
| **Alap** | Arch Linux (rolling), `linux-zen` kernel (+ `linux` tartaléknak), btrfs + automatikus pillanatképek, zram swap |
| **Asztal** | KDE Plasma, Windows-szerű elrendezés: teljes szélességű tálca alul, Start menü, ikonok az asztalon, ablakgombok jobb felül. A CripsOS Centerben átváltható Windows 10 (balra) és Windows 11 (középre igazított) tálcára |
| **Kinézet** | saját színséma, bejelentkező képernyő (SDDM), betöltőképernyő, indulóképernyő (Plymouth), GRUB téma, háttérkép, Konsole és MangoHud téma |
| **Játék** | Steam, Lutris, Heroic, ProtonUp-Qt, Wine, GameMode, MangoHud, Gamescope, 32 bites driverek |
| **Driverek** | AMD és Intel: Mesa (nyílt). NVIDIA: a telepítő felismeri a kártyát és felteszi a zárt drivert (GTX 16xx / RTX és újabb), régebbinél a nyílt nouveau + NVK megy |
| **Emulátorok** | RetroArch (NES, SNES, Mega Drive, GBA, PS1, N64, Dreamcast magokkal), Dolphin, PPSSPP, mGBA, PCSX2, melonDS |
| **Iroda és média** | Firefox, LibreOffice (magyarul), VLC, Elisa, GIMP, Okular |
| **Fejlesztés** | Code – OSS, Git, GitHub CLI, Docker, Node.js, Python |
| **CripsOS Center** | saját vezérlőközpont a menüd stílusában: rendszerinfó, alkalmazás-telepítő, driverek, frissítés, pillanatképek, játékbeállítások, gyorsbillentyűk. Kezelés: **Q/E** fülek, **↑↓** navigáció, **←→** érték, **Enter** |
| **Nyelv** | magyar felület, magyar billentyűzet, Europe/Budapest |

![CripsOS Center – Alkalmazások](docs/center-alkalmazasok.jpg)
![CripsOS Center – Játék](docs/center-jatek.jpg)

## Az ISO letöltése

Az ISO-t a GitHub automatikusan elkészíti:

1. **Actions** fül → **CripsOS ISO** → a legutóbbi zöld futás.
2. Lent az **Artifacts** résznél: **cripsos-iso** → letöltés (zip, benne az `.iso` és a `.sha256`).

Új buildet kézzel is indíthatsz: **Actions → CripsOS ISO → Run workflow**.
Automatikusan is lefut, ha a `profile/`, `packages/`, `branding/` mappában vagy a `build.sh`-ban
változtatsz, és havonta egyszer friss csomagokkal.

> Privát tárolónál a GitHub havonta kb. 2000 perc ingyenes build-időt ad; egy ISO build
> 30–60 perc. Az elkészült ISO 30 napig tölthető le.

## Telepítés

1. Írd ki az ISO-t pendrive-ra: **[Ventoy](https://www.ventoy.net)** (csak rámásolod az ISO-t),
   **Rufus** (Windows, "DD mód") vagy **balenaEtcher**.
2. Indítsd a gépet a pendrive-ról (Boot menü: általában F12, F11, F8 vagy Esc).
   Ha fekete képernyőt kapsz, válaszd a **biztonságos grafika** menüpontot.
3. Elindul a live CripsOS. Kipróbálhatod, majd az asztalon: **CripsOS telepítése**.
4. A telepítő megkérdezi: lemez (**teljesen törlődik**), gépnév, név, felhasználónév, jelszó.
   A telepítéshez **internet kell** (kb. 4–6 GB letöltés), mert mindig a legfrissebb csomagok
   kerülnek fel.
5. Újraindítás után az első indításkor a háttérben még települnek a Flathub alkalmazások
   (Heroic, ProtonUp-Qt, PCSX2, melonDS).

Kettős indítás Windowsszal: a telepítő most az egész lemezt használja. Ha Windows mellé
telepítenéd, tegyél be egy külön lemezt a CripsOS-nek – a GRUB menüben a Windows is
megjelenik (os-prober).

## Saját build a gépeden

Arch Linuxon:

```bash
sudo ./build.sh
```

Bármilyen Linuxon Dockerrel:

```bash
docker run --rm --privileged -v "$PWD":/src -w /src archlinux:latest ./build.sh
```

Az eredmény az `out/` mappába kerül.

## Mit hol módosíts?

| Mit | Hol |
|---|---|
| Programok | `packages/*.list` (lásd [packages/README.md](packages/README.md)) |
| Flathub programok | `packages/flatpak.list` |
| Alkalmazás-katalógus a Centerben | `profile/airootfs/usr/share/cripsos/center/catalog.json` |
| Színek | `profile/airootfs/usr/share/color-schemes/CripsOS.colors`, `profile/airootfs/etc/xdg/kdeglobals` |
| Tálca / asztal elrendezés | `profile/airootfs/usr/share/plasma/look-and-feel/org.cripsos.desktop/contents/layouts/` |
| Bejelentkező képernyő | `profile/airootfs/usr/share/sddm/themes/cripsos/Main.qml` |
| CripsOS Center | `profile/airootfs/usr/share/cripsos/center/` (`index.html`, `style.css`, `app.js`, `center.py`) |
| Telepítő | `profile/airootfs/usr/local/bin/cripsos-install` |
| Logó, háttérkép (forrás) | `branding/*.svg` |
| Betűtípus (pl. Gilroy) | `branding/fonts/` (lásd [branding/fonts/README.md](branding/fonts/README.md)) |

## Felépítés

```
build.sh                     ISO build (csomaglisták ellenőrzése + mkarchiso)
packages/                    csomaglisták
branding/                    logó és háttérkép forrás (SVG), opcionális betűtípus
profile/                     archiso profil (az Arch "releng" profiljára épül)
  profiledef.sh, pacman.conf   ISO beállítások, multilib bekapcsolva
  syslinux/ efiboot/ grub/     a pendrive indítómenüje
  airootfs/                    minden, ami a rendszerbe kerül:
    usr/share/cripsos/center/    CripsOS Center
    usr/local/bin/cripsos-*      telepítő, GPU-felismerés, Center segéd, első indítás
    usr/share/sddm|plymouth|grub/themes/cripsos   bejelentkezés, indulás, rendszerbetöltő
    usr/share/plasma/look-and-feel/org.cripsos.desktop   asztal elrendezés + betöltőképernyő
.github/workflows/build-iso.yml   automatikus ISO build
```

## Jó tudni

- A CripsOS az **Arch Linux** tárolóit használja, a frissítések onnan jönnek
  (CripsOS Center → Frissítés, vagy `sudo pacman -Syu`).
- Frissítés előtt a rendszer automatikusan pillanatképet készít (snap-pac); ha valami elromlik,
  a GRUB **CripsOS snapshots** menüjéből egy korábbi állapot indítható.
- Steamben a Windowsos játékokhoz: **Beállítások → Kompatibilitás → Steam Play minden címhez**.
  Hasznos indítási opció: `gamemoderun mangohud %command%`.
- A SteamOS Valve-féle csomagjai a Steam Deck hardverére készültek, ezért a CripsOS ugyanazokat
  a nyílt komponenseket használja (Proton, Gamescope, Mesa), de egy rendes asztali rendszerben.
