# CripsOS telepítése pendrive nélkül (Windowsból)

> ⚠️ **Kockázatos módszer.** A CripsOS telepítése a teljes lemezt törli, a Windowst is.
> Ha a telepítés félbeszakad (pl. megszakad az internet, lemerül az akku), pendrive nélkül
> nem lesz miről elindítani a gépet. Előtte **ments el mindent**, és tartsd töltőn a gépet.

## Mi kell hozzá?

- UEFI-s gép (minden Windows 10/11-es gép az), legalább **8 GB RAM**
  (a CripsOS a telepítés idejére teljesen a memóriába töltődik)
- kb. **6 GB szabad hely** a C: meghajtón
- a CripsOS ISO (GitHub → Actions → a legutóbbi zöld futás → **cripsos-iso** letöltése;
  a ZIP-et nem kell kicsomagolni, a szkript megtalálja a Letöltések mappában)
- internet (a telepítő onnan tölti le a rendszert)

## Lépések

1. **Windowsban:** frissítsd a BIOS-t (Dell: Dell Command Update / SupportAssist), és ments el mindent.
2. Töltsd le ezt a mappát (GitHub → **Code → Download ZIP**), csomagold ki,
   és kattints duplán az **INDITAS.cmd** fájlra. Engedélyezd a rendszergazdai jogot.
   A szkript:
   - kb. 6 GB-tal kisebbre veszi a C: meghajtót, és létrehoz egy **CRIPSOS** partíciót,
   - rámásolja a CripsOS-t,
   - felvesz egy **CripsOS** indítási bejegyzést (a Windows marad az alapértelmezett),
   - ha BitLocker van a gépen, kiírja a helyreállítási kulcsot (**írd fel!**) és felfüggeszti.
3. Indítsd újra a gépet, a Dell logónál nyomd az **F2**-t:
   **Boot Configuration → Secure Boot → Disabled** → Apply → Exit.
4. Újraindításkor nyomd az **F12**-t, és válaszd: **CripsOS**.
   Ha nincs ilyen: F2 → Boot Configuration → **Add Boot Option** → a CRIPSOS partíción
   az `\EFI\BOOT\BOOTX64.EFI` fájl.
5. A CripsOS menüjében válaszd: **CripsOS Live – memóriából (telepítés pendrive nélkül)**.
   Az indulás 1–2 perccel tovább tart, mert a rendszer a memóriába töltődik.
6. **Próbáld ki:** billentyűzet, érintőképernyő, Wi-Fi, hang. Ha valami nem működik,
   itt még visszaléphetsz: indítsd újra, és Windows indul, mintha semmi nem történt volna.
7. Ha minden jó: asztal → **CripsOS telepítése** → válaszd a **belső lemezt**.

## Visszavonás (a telepítés előtt)

Windowsban kattints duplán a **VISSZAVONAS.cmd** fájlra: törli a CRIPSOS partíciót,
visszaadja a helyet a C: meghajtónak, és törli az indítási bejegyzést.
A Secure Boot-ot a BIOS-ban visszakapcsolhatod.

## Ha baj van

- **A gép nem indul a CripsOS-ről (F12-ben nincs CripsOS):** vedd fel kézzel a BIOS-ban (4. lépés),
  és ellenőrizd, hogy a Secure Boot ki van-e kapcsolva.
- **A telepítés félbeszakadt, és már nincs Windows:** a Dell gépek F12 menüjében van
  **SupportAssist OS Recovery / BIOSConnect**, ami internetről vissza tudja állítani a Windowst
  (ha a géped támogatja). Egyébként egy másik gépen kell egy CripsOS pendrive-ot készíteni.
