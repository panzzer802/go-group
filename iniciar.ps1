#Requires -Version 5.1
<#
.SYNOPSIS
  Arranca GO-GROUP completo: SQL Server, API (ventana aparte) y Expo con el QR (esta ventana).

.DESCRIPTION
  Funciona en cualquier carpeta y en cualquier computadora (usa la ubicación de este archivo).
  Pasos: cerrar procesos viejos, SQL Server, user-secrets, IP y mobile/.env, firewall, migraciones,
  API, datos de demo (opcional) y Expo.

.PARAMETER Demo
  Antes de abrir Expo, carga los datos de demostración (docs/fase-final/cargar-demo.py).

.PARAMETER Detener
  Solo cierra la API y Expo (lo usa detener.cmd).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Demo
#>
[CmdletBinding()]
param(
    [switch]$Demo,
    [switch]$Detener
)

$ErrorActionPreference = 'Stop'
# Acentos correctos también cuando la salida se redirige a un archivo.
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
$Raiz = $PSScriptRoot
$Backend = Join-Path $Raiz 'backend'
$ProyectoApi = Join-Path $Backend 'GoGroup.Api'
$Mobile = Join-Path $Raiz 'mobile'
$ArchivoVentanaApi = Join-Path $env:TEMP 'gogroup-ventana-api.txt'
# detener.cmd deja esta marca para que la ventana de Expo sepa que se cerró a propósito.
$ArchivoDetenido = Join-Path $env:TEMP 'gogroup-detenido.txt'
$NombreServicioSql = 'MSSQL$SQLEXPRESS'
$ReglaFirewall = 'GO-GROUP (API y Metro)'
$PuertoApi = 5080
$PuertoMetro = 8081
$SegundosMaximosApi = 150
$MemoriaSqlMb = 1024

# ---------------------------------------------------------------------------------------------
# Mensajes
# ---------------------------------------------------------------------------------------------

function Write-Paso([string]$Numero, [string]$Texto) {
    Write-Host ''
    Write-Host "[$Numero] $Texto" -ForegroundColor Cyan
}
function Write-Ok([string]$Texto) { Write-Host "    OK     $Texto" -ForegroundColor Green }
function Write-Aviso([string]$Texto) { Write-Host "    AVISO  $Texto" -ForegroundColor Yellow }
function Write-Detalle([string]$Texto) { Write-Host "           $Texto" -ForegroundColor Gray }

<# Muestra el error y qué hacer, y deja la ventana abierta hasta que se presione Enter. #>
function Stop-ConError([string]$Mensaje, [string[]]$QueHacer = @()) {
    Write-Host ''
    Write-Host "  ERROR: $Mensaje" -ForegroundColor Red
    if ($QueHacer.Count -gt 0) {
        Write-Host '  Qué hacer:' -ForegroundColor Yellow
        foreach ($linea in $QueHacer) { Write-Host "    - $linea" -ForegroundColor Yellow }
    }
    Write-Host ''
    try { [void](Read-Host 'Presiona Enter para cerrar esta ventana') } catch { }
    exit 1
}

# Cualquier error no previsto también se muestra con calma (la ventana no se cierra sola).
trap {
    Stop-ConError "Error inesperado: $($_.Exception.Message)" @(
        'Lee el mensaje de arriba; si no es claro, copia esta ventana y compártela con el equipo.',
        'Puedes volver a intentarlo: el script cierra primero lo que haya quedado abierto.'
    )
}

<# Ejecuta un programa externo y devuelve su código de salida y su salida (sin cortar el script por stderr). #>
function Invoke-Programa([string]$Programa, [string[]]$Argumentos) {
    $anterior = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $salida = & $Programa @Argumentos 2>&1 | ForEach-Object { "$_" }
        $codigo = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $anterior
    }
    return [pscustomobject]@{ Codigo = $codigo; Salida = @($salida) }
}

function Test-Comando([string]$Nombre) { [bool](Get-Command $Nombre -ErrorAction SilentlyContinue) }

# ---------------------------------------------------------------------------------------------
# a. Cerrar la API y Expo
# ---------------------------------------------------------------------------------------------

