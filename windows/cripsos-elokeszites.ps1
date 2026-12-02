#Requires -Version 5.1
<#
  CripsOS – telepítés előkészítése Windowsból, PENDRIVE NÉLKÜL

  Mit csinál?
    1. lekicsinyíti a C: meghajtót néhány GB-tal,
    2. a felszabadult helyen létrehoz egy "CRIPSOS" nevű FAT32 partíciót,
    3. rámásolja a CripsOS ISO tartalmát,
    4. felvesz egy "CripsOS" indítási bejegyzést (a Windows marad az alapértelmezett),
    5. ha a BitLocker be van kapcsolva, megmutatja a helyreállítási kulcsot és felfüggeszti.

  Utána: újraindítás → F2 (BIOS): Secure Boot KI → F12: "CripsOS" →
  "CripsOS Live – memóriából (telepítés pendrive nélkül)".

  Visszavonás (ha meggondolod magad, a telepítés ELŐTT):
    cripsos-elokeszites.ps1 -Visszavonas

  FIGYELEM: a CripsOS telepítése a teljes lemezt törli, a Windowst is.
  Ha a telepítés félbeszakad, pendrive nélkül nem lesz miről indítani a gépet.
#>
param(
    [string]$IsoPath,
    [int]$MeretGB = 6,
    [switch]$Visszavonas,
    [switch]$NincsBootBejegyzes
)

$ErrorActionPreference = 'Stop'
$Label = 'CRIPSOS'
$GuidFile = Join-Path $env:SystemDrive 'cripsos-boot-guid.txt'

function Info($t)  { Write-Host "==> $t" -ForegroundColor Green }
function Warn($t)  { Write-Host "  ! $t" -ForegroundColor Yellow }
function Fail($t)  { Write-Host "`nHIBA: $t" -ForegroundColor Red; Read-Host 'Nyomj Entert a kilépéshez'; exit 1 }
function Ask($t)   { (Read-Host "$t [i/n]") -match '^(i|igen|y|yes)$' }

