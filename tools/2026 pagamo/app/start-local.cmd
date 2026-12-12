@echo off
chcp 65001 >nul
title Ershui English Land Battle (local)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-local.ps1" %*
echo.
pause
