#!/bin/sh
# CripsOS márkanév az /usr/lib/os-release fájlban (ID_LIKE=arch, így az Arch-os eszközök továbbra is működnek)
f=/usr/lib/os-release
[ -f "$f" ] || exit 0
cat > "$f" <<'OSR'
NAME="CripsOS"
PRETTY_NAME="CripsOS"
ID=cripsos
ID_LIKE=arch
BUILD_ID=rolling
ANSI_COLOR="38;2;22;253;173"
HOME_URL="https://github.com/CraigTheReal/cripsos"
SUPPORT_URL="https://github.com/CraigTheReal/cripsos/issues"
BUG_REPORT_URL="https://github.com/CraigTheReal/cripsos/issues"
LOGO=cripsos
OSR