function Stop-GoGroup {
    # Ventana de la API de un arranque anterior (y todo lo que haya lanzado).
    if (Test-Path -LiteralPath $ArchivoVentanaApi) {
        $idVentana = (Get-Content -LiteralPath $ArchivoVentanaApi -ErrorAction SilentlyContinue | Select-Object -First 1)
        if ($idVentana -match '^\d+$' -and (Get-Process -Id $idVentana -ErrorAction SilentlyContinue)) {
            & taskkill.exe /PID $idVentana /T /F 2>&1 | Out-Null
            Write-Ok "Ventana anterior de la API cerrada (PID $idVentana)."
        }
        Remove-Item -LiteralPath $ArchivoVentanaApi -Force -ErrorAction SilentlyContinue
    }

    foreach ($puerto in @($PuertoApi, $PuertoMetro)) {
        $ids = @(Get-NetTCPConnection -LocalPort $puerto -State Listen -ErrorAction SilentlyContinue |
                Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 4 })
        if ($ids.Count -eq 0) {
            Write-Ok "Puerto $puerto libre."
            continue
        }
        foreach ($id in $ids) {
            $proceso = Get-Process -Id $id -ErrorAction SilentlyContinue
            $nombre = if ($proceso) { $proceso.ProcessName } else { 'proceso' }
            & taskkill.exe /PID $id /T /F 2>&1 | Out-Null
            # Algunos procesos (node) tardan un momento en terminar.
            for ($i = 0; $i -lt 20 -and (Get-Process -Id $id -ErrorAction SilentlyContinue); $i++) {
                Start-Sleep -Milliseconds 250
            }
            if (Get-Process -Id $id -ErrorAction SilentlyContinue) {
                Stop-ConError "No se pudo cerrar $nombre (PID $id), que ocupa el puerto $puerto." @(
                    "Ciérralo desde el Administrador de tareas (pestaña Detalles, PID $id) y vuelve a ejecutar.",
                    'Si lo abrió otro usuario o un servicio, ejecuta este script como administrador.'
                )
            }
            Write-Ok "Puerto $($puerto): se cerró $nombre (PID $id)."
        }
        # Espera a que Windows libere el puerto.
        for ($i = 0; $i -lt 20 -and (Get-NetTCPConnection -LocalPort $puerto -State Listen -ErrorAction SilentlyContinue); $i++) {
            Start-Sleep -Milliseconds 250
        }
    }
}

if ($Detener) {
    Write-Host 'GO-GROUP · Detener' -ForegroundColor White
    Write-Paso '1/1' 'Cerrando la API y Expo'
    Set-Content -LiteralPath $ArchivoDetenido -Value (Get-Date -Format o) -Encoding ASCII
    Stop-GoGroup
    Write-Host ''
    Write-Host 'Listo: la API y Expo están cerrados.' -ForegroundColor Green
    Start-Sleep -Seconds 3
    exit 0
}

Write-Host '==============================================' -ForegroundColor White
Write-Host ' GO-GROUP · Arranque rápido' -ForegroundColor White
Write-Host " Carpeta: $Raiz" -ForegroundColor Gray
Write-Host '==============================================' -ForegroundColor White

foreach ($herramienta in @('dotnet', 'node', 'npx')) {
    if (-not (Test-Comando $herramienta)) {
        Stop-ConError "No encontré '$herramienta' en esta computadora." @(
            'Instala lo que falte (README, sección 1): winget install Microsoft.DotNet.SDK.10 y winget install OpenJS.NodeJS.LTS',
            'Cierra esta ventana y vuelve a abrir iniciar.cmd después de instalar.'
        )
    }
}

Write-Paso 'a' 'Cerrando la API y Expo de un arranque anterior (puertos 5080 y 8081)'
Stop-GoGroup
Remove-Item -LiteralPath $ArchivoDetenido -Force -ErrorAction SilentlyContinue

# ---------------------------------------------------------------------------------------------
# b. SQL Server Express
# ---------------------------------------------------------------------------------------------

