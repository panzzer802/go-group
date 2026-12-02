@echo off
rem GO-GROUP: igual que iniciar.cmd, pero antes carga los datos de demostracion.
title GO-GROUP - Expo (demo)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar.ps1" -Demo %*
