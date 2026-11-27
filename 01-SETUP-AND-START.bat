@echo off
setlocal
cd /d "%~dp0"
title Leads CRM - First-time Setup and Start
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Start-CRM.ps1" -Install
if errorlevel 1 (
    echo.
    echo SETUP FAILED. Read the error above and try again.
)
echo.
pause