Write-Paso 'b' 'Revisando SQL Server Express'
$servicio = Get-Service -Name $NombreServicioSql -ErrorAction SilentlyContinue
if (-not $servicio) {
    Stop-ConError "No encontré el servicio de SQL Server Express ($NombreServicioSql)." @(
        'Instálalo: winget install Microsoft.SQLServer.2022.Express (instalación Básica).',
        'Si usas otra instancia, revisa ConnectionStrings:GoGroup en los user-secrets (README 2.1).'
    )
}
if ($servicio.Status -eq 'Running') {
    Write-Ok 'SQL Server Express está corriendo.'
}
else {
    Write-Detalle "Está $($servicio.Status). Iniciándolo..."
    try {
        Start-Service -Name $NombreServicioSql -ErrorAction Stop
    }
    catch {
        Write-Aviso 'Iniciar SQL Server necesita permisos de administrador. Windows te pedirá autorización (UAC).'
        try {
            Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -WindowStyle Hidden `
                -ArgumentList @('-NoProfile', '-Command', "Start-Service -Name 'MSSQL`$SQLEXPRESS'")
        }
        catch {
            Stop-ConError 'No se pudo iniciar SQL Server Express: no se dieron permisos de administrador.' @(
                'Vuelve a ejecutar iniciar.cmd y acepta el aviso de Windows, o',
                "abre PowerShell como administrador y ejecuta: Start-Service 'MSSQL`$SQLEXPRESS', o",
                'abre services.msc, busca "SQL Server (SQLEXPRESS)" y presiona Iniciar.'
            )
        }
    }
    $servicio.Refresh()
    try { $servicio.WaitForStatus('Running', [TimeSpan]::FromSeconds(30)) } catch { }
    if ($servicio.Status -ne 'Running') {
        Stop-ConError "SQL Server Express no arrancó (estado: $($servicio.Status))." @(
            'Ábrelo en services.msc ("SQL Server (SQLEXPRESS)") y revisa el error al iniciarlo.'
        )
    }
    Write-Ok 'SQL Server Express iniciado.'
}

# ---------------------------------------------------------------------------------------------
# c. user-secrets
# ---------------------------------------------------------------------------------------------

Write-Paso 'c' 'Revisando los secretos de la API (user-secrets)'
$r = Invoke-Programa 'dotnet' @('user-secrets', 'list', '--project', $ProyectoApi)
$claves = @($r.Salida | Where-Object { $_ -match '^\s*([^=]+?)\s*=' } | ForEach-Object { $Matches[1] })
$faltan = @('Jwt:Key', 'ConnectionStrings:GoGroup') | Where-Object { $claves -notcontains $_ }
if ($r.Codigo -ne 0 -or $faltan.Count -gt 0) {
    $lista = if ($faltan.Count -gt 0) { $faltan -join ', ' } else { 'Jwt:Key, ConnectionStrings:GoGroup' }
    Stop-ConError "Faltan secretos de la API: $lista." @(
        'Abre PowerShell en la carpeta backend y ejecuta (README 2.1):',
        '  dotnet user-secrets set "Jwt:Key" "<clave aleatoria de 32 caracteres o más>" --project GoGroup.Api',
        '  dotnet user-secrets set "ConnectionStrings:GoGroup" "Server=localhost\SQLEXPRESS;Database=GoGroup;Trusted_Connection=True;TrustServerCertificate=True" --project GoGroup.Api',
        'Después vuelve a abrir iniciar.cmd.'
    )
}
Write-Ok 'Jwt:Key y ConnectionStrings:GoGroup configurados.'
if ($claves -notcontains 'Seed:AdminPassword') {
    Write-Aviso 'Falta Seed:AdminPassword: el administrador (admin@gogroup.mx) no podrá iniciar sesión con contraseña.'
    Write-Detalle 'Para configurarla: dotnet user-secrets set "Seed:AdminPassword" "<12+ caracteres con letras y números>" --project GoGroup.Api'
}

# ---------------------------------------------------------------------------------------------
# d. IP de la computadora y mobile/.env
# ---------------------------------------------------------------------------------------------

