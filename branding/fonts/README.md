# Saját betűtípus (opcionális)

Alapból a CripsOS az ingyenes **Inter** betűt használja (ez áll legközelebb a Gilroyhoz).

Ha saját betűtípust szeretnél (pl. **Gilroy**), másold ide a `.ttf` / `.otf` fájlokat
(pl. `Gilroy-Medium.ttf`, `Gilroy-SemiBold.ttf`, `Gilroy-Bold.ttf`), és a `build.sh`
automatikusan beépíti: ez lesz a rendszer, a bejelentkező képernyő és a CripsOS Center betűje.

⚠️ A Gilroy **fizetős** betűtípus. Csak olyan példányt használj, amire van licenced,
és az így készült ISO-t ne terjeszd nyilvánosan. A `.gitignore` miatt a betűfájlok
nem kerülnek fel a GitHubra – helyi buildhez valók.
