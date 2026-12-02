@echo off
rem CripsOS - az elokeszites visszavonasa (a CRIPSOS particio torlese, C: visszanagyitasa)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cripsos-elokeszites.ps1" -Visszavonas
