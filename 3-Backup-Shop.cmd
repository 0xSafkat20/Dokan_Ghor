@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -File ".\scripts\windows-shop.ps1" -Action Backup
pause
