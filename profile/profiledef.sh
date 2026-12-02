#!/usr/bin/env bash
# shellcheck disable=SC2034
# CripsOS – archiso profil (az Arch Linux "releng" profiljára épül)

iso_name="cripsos"
iso_label="CRIPSOS_$(date --date="@${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y%m)"
iso_publisher="CripsOS"
iso_application="CripsOS Live / Installer"
iso_version="$(date --date="@${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y.%m.%d)"
install_dir="cripsos"
buildmodes=('iso')
bootmodes=('bios.syslinux'
           'uefi.systemd-boot')
pacman_conf="pacman.conf"
airootfs_image_type="squashfs"
# zstd: gyorsabb build és gyorsabb indulás, mint az xz (kicsit nagyobb ISO)
airootfs_image_tool_options=('-comp' 'zstd' '-Xcompression-level' '15' '-b' '1M')
file_permissions=(
  ["/etc/shadow"]="0:0:400"
  ["/etc/sudoers.d/10-cripsos-live"]="0:0:440"
  ["/root"]="0:0:750"
  ["/root/.gnupg"]="0:0:700"
  ["/usr/local/bin/choose-mirror"]="0:0:755"
  ["/usr/local/bin/livecd-sound"]="0:0:755"
  ["/usr/local/bin/cripsos-install"]="0:0:755"
  ["/usr/local/bin/cripsos-gpu-setup"]="0:0:755"
  ["/usr/local/bin/cripsos-firstboot"]="0:0:755"
  ["/usr/local/bin/cripsos-center"]="0:0:755"
  ["/usr/local/bin/cripsos-helper"]="0:0:755"
  ["/usr/local/bin/cripsos-mode"]="0:0:755"
  ["/usr/local/bin/cripsos-island"]="0:0:755"
  ["/usr/local/bin/cripsos-update-setup"]="0:0:755"
  ["/usr/local/bin/cripsos-live-setup"]="0:0:755"
)
