@echo off
rem GO-GROUP: arranca SQL Server, la API y Expo (QR). Doble clic para usarlo.
title GO-GROUP - Expo
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar.ps1" %*
