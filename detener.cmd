@echo off
rem GO-GROUP: cierra la API y Expo.
title GO-GROUP - Detener
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar.ps1" -Detener
