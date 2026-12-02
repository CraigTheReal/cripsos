# CripsOS

Saját, játékra hangolt Linux disztribúció **Arch Linux** alapon.

- **Az asztal Windows-szerű:** teljes szélességű tálca középre igazított Start menüvel és programokkal
  (Windows 11), Windows-stílusú címsor és ablakgombok (a bezárás pirosra vált), Windows-szerű
  Fluent ikonok és kurzor, ikonok az asztalon, Win+E / Win+L / Win+D / Alt+Tab.
- **Minden más felület a saját CSS-stílusra épül** (majdnem fekete, áttetsző panelek, fehér kiemelés,
  zöld `#16fdad` jelzőszín), felső menüsáv nélkül: CripsOS Center, grafikus telepítő,
  bejelentkező képernyő, betöltő- és indulóképernyő.

![Bejelentkezés](docs/bejelentkezes.jpg)

![Asztal – látványterv](docs/asztal-latvanyterv.jpg)

> Az asztalról ez **látványterv** (a valódi a lefordított rendszerben látható); a gyorsbeállítások
> panel és a többi felület képe a valódi felületről készült, minta adatokkal.

**A tálca:** bal szélen a CripsOS logó (Start menü) és a keresés, középen a programok, jobb oldalt
a tálcaikonok, a **gyorsbeállítások** (Wi-Fi, Bluetooth, repülő mód, éjszakai fény, teljesítmény mód,
képernyőkép, fényerő, hangerő, akku, zárolás, beállítások, kikapcsolás), az óra és az „Asztal megjelenítése”.

## Mi van benne?

| | |
|---|---|
| **Alap** | Arch Linux (rolling), `linux-zen` kernel (+ `linux` tartaléknak), btrfs + automatikus pillanatképek, zram swap |
| **Asztal** | KDE Plasma Windows 11-szerű elrendezéssel; a CripsOS Centerben átváltható Windows 10-es (balra igazított) tálcára |
| **Kinézet** | saját színséma, Windows-szerű címsor (Aurorae), Fluent ikonok és kurzor, bejelentkező képernyő (SDDM), betöltőképernyő, indulóképernyő (Plymouth), GRUB téma, háttérkép, Konsole és MangoHud téma |
| **Játék** | Steam, Lutris, Heroic, ProtonUp-Qt, Wine, GameMode, MangoHud, Gamescope, 32 bites driverek |
| **Driverek** | AMD és Intel: Mesa (nyílt). NVIDIA: a telepítő felismeri a kártyát és felteszi a zárt drivert (GTX 16xx / RTX és újabb), régebbinél a nyílt nouveau + NVK megy |
| **Emulátorok** | RetroArch (NES, SNES, Mega Drive, GBA, PS1, N64, Dreamcast magokkal), Dolphin, PPSSPP, mGBA, PCSX2, melonDS |
| **Iroda és média** | Firefox, LibreOffice (magyarul), VLC, Elisa, GIMP, Okular |
| **Fejlesztés** | Code – OSS, Git, GitHub CLI, Docker, Node.js, Python |
| **Gyorsbeállítások** | saját tálca-panel (`org.cripsos.quicksettings`), a Windows gyorsbeállításai mintájára |
| **CripsOS Center** | saját vezérlőközpont (a Windows Gépház mintájára: bal oldalt navigáció, áttetsző háttér): rendszerinfó, alkalmazás-telepítő, driverek, frissítés, pillanatképek, játékbeállítások, tálca stílusa, gyorsbillentyűk |
| **Telepítő** | grafikus, a Windows telepítőhöz hasonló lépésekkel: hálózat → lemez → fiók → összegzés → telepítés |
| **Nyelv** | magyar felület, magyar billentyűzet, Europe/Budapest |

![CripsOS Center – Kezdőlap](docs/center-kezdolap.jpg)
![CripsOS Center – Alkalmazások](docs/center-alkalmazasok.jpg)
![Telepítő](docs/telepito.jpg)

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
   (Jobb klikk az ikonon → szöveges telepítő is elérhető, ha a grafikus nem indulna.)
4. A telepítő végigvezet: hálózat, lemez (**teljesen törlődik**), név, felhasználónév, jelszó, gépnév.
   A telepítéshez **internet kell** (kb. 4–6 GB letöltés), mert mindig a legfrissebb csomagok
   kerülnek fel.
5. Újraindítás után az első indításkor a háttérben még települnek a Flathub alkalmazások
   (Heroic, ProtonUp-Qt, PCSX2, melonDS).

**Nincs pendrive?** Windowsból is előkészíthető a telepítés (kockázatosabb):
lásd [windows/README.md](windows/README.md).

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
| Közös stílus (Center + telepítő) | `profile/airootfs/usr/share/cripsos/center/style.css` |
| CripsOS Center | `profile/airootfs/usr/share/cripsos/center/` (`index.html`, `app.js`, `center.py`) |
| Telepítő | felület: `center/installer.html` + `installer.js`; a munka: `profile/airootfs/usr/local/bin/cripsos-install` |
| Ablakcímsor és gombok | `profile/airootfs/usr/share/aurorae/themes/CripsOS/` |
| Ikonok | Fluent (a build tölti le, `build.sh` → `FLUENT_REV`) |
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
