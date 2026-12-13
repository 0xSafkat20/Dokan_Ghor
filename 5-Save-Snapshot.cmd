@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -File ".\scripts\pilot-snapshot.ps1" -Action Save
set "result=%errorlevel%"
pause
exit /b %result%