# ---------- rendszergazdai jog ----------
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
    $argList = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-File', "`"$PSCommandPath`"")
    if ($IsoPath) { $argList += @('-IsoPath', "`"$IsoPath`"") }
    if ($Visszavonas) { $argList += '-Visszavonas' }
    Start-Process powershell -Verb RunAs -ArgumentList $argList
    exit
}

Write-Host ''
Write-Host '  CRIPSOS – telepítés előkészítése pendrive nélkül' -ForegroundColor White
Write-Host '  ------------------------------------------------' -ForegroundColor DarkGray
Write-Host ''

# ---------- visszavonás ----------
if ($Visszavonas) {
    $vol = Get-Volume -FileSystemLabel $Label -ErrorAction SilentlyContinue
    if ($vol) {
        $part = Get-Partition -DriveLetter $vol.DriveLetter
        if (Ask "Töröljem a(z) $($vol.DriveLetter): ($Label) partíciót, és adjam vissza a helyet a C: meghajtónak?") {
            Remove-Partition -DiskNumber $part.DiskNumber -PartitionNumber $part.PartitionNumber -Confirm:$false
            $max = (Get-PartitionSupportedSize -DriveLetter C).SizeMax
            try { Resize-Partition -DriveLetter C -Size $max; Info 'A C: meghajtó visszakapta a helyet.' }
            catch { Warn 'A C: meghajtót nem sikerült visszanagyítani (a Lemezkezelőben kézzel megteheted: C: → Kötet kiterjesztése).' }
        }
    } else { Warn "Nem találtam $Label partíciót." }
    if (Test-Path $GuidFile) {
        $g = (Get-Content $GuidFile -Raw).Trim()
        bcdedit /delete $g | Out-Null
        Remove-Item $GuidFile -Force
        Info 'A CripsOS indítási bejegyzés törölve.'
    }
    Info 'Kész, minden vissza van állítva.'
    exit 0
}

# ---------- ellenőrzések ----------
if ($env:firmware_type -and $env:firmware_type -ne 'UEFI') {
    Fail 'Ez a módszer csak UEFI módban indított gépen működik.'
}
$sb = $false
try { $sb = Confirm-SecureBootUEFI } catch { }
if ($sb) { Warn 'A Secure Boot be van kapcsolva – a BIOS-ban (F2) ki kell majd kapcsolni, különben a CripsOS nem indul.' }

# ---------- ISO megkeresése ----------
# a valódi Letöltések mappa (akkor is, ha át van helyezve, pl. OneDrive-ra vagy másik meghajtóra)
$dl = $null
try { $dl = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path } catch { }
if (-not $dl) { $dl = Join-Path $env:USERPROFILE 'Downloads' }
$where = @($dl, $PSScriptRoot, (Join-Path $env:USERPROFILE 'Desktop'), $env:USERPROFILE) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique

function Find-Iso {
    foreach ($d in $where) {
        $f = Get-ChildItem -Path $d -Filter 'cripsos-*.iso' -Recurse -Depth 2 -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($f) { return $f.FullName }
    }
    foreach ($d in $where) {
        $z = Get-ChildItem -Path $d -Filter 'cripsos-iso*.zip' -Recurse -Depth 2 -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($z) {
            Info "A letöltött ZIP kicsomagolása: $($z.FullName)"
            $dest = Join-Path $z.DirectoryName 'cripsos-iso'
            Expand-Archive -Path $z.FullName -DestinationPath $dest -Force
            $f = Get-ChildItem $dest -Filter 'cripsos-*.iso' -Recurse | Select-Object -First 1
            if ($f) { return $f.FullName }
        }
    }
    return $null
}

if (-not $IsoPath) {
    Info "ISO keresése: $($where -join ', ')"
    $IsoPath = Find-Iso
}
if (-not $IsoPath) {
    $part = Get-ChildItem -Path $dl -Filter '*.crdownload' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($part) { Warn "A letöltés még folyamatban van ($($part.Name)). Várd meg, amíg befejeződik." }
    Warn 'Nem találtam a CripsOS ISO-t (cripsos-....iso vagy cripsos-iso.zip).'
    Write-Host '    Letöltés: GitHub → CraigTheReal/cripsos → Actions → a legutóbbi zöld futás → Artifacts: cripsos-iso'
    Write-Host '    Most kiválaszthatod kézzel is a fájlt (ISO vagy ZIP).'
    Add-Type -AssemblyName System.Windows.Forms
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = 'Válaszd ki a CripsOS ISO-t vagy a letöltött ZIP-et'
    $dlg.Filter = 'CripsOS (*.iso;*.zip)|*.iso;*.zip|Minden fájl (*.*)|*.*'
    $dlg.InitialDirectory = $dl
    if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { Fail 'Nem választottál fájlt.' }
    $IsoPath = $dlg.FileName
    if ($IsoPath -like '*.zip') {
        $dest = Join-Path (Split-Path $IsoPath) 'cripsos-iso'
        Info 'ZIP kicsomagolása'
        Expand-Archive -Path $IsoPath -DestinationPath $dest -Force
        $IsoPath = Get-ChildItem $dest -Filter '*.iso' -Recurse | Select-Object -First 1 -ExpandProperty FullName
        if (-not $IsoPath) { Fail 'A ZIP-ben nincs ISO fájl.' }
    }
}
if (-not (Test-Path $IsoPath)) { Fail "Nincs ilyen fájl: $IsoPath" }
$iso = Get-Item $IsoPath
Info "ISO: $($iso.FullName) ($([math]::Round($iso.Length / 1GB, 2)) GB)"
$need = [int64]$MeretGB * 1GB
if ($iso.Length -gt ($need - 512MB)) { $MeretGB = [math]::Ceiling($iso.Length / 1GB) + 2; $need = [int64]$MeretGB * 1GB }

# ---------- BitLocker ----------
$bl = Get-BitLockerVolume -MountPoint 'C:' -ErrorAction SilentlyContinue
if ($bl -and $bl.ProtectionStatus -eq 'On') {
    Warn 'A C: meghajtón BitLocker van. A Secure Boot kikapcsolásakor a Windows helyreállítási kulcsot kérne.'
    $keys = $bl.KeyProtector | Where-Object RecoveryPassword
    foreach ($k in $keys) { Write-Host "    Helyreállítási kulcs: $($k.RecoveryPassword)" -ForegroundColor White }
    Warn 'Írd fel ezt a kulcsot (vagy fotózd le)!'
    if (Ask 'Felfüggesszem a BitLockert a következő 3 újraindításig?') {
        Suspend-BitLocker -MountPoint 'C:' -RebootCount 3 | Out-Null
        Info 'BitLocker felfüggesztve.'
    }
}

# ---------- partíció ----------
$vol = Get-Volume -FileSystemLabel $Label -ErrorAction SilentlyContinue
if ($vol) {
    Info "Már van $Label partíció ($($vol.DriveLetter):) – újraformázom és azt használom."
    $dst = $vol.DriveLetter
    Format-Volume -DriveLetter $dst -FileSystem FAT32 -NewFileSystemLabel $Label -Confirm:$false | Out-Null
} else {
    $c = Get-Partition -DriveLetter C
    $sizes = Get-PartitionSupportedSize -DriveLetter C
    $newSize = $c.Size - $need
    if ($newSize -lt $sizes.SizeMin) {
        Fail "A C: meghajtó nem kicsinyíthető $MeretGB GB-tal (kevés a szabad hely, vagy mozdíthatatlan fájlok vannak a végén). Szabadíts fel helyet, kapcsold ki a hibernálást (powercfg /h off), és próbáld újra."
    }
    Write-Host ''
    Write-Host "  A C: meghajtó $MeretGB GB-tal kisebb lesz, és létrejön egy $Label partíció." -ForegroundColor White
    if (-not (Ask 'Mehet?')) { exit 0 }
    Info 'C: kicsinyítése (ez eltarthat pár percig)'
    Resize-Partition -DriveLetter C -Size $newSize
    Info "$Label partíció létrehozása"
    $p = New-Partition -DiskNumber $c.DiskNumber -Size ($need - 64MB) -AssignDriveLetter
    Start-Sleep -Seconds 2
    Format-Volume -Partition $p -FileSystem FAT32 -NewFileSystemLabel $Label -Confirm:$false | Out-Null
    $dst = (Get-Partition -DiskNumber $p.DiskNumber -PartitionNumber $p.PartitionNumber).DriveLetter
}
if (-not $dst) { Fail 'Az új partíció nem kapott meghajtóbetűjelet.' }

# ---------- másolás ----------
Info "Az ISO tartalmának másolása a(z) $($dst): meghajtóra"
$img = Mount-DiskImage -ImagePath $iso.FullName -PassThru
try {
    $src = ($img | Get-Volume).DriveLetter
    $sfs = Get-ChildItem "$($src):\" -Recurse -Filter 'airootfs.sfs' | Select-Object -First 1
    if ($sfs -and $sfs.Length -ge 4GB) { Fail 'Az ISO-ban lévő rendszerfájl 4 GB-nál nagyobb, nem fér el FAT32-n.' }
    robocopy "$($src):\" "$($dst):\" /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { Fail "A másolás nem sikerült (robocopy kód: $LASTEXITCODE)." }
} finally {
    Dismount-DiskImage -ImagePath $iso.FullName | Out-Null
}
if (-not (Test-Path "$($dst):\EFI\BOOT\BOOTX64.EFI")) { Fail 'Hiányzik az EFI\BOOT\BOOTX64.EFI – az ISO hibás vagy nem CripsOS.' }
Info 'Másolás kész.'

# ---------- indítási bejegyzés ----------
if (-not $NincsBootBejegyzes) {
    Info 'CripsOS indítási bejegyzés felvétele (a Windows marad az alapértelmezett)'
    $out = bcdedit /copy '{bootmgr}' /d 'CripsOS' 2>&1 | Out-String
    if ($out -match '\{[0-9a-fA-F\-]{36}\}') {
        $g = $Matches[0]
        bcdedit /set $g device "partition=$($dst):" | Out-Null
        bcdedit /set $g path '\EFI\BOOT\BOOTX64.EFI' | Out-Null
        bcdedit /set '{fwbootmgr}' displayorder $g /addlast | Out-Null
        Set-Content -Path $GuidFile -Value $g
        Info "Bejegyzés kész: $g"
    } else {
        Warn 'Az indítási bejegyzést nem sikerült felvenni. Ez nem baj: a BIOS-ban (F2) kézzel is felveheted, lásd lent.'
        Write-Host $out
    }
}

Write-Host ''
Write-Host '  KÉSZ! A következő lépések:' -ForegroundColor Green
Write-Host '   1. Mentsd el a fontos fájljaidat (a telepítés a teljes lemezt törli).'
Write-Host '   2. Indítsd újra a gépet, és a Dell logónál nyomd az F2-t (BIOS):'
Write-Host '        Boot Configuration → Secure Boot → KI (Disabled) → Apply → Exit'
Write-Host '   3. Újraindításkor nyomd az F12-t, és válaszd: CripsOS'
Write-Host '        (ha nincs ilyen: F2 → Boot Configuration → Add Boot Option,'
Write-Host "         fájl: a $Label partíción az \EFI\BOOT\BOOTX64.EFI)"
Write-Host '   4. A menüben: "CripsOS Live – memóriából (telepítés pendrive nélkül)"'
Write-Host '   5. Próbáld ki, majd az asztalon: CripsOS telepítése → a belső lemez.'
Write-Host ''
Write-Host '  Visszavonás a telepítés előtt:  cripsos-elokeszites.ps1 -Visszavonas' -ForegroundColor DarkGray
Write-Host ''
