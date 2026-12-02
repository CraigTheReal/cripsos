# CripsOS

Saját, játékra hangolt Linux disztribúció **Arch Linux** alapon.

- **Az asztal Windows-szerű:** teljes szélességű tálca középre igazított Start menüvel és programokkal
  (Windows 11), Windows-stílusú címsor és ablakgombok (a bezárás pirosra vált), Windows-szerű
  Fluent ikonok és kurzor, ikonok az asztalon, Win+E / Win+L / Win+D / Alt+Tab.
- **Minden más felület a saját CSS-stílusra épül** (majdnem fekete panelek, éles sarkok, dőlt
  nagybetűs címek, fehér kiemelés, türkiz `#16fdad` jelzőszín): CripsOS Center, grafikus telepítő,
  bejelentkező képernyő, betöltő- és indulóképernyő, gyorsbeállítások.
- **Dynamic Island** (ki/be kapcsolható), **Konzol mód** (Steam Big Picture) és **Fejlesztői mód**
  (VS Code + Claude Code) egy kattintással.
- **Saját frissítési csatorna:** a CripsOS saját részei is a normál rendszerfrissítéssel frissülnek.

![Bejelentkezés](docs/bejelentkezes.jpg)

![Asztal – látványterv](docs/asztal-latvanyterv.jpg)

> A bejelentkezés, az asztal és a betöltőképernyő képe **látványterv** (a QML felületek mintájára;
> a valódi a lefordított rendszerben látható). A CripsOS Center és a telepítő képe a valódi
> felületről készült, minta adatokkal.

**A tálca:** bal szélen a CripsOS logó (Start menü) és a keresés, középen a programok, jobb oldalt
a tálcaikonok, a **gyorsbeállítások** (Wi-Fi, Bluetooth, repülő mód, éjszakai fény, teljesítmény mód,
képernyőkép, Dynamic Island, konzol mód, fejlesztői mód, fényerő, hangerő, akku, zárolás, beállítások,
kikapcsolás), az óra és az „Asztal megjelenítése”.

**Dynamic Island:** fekete sziget a képernyő tetején, középen. Alapból az órát mutatja; ha valami
szól (Spotify, Firefox, VLC…), kinyílik a borítóval, a címmel és türkiz hangszint-animációval,
kattintásra lenyíló vezérlővel. Ki/be: CripsOS Center → Asztal és megjelenés, a gyorsbeállítások
panel, vagy `cripsos-island on|off`.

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
| **Dynamic Island** | saját plasmoid (`org.cripsos.island`) lebegő felső panelen: óra, épp szóló zene vezérlőkkel |
| **Konzol mód** | Steam Big Picture teljes képernyőn (Gamescope, GameMode, teljesítmény profil); az asztalról vagy külön munkamenetként a bejelentkező képernyőről |
| **Fejlesztői mód** | VS Code + terminál Claude Code-dal a `~/Projektek` mappában; a Claude Code-ot első indításkor (rákérdezés után) feltelepíti |
| **CripsOS Center** | saját vezérlőközpont (a Windows Gépház mintájára: bal oldalt navigáció, áttetsző háttér): rendszerinfó, alkalmazás-telepítő, módok, driverek, frissítés, pillanatképek, játékbeállítások, tálca stílusa, Dynamic Island, gyorsbillentyűk |
| **Telepítő** | grafikus, a Windows telepítőhöz hasonló lépésekkel: hálózat → lemez → fiók → összegzés → telepítés |
| **Nyelv** | magyar felület, magyar billentyűzet, Europe/Budapest |

![CripsOS Center – Kezdőlap](docs/center-kezdolap.jpg)
![CripsOS Center – Módok](docs/center-modok.jpg)
![CripsOS Center – Asztal és megjelenés](docs/center-megjelenes.jpg)
![CripsOS Center – Alkalmazások](docs/center-alkalmazasok.jpg)
![Telepítő](docs/telepito.jpg)
![Betöltőképernyő](docs/betoltes.jpg)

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

## Frissítés (meglévő gépen is)

A CripsOS saját részei (Center, témák, bejelentkező képernyő, gyorsbeállítások, Dynamic Island,
módok) a `cripsos-desktop` csomagban vannak, a saját `[cripsos]` tárolóból. A GitHub Actions minden
változásnál megépíti, és a **repo** nevű GitHub kiadásba teszi
(`.github/workflows/cripsos-repo.yml`). Az új telepítések ezt maguktól beállítják.

**Régebbi telepítésen egyszer** futtasd ezt a terminálban (Konsole):

```bash
curl -fsSL https://raw.githubusercontent.com/CraigTheReal/cripsos/main/profile/airootfs/usr/local/bin/cripsos-update-setup | sudo bash
```

Ez hozzáadja a `[cripsos]` tárolót a `/etc/pacman.conf`-hoz (a régi mentése: `pacman.conf.cripsos-bak`),
és feltelepíti a `cripsos-desktop` csomagot. Utána jelentkezz ki és be. Ettől kezdve a CripsOS
ugyanúgy frissül, mint a rendszer többi része: **CripsOS Center → Frissítés**, vagy `sudo pacman -Syu`.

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
| Dynamic Island | `profile/airootfs/usr/share/plasma/plasmoids/org.cripsos.island/`, ki/be: `usr/local/bin/cripsos-island` |
| Konzol és fejlesztői mód | `profile/airootfs/usr/local/bin/cripsos-mode`, `usr/share/wayland-sessions/cripsos-konzol.desktop` |
| A `cripsos-desktop` csomag | `packaging/cripsos-desktop/PKGBUILD` (a fájllista: `usr/share/cripsos/install-files.txt`) |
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
    usr/local/bin/cripsos-*      telepítő, GPU-felismerés, Center segéd, első indítás, módok, island, frissítési csatorna
    usr/share/sddm|plymouth|grub/themes/cripsos   bejelentkezés, indulás, rendszerbetöltő
    usr/share/plasma/look-and-feel/org.cripsos.desktop   asztal elrendezés + betöltőképernyő
packaging/cripsos-desktop/   a CripsOS saját csomagja (frissítésekhez)
.github/workflows/build-iso.yml   automatikus ISO build
.github/workflows/cripsos-repo.yml   a cripsos-desktop csomag és a [cripsos] tároló
```

## Jó tudni

- A CripsOS az **Arch Linux** tárolóit használja, a saját részei pedig a `[cripsos]` tárolóból jönnek;
  mindkettő egy lépésben frissül (CripsOS Center → Frissítés, vagy `sudo pacman -Syu`).
- Frissítés előtt a rendszer automatikusan pillanatképet készít (snap-pac); ha valami elromlik,
  a GRUB **CripsOS snapshots** menüjéből egy korábbi állapot indítható.
- Steamben a Windowsos játékokhoz: **Beállítások → Kompatibilitás → Steam Play minden címhez**.
  Hasznos indítási opció: `gamemoderun mangohud %command%`.
- A SteamOS Valve-féle csomagjai a Steam Deck hardverére készültek, ezért a CripsOS ugyanazokat
  a nyílt komponenseket használja (Proton, Gamescope, Mesa), de egy rendes asztali rendszerben.
