@echo off
setlocal
cd /d "%~dp0"
title Leads CRM - Quick Start
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Start-CRM.ps1"
if errorlevel 1 (
    echo.
    echo START FAILED. Read the error above and try again.
)
echo.
pause
