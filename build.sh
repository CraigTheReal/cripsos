#!/usr/bin/env bash
# CripsOS ISO build
#
# Arch Linuxon (vagy archlinux Docker konténerben) fut, rootként:
#   sudo ./build.sh            -> out/cripsos-ÉÉÉÉ.HH.NN-x86_64.iso
#
# Konténerből (bármilyen Linuxon, Dockerrel):
#   docker run --rm --privileged -v "$PWD":/src -w /src archlinux:latest ./build.sh
#
# Lépések:
#   1. a csomaglisták ellenőrzése az Arch tárolók alapján
#   2. a profil összerakása a work/ mappába (csomaglista, betűtípus, Flatpak lista)
#   3. mkarchiso
set -euo pipefail

ROOT=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-$ROOT/work}
OUT=${OUT:-$ROOT/out}
PROFILE=$WORK/profile
PKGDIR=$ROOT/packages

log()  { printf '\033[1;38;2;22;253;173m==>\033[0m \033[1m%s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m  ! %s\033[0m\n' "$*"; [[ -n ${GITHUB_STEP_SUMMARY:-} ]] && echo "- ⚠️ $*" >> "$GITHUB_STEP_SUMMARY"; return 0; }
die()  { printf '\033[1;31mHIBA: %s\033[0m\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "rootként futtasd (sudo ./build.sh)"
[[ -f /etc/arch-release ]] || die "Arch Linux kell (vagy: docker run --privileged ... archlinux:latest ./build.sh)"

# ---------------------------------------------------------------- eszközök
log "Build eszközök telepítése"
pacman-key --init >/dev/null 2>&1 || true
pacman -Sy --needed --noconfirm archiso grub fontconfig python curl >/dev/null

# ---------------------------------------------------------------- profil másolása
log "Profil előkészítése: $PROFILE"
rm -rf "$WORK"
mkdir -p "$WORK" "$OUT"
cp -a "$ROOT/profile" "$PROFILE"
AIR=$PROFILE/airootfs

# ---------------------------------------------------------------- csomaglisták
log "Csomagadatbázis letöltése (multilib is)"
DBPATH=$WORK/pacman-db
mkdir -p "$DBPATH"
pacman --config "$PROFILE/pacman.conf" --dbpath "$DBPATH" -Sy >/dev/null
mapfile -t AVAILABLE < <(pacman --config "$PROFILE/pacman.conf" --dbpath "$DBPATH" -Slq | sort -u)
declare -A HAVE=()
for p in "${AVAILABLE[@]}"; do HAVE[$p]=1; done
echo "  ${#AVAILABLE[@]} csomag érhető el"

# read_list <fájl> <kötelező:0|1>  -> a létező csomagnevek a stdout-ra
read_list() {
    local file=$PKGDIR/$1 required=$2 name missing=0
    [[ -f $file ]] || die "hiányzó lista: $file"
    while read -r name; do
        name=${name%%#*}; name=${name//[[:space:]]/}
        [[ -z $name ]] && continue
        if [[ -n ${HAVE[$name]:-} ]]; then
            echo "$name"
        elif (( required )); then
            echo "HIÁNYZIK: $name ($1)" >&2; missing=1
        else
            warn "$1: '$name' nem található a tárolóban – kimarad" >&2
        fi
    done < "$file"
    (( missing == 0 )) || die "kötelező csomag hiányzik a(z) $1 listából"
}

log "Csomaglisták ellenőrzése"
BASE=$(read_list base.list 1)
LIVE=$(read_list live.list 1)
INSTALLED=$(read_list installed.list 1)
DESKTOP=$(read_list desktop.list 0)
DRIVERS=$(read_list drivers.list 0)
GAMING=$(read_list gaming.list 0)
EMU=$(read_list emulators.list 0)
OFFICE=$(read_list office.list 0)
DEV=$(read_list dev.list 0)

# live ISO: alap + live + asztal + driverek
printf '%s\n' "$BASE" "$LIVE" "$DESKTOP" "$DRIVERS" | grep -v '^$' | sort -u > "$PROFILE/packages.x86_64"
# telepített rendszer (a telepítő pacstrap-pel rakja fel)
mkdir -p "$AIR/usr/share/cripsos"
printf '%s\n' "$BASE" "$INSTALLED" "$DESKTOP" "$DRIVERS" "$GAMING" "$EMU" "$OFFICE" "$DEV" \
    | grep -v '^$' | sort -u > "$AIR/usr/share/cripsos/packages-installed.txt"
cp "$PKGDIR/flatpak.list" "$AIR/usr/share/cripsos/flatpak.list"
echo "  live ISO: $(wc -l < "$PROFILE/packages.x86_64") csomag"
echo "  telepített rendszer: $(wc -l < "$AIR/usr/share/cripsos/packages-installed.txt") csomag"

# ---------------------------------------------------------------- Windows-szerű ikonok
# Fluent ikon- és kurzortéma (GPL-3.0, github.com/vinceliuice/Fluent-icon-theme),
# rögzített verzióval, hogy a build megismételhető legyen.
FLUENT_REV=${FLUENT_REV:-c8a244f571ef8fb47812bdc9dbce76546cedce69}
log "Fluent ikontéma letöltése ($FLUENT_REV)"
FL=$WORK/fluent
mkdir -p "$FL"
if curl -fsSL "https://github.com/vinceliuice/Fluent-icon-theme/archive/$FLUENT_REV.tar.gz" | tar -xz -C "$FL" --strip-components=1; then
    install -d "$AIR/usr/share/icons"
    (cd "$FL" && bash ./install.sh -d "$AIR/usr/share/icons" yellow >/dev/null)
    cp -r "$FL/cursors/dist" "$AIR/usr/share/icons/Fluent-cursors"
    cp -r "$FL/cursors/dist-dark" "$AIR/usr/share/icons/Fluent-dark-cursors"
    ls -d "$AIR"/usr/share/icons/Fluent* | sed 's|.*/|  |'
else
    warn "a Fluent ikontéma nem tölthető le – Breeze ikonok lesznek"
    sed -i 's/Fluent-yellow-dark/breeze-dark/' "$AIR/etc/xdg/kdeglobals" \
        "$AIR/usr/share/plasma/look-and-feel/org.cripsos.desktop/contents/defaults"
    sed -i 's/Fluent-dark-cursors/breeze_cursors/' "$AIR/etc/xdg/kcminputrc" "$AIR/etc/sddm.conf.d/10-cripsos.conf" \
        "$AIR/usr/share/plasma/look-and-feel/org.cripsos.desktop/contents/defaults"
fi

# ---------------------------------------------------------------- betűtípus
# Ha a branding/fonts mappában van saját betűtípus (pl. Gilroy), az lesz a rendszerbetű.
# FIGYELEM: a Gilroy fizetős betűtípus – csak saját, licencelt példányt tegyél ide,
# és ilyen ISO-t ne terjessz nyilvánosan.
shopt -s nullglob
FONTS=("$ROOT"/branding/fonts/*.{ttf,otf,TTF,OTF})
shopt -u nullglob
if (( ${#FONTS[@]} )); then
    FAMILY=$(fc-scan --format '%{family[0]}\n' "${FONTS[0]}" | head -1)
    log "Saját betűtípus: $FAMILY (${#FONTS[@]} fájl)"
    install -d "$AIR/usr/share/fonts/cripsos"
    cp "${FONTS[@]}" "$AIR/usr/share/fonts/cripsos/"
    sed -i -E "s/\bInter,/${FAMILY},/g" "$AIR/etc/xdg/kdeglobals"
    sed -i -E "s/^font=.*/font=${FAMILY}/" "$AIR/usr/share/sddm/themes/cripsos/theme.conf"
    sed -i -E "s/^Font=.*/Font=${FAMILY}/" "$AIR/etc/sddm.conf.d/10-cripsos.conf"
    sed -i "s/font.family: \"Inter\"/font.family: \"${FAMILY}\"/g" \
        "$AIR/usr/share/plasma/look-and-feel/org.cripsos.desktop/contents/splash/Splash.qml"
else
    log "Betűtípus: Inter (alapértelmezett)"
fi

# ---------------------------------------------------------------- build
log "ISO készítése (mkarchiso) – ez 20-40 perc is lehet"
mkarchiso -v -r -w "$WORK/build" -o "$OUT" "$PROFILE"

ISO=$(ls -t "$OUT"/cripsos-*.iso | head -1)
(cd "$OUT" && sha256sum "$(basename "$ISO")" > "$(basename "$ISO").sha256")
log "Kész: $ISO ($(du -h "$ISO" | cut -f1))"
if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
    {
        echo "### CripsOS ISO kész"
        echo "- Fájl: \`$(basename "$ISO")\` ($(du -h "$ISO" | cut -f1))"
        echo "- SHA256: \`$(cut -d' ' -f1 "$ISO.sha256")\`"
    } >> "$GITHUB_STEP_SUMMARY"
fi