Write-Paso 'd' 'Detectando la IP de esta computadora en la red'
$patronVirtual = 'VirtualBox|Hyper-V|vEthernet|WSL|VMware|Virtual|Loopback|TAP-|Bluetooth|ZeroTier|Tailscale'
$redes = @(Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object {
        $_.IPv4DefaultGateway -and $_.NetAdapter -and $_.NetAdapter.Status -eq 'Up' -and
        (("$($_.InterfaceAlias) $($_.InterfaceDescription)") -notmatch $patronVirtual) -and
        ($_.IPv4Address | Where-Object { $_.IPAddress -notlike '169.254.*' })
    })
$wifi = @($redes | Where-Object { $_.InterfaceAlias -match 'Wi-?Fi|WLAN|Inal' -or "$($_.NetAdapter.PhysicalMediaType)" -match '802\.11' })
$red = if ($wifi.Count -gt 0) { $wifi[0] } elseif ($redes.Count -gt 0) { $redes[0] } else { $null }
if (-not $red) {
    Stop-ConError 'No encontré una conexión de red activa (Wi-Fi o cable con puerta de enlace).' @(
        'Conecta la computadora al Wi-Fi (el mismo al que se conectará el celular) y vuelve a ejecutar.'
    )
}
$ip = ($red.IPv4Address | Where-Object { $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1).IPAddress
if ($wifi.Count -eq 0) {
    Write-Aviso "No hay Wi-Fi activo; uso la red cableada '$($red.InterfaceAlias)'. El celular debe estar en la misma red (mismo router)."
}
Write-Ok "IP detectada: $ip ($($red.InterfaceAlias))"
$urlApi = "http://$($ip):$PuertoApi"

$archivoEnv = Join-Path $Mobile '.env'
if (-not (Test-Path -LiteralPath $archivoEnv)) {
    $ejemplo = Join-Path $Mobile '.env.example'
    if (-not (Test-Path -LiteralPath $ejemplo)) {
        Stop-ConError 'No existe mobile/.env ni mobile/.env.example.' @('Actualiza el repositorio (git pull) y vuelve a ejecutar.')
    }
    Copy-Item -LiteralPath $ejemplo -Destination $archivoEnv
    Write-Ok 'mobile/.env creado a partir de .env.example.'
}
# Se lee y se escribe en UTF-8 conservando el BOM si el archivo lo tenía y sus finales de línea.
$bytes = [System.IO.File]::ReadAllBytes($archivoEnv)
$conBom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
$texto = [System.IO.File]::ReadAllText($archivoEnv, [System.Text.Encoding]::UTF8)
$saltoLinea = if ($texto -match "`r`n") { "`r`n" } else { "`n" }
$lineaApi = "EXPO_PUBLIC_API_URL=$urlApi"
if ($texto -match '(?m)^EXPO_PUBLIC_API_URL=') {
    $nuevo = [regex]::Replace($texto, '(?m)^EXPO_PUBLIC_API_URL=[^\r\n]*', $lineaApi)
}
else {
    $nuevo = $texto.TrimEnd("`r", "`n") + $saltoLinea + $lineaApi + $saltoLinea
}
if ($nuevo -ne $texto) {
    [System.IO.File]::WriteAllText($archivoEnv, $nuevo, (New-Object System.Text.UTF8Encoding($conBom)))
    Write-Ok "mobile/.env actualizado: $lineaApi"
}
else {
    Write-Ok "mobile/.env ya tenía $lineaApi"
}

# ---------------------------------------------------------------------------------------------
# e. Firewall
# ---------------------------------------------------------------------------------------------

Write-Paso 'e' 'Revisando la regla del firewall para los puertos 5080 y 8081'
$comandoRegla = "New-NetFirewallRule -DisplayName '$ReglaFirewall' -Direction Inbound -Protocol TCP -LocalPort $PuertoApi,$PuertoMetro -Action Allow -Profile Any"
$regla = @(Get-NetFirewallRule -DisplayName $ReglaFirewall -ErrorAction SilentlyContinue | Where-Object { $_.Enabled -eq 'True' })
if ($regla.Count -gt 0) {
    Write-Ok "La regla '$ReglaFirewall' existe y está activa."
}
else {
    Write-Aviso 'No existe la regla. Windows pedirá permisos de administrador (UAC) solo para crearla.'
    try {
        Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -WindowStyle Hidden `
            -ArgumentList @('-NoProfile', '-Command', "$comandoRegla | Out-Null")
    }
    catch { }
    if (@(Get-NetFirewallRule -DisplayName $ReglaFirewall -ErrorAction SilentlyContinue).Count -gt 0) {
        Write-Ok 'Regla del firewall creada.'
    }
    else {
        Write-Aviso 'No se creó la regla (se canceló el permiso). La API funciona en esta computadora, pero el celular NO podrá conectarse.'
        Write-Detalle 'Vuelve a ejecutar iniciar.cmd y acepta el aviso, o en PowerShell como administrador:'
        Write-Detalle "  $comandoRegla"
    }
}

# ---------------------------------------------------------------------------------------------
# f. Migraciones
# ---------------------------------------------------------------------------------------------

Write-Paso 'f' 'Aplicando las migraciones de la base de datos (dotnet ef database update)'
Push-Location -LiteralPath $Backend
try {
    $r = Invoke-Programa 'dotnet' @('tool', 'restore')
    if ($r.Codigo -ne 0) {
        $r.Salida | Select-Object -Last 15 | ForEach-Object { Write-Detalle $_ }
        Stop-ConError 'No se pudo restaurar la herramienta dotnet-ef.' @('Revisa tu conexión a internet y vuelve a ejecutar.')
    }
    $r = Invoke-Programa 'dotnet' @('ef', 'database', 'update', '--project', 'GoGroup.Api')
    if ($r.Codigo -ne 0) {
        $r.Salida | Select-Object -Last 20 | ForEach-Object { Write-Detalle $_ }
        Stop-ConError 'Falló la actualización de la base de datos.' @(
            'Lee las líneas de arriba: un error de compilación se corrige en el código;',
            'un error de conexión indica que SQL Server no responde o que ConnectionStrings:GoGroup está mal (README 2.1).'
        )
    }
    $aplicadas = @($r.Salida | Where-Object { $_ -match "Applying migration|Aplicando la migraci" })
    if ($aplicadas.Count -gt 0) { Write-Ok "Migraciones aplicadas: $($aplicadas.Count)." } else { Write-Ok 'La base de datos ya estaba al día.' }
}
finally {
    Pop-Location
}

# ---------------------------------------------------------------------------------------------
# f2. Ajustes de SQL Server (memoria)
# ---------------------------------------------------------------------------------------------

Write-Paso 'f2' "Ajustando SQL Server: AUTO_CLOSE apagado y máximo $MemoriaSqlMb MB de memoria"
# Va después de las migraciones porque la primera vez la base todavía no existe.
$conexionSql = New-Object System.Data.SqlClient.SqlConnection 'Server=localhost\SQLEXPRESS;Database=master;Integrated Security=True;Connect Timeout=30'
try {
    $conexionSql.Open()
    $orden = $conexionSql.CreateCommand()
    $orden.CommandTimeout = 60
    $cambios = 0
    $orden.CommandText = "SELECT CAST(is_auto_close_on AS int) FROM sys.databases WHERE name = 'GoGroup'"
    if ([int]$orden.ExecuteScalar() -eq 1) {
        # Con AUTO_CLOSE, SQL Server cierra la base entre peticiones y reabrirla es lento o falla con poca RAM.
        $orden.CommandText = 'ALTER DATABASE GoGroup SET AUTO_CLOSE OFF'
        [void]$orden.ExecuteNonQuery()
        $cambios++
    }
    $orden.CommandText = "SELECT CAST(value_in_use AS int) FROM sys.configurations WHERE name = 'max server memory (MB)'"
    if ([int]$orden.ExecuteScalar() -ne $MemoriaSqlMb) {
        $orden.CommandText = "EXEC sp_configure 'show advanced options', 1; RECONFIGURE; EXEC sp_configure 'max server memory (MB)', $MemoriaSqlMb; RECONFIGURE; EXEC sp_configure 'show advanced options', 0; RECONFIGURE;"
        [void]$orden.ExecuteNonQuery()
        $cambios++
    }
    if ($cambios -gt 0) { Write-Ok 'SQL Server ajustado (no hizo falta reiniciarlo).' } else { Write-Ok 'SQL Server ya estaba ajustado.' }
}
catch {
    # No es indispensable para arrancar: se avisa y se sigue.
    Write-Aviso "No se pudo ajustar SQL Server: $($_.Exception.GetBaseException().Message)"
    Write-Detalle 'Necesita un usuario administrador (sysadmin) de SQL Server. Abre SSMS con el usuario que lo instaló y ejecuta:'
    Write-Detalle "  ALTER DATABASE GoGroup SET AUTO_CLOSE OFF; EXEC sp_configure 'show advanced options', 1; RECONFIGURE; EXEC sp_configure 'max server memory (MB)', $MemoriaSqlMb; RECONFIGURE;"
}
finally {
    $conexionSql.Dispose()
}

# ---------------------------------------------------------------------------------------------
# g. API en una ventana aparte
# ---------------------------------------------------------------------------------------------

Write-Paso 'g' 'Levantando la API (perfil lan) en una ventana aparte'
$comandoApi = @"
`$Host.UI.RawUI.WindowTitle = 'GO-GROUP - API (puerto $PuertoApi)'
Set-Location -LiteralPath '$($Backend -replace "'", "''")'
dotnet run --project GoGroup.Api --launch-profile lan
Write-Host ''
Write-Host 'La API se detuvo. Puedes cerrar esta ventana.' -ForegroundColor Yellow
"@
$ventanaApi = Start-Process -FilePath 'powershell.exe' -PassThru `
    -ArgumentList @('-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $comandoApi)
Set-Content -LiteralPath $ArchivoVentanaApi -Value $ventanaApi.Id -Encoding ASCII

$urlSwaggerLocal = "http://localhost:$PuertoApi/swagger/index.html"
$limite = (Get-Date).AddSeconds($SegundosMaximosApi)
$lista = $false
Write-Host '           Esperando a que responda' -NoNewline -ForegroundColor Gray
while ((Get-Date) -lt $limite) {
    try {
        $respuesta = Invoke-WebRequest -Uri $urlSwaggerLocal -UseBasicParsing -TimeoutSec 3
        if ($respuesta.StatusCode -eq 200) { $lista = $true; break }
    }
    catch { }
    if ($ventanaApi.HasExited) { break }
    Write-Host '.' -NoNewline -ForegroundColor Gray
    Start-Sleep -Seconds 2
}
Write-Host ''
if (-not $lista) {
    $motivo = if ($ventanaApi.HasExited) { 'la ventana de la API se cerró' } else { "no respondió en $SegundosMaximosApi segundos" }
    Stop-ConError "La API no arrancó: $motivo." @(
        "Revisa el error en la ventana 'GO-GROUP - API' (compilación, base de datos o secretos).",
        'Corrige el problema y vuelve a ejecutar iniciar.cmd (cierra lo que haya quedado abierto).'
    )
}
Write-Ok "La API responde: $urlSwaggerLocal"

# ---------------------------------------------------------------------------------------------
# Opción -Demo: datos de demostración
# ---------------------------------------------------------------------------------------------

if ($Demo) {
    Write-Paso 'demo' 'Cargando los datos de demostración'
    $python = @('python', 'py') | Where-Object { Test-Comando $_ } | Select-Object -First 1
    if (-not $python) {
        Stop-ConError 'No encontré Python para cargar la demo.' @('Instálalo: winget install Python.Python.3.12', 'O arranca sin demo con iniciar.cmd.')
    }
    $passwordDemo = $env:GOGROUP_DEMO_PASSWORD
    $cuentas = Join-Path $Raiz 'docs\fase-final\CUENTAS_DEMO.md'
    if (-not $passwordDemo -and (Test-Path -LiteralPath $cuentas)) {
        $m = [regex]::Match([System.IO.File]::ReadAllText($cuentas, [System.Text.Encoding]::UTF8), 'GOGROUP_DEMO_PASSWORD\s*=\s*"([^"]+)"')
        if ($m.Success) { $passwordDemo = $m.Groups[1].Value; Write-Detalle 'Contraseña de demo tomada de docs/fase-final/CUENTAS_DEMO.md.' }
    }
    if (-not $passwordDemo) {
        $segura = Read-Host 'Contraseña de las cuentas de demo (ver CUENTAS_DEMO.md)' -AsSecureString
        $passwordDemo = [System.Net.NetworkCredential]::new('', $segura).Password
    }
    if (-not $passwordDemo) {
        Stop-ConError 'Falta la contraseña de las cuentas de demo.' @('Crea docs/fase-final/CUENTAS_DEMO.md o define la variable GOGROUP_DEMO_PASSWORD.')
    }
    $env:GOGROUP_DEMO_PASSWORD = $passwordDemo
    $env:PYTHONIOENCODING = 'utf-8'
    $r = Invoke-Programa $python @((Join-Path $Raiz 'docs\fase-final\cargar-demo.py'), "http://localhost:$PuertoApi")
    $r.Salida | ForEach-Object { Write-Detalle $_ }
    if ($r.Codigo -ne 0) {
        Stop-ConError 'No se pudieron cargar los datos de demo.' @(
            'Lee el mensaje de arriba. Si las cuentas ya existían con otra contraseña, revisa CUENTAS_DEMO.md.',
            'Puedes arrancar sin demo con iniciar.cmd.'
        )
    }
    Write-Ok 'Datos de demo listos. Ojo: el pase de lista de la demo dura 2 horas.'
}

# ---------------------------------------------------------------------------------------------
# h-i. Resumen y Expo
# ---------------------------------------------------------------------------------------------

if (-not (Test-Path -LiteralPath (Join-Path $Mobile 'node_modules'))) {
    Write-Paso 'npm' 'Instalando las dependencias de la app (solo la primera vez)'
    Push-Location -LiteralPath $Mobile
    try {
        $r = Invoke-Programa 'npm' @('install')
        if ($r.Codigo -ne 0) {
            $r.Salida | Select-Object -Last 15 | ForEach-Object { Write-Detalle $_ }
            Stop-ConError 'Falló npm install.' @('Revisa tu conexión a internet y vuelve a ejecutar.')
        }
    }
    finally { Pop-Location }
}

Write-Host ''
Write-Host '==============================================' -ForegroundColor Green
Write-Host ' GO-GROUP está listo' -ForegroundColor Green
Write-Host '==============================================' -ForegroundColor Green
Write-Host "  IP detectada : $ip ($($red.InterfaceAlias))"
Write-Host "  API          : $urlApi"
Write-Host "  Swagger      : $urlApi/swagger"
if ($Demo) { Write-Host '  Demo         : cargada (cuentas en docs/fase-final/CUENTAS_DEMO.md)' }
Write-Host ''
Write-Host '  Conecta el celular al MISMO Wi-Fi que esta computadora,' -ForegroundColor Yellow
Write-Host '  abre Expo Go y escanea el QR que aparece abajo.' -ForegroundColor Yellow
Write-Host '  Para detener todo: detener.cmd (o Ctrl+C aquí y cierra la ventana de la API).' -ForegroundColor Gray
Write-Host ''

Write-Paso 'h' 'Arrancando Expo con caché limpia (aquí aparecerá el QR)'
# El QR usa la misma IP detectada (evita que Expo elija una red virtual).
$env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
Set-Location -LiteralPath $Mobile
$anterior = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
& npx expo start -c
$codigoExpo = $LASTEXITCODE
$ErrorActionPreference = $anterior
if (Test-Path -LiteralPath $ArchivoDetenido) {
    Remove-Item -LiteralPath $ArchivoDetenido -Force -ErrorAction SilentlyContinue
    Write-Host ''
    Write-Host 'Expo se detuvo con detener.cmd. Puedes cerrar esta ventana.' -ForegroundColor Green
    exit 0
}
if ($codigoExpo -ne 0) {
    Stop-ConError "Expo terminó con un error (código $codigoExpo)." @(
        'Lee el mensaje de arriba. Si el puerto 8081 estaba ocupado, ejecuta detener.cmd y vuelve a abrir iniciar.cmd.',
        'Si faltan dependencias: abre PowerShell en la carpeta mobile y ejecuta npm install.'
    )
}
