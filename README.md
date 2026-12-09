# GO-GROUP

Aplicación móvil para organizar viajes individuales o en grupo (2 a 8 personas): itinerario, notas,
gastos compartidos con gastos opcionales, vaca, votaciones, pase de lista y catálogo de viajes recomendados.

Proyecto final de **Programación de Dispositivos Móviles** (UAdeO · Ingeniería en Software · J305).
Equipo: Jose Galván Beltrán y Jesús Adrián Isaguirre Ramírez.

| Carpeta | Contenido |
|---|---|
| `backend/` | API REST en ASP.NET Core (.NET 10), 3 capas, EF Core + SQL Server, pruebas xUnit |
| `mobile/` | App en React Native con Expo (SDK 58) + TypeScript, NativeWind, Reanimated y lucide (íconos) |
| `docs/` | Documentación general v1.3, resúmenes por semana y de la fase final, prototipos, colecciones de Postman y scripts de verificación |

**Estado:** de los 17 requerimientos funcionales, 13 están completos y 4 a medias (Google, foto de perfil propia,
varios organizadores y vista de calendario). De los 7 nuevos de la v1.3 (RF-18 a RF-24) están hechos RF-22 (lista de
equipaje), RF-21 (convertidor de monedas), RF-18 (mapa del itinerario), RF-23 (itinerario con IA), RF-24 (asistente del viaje), RF-19 (notificaciones push) y RF-20 (widget de Android).
En total: 60 endpoints, 31 pantallas y 148 casos de prueba xUnit. Pendientes y hallazgos: `docs/auditoria/AUDITORIA.md`. El detalle por bloque está en `docs/fase-final/RESUMEN.md`.

---

## Arranque rápido

Con los requisitos instalados (sección 1) y los secretos configurados una vez (sección 2.1), todo se
arranca con **doble clic** desde la carpeta del repositorio, en cualquier computadora:

| Archivo | Qué hace |
|---|---|
| `iniciar.cmd` | Arranca todo y muestra el QR de Expo. |
| `iniciar-demo.cmd` | Igual, pero antes carga los datos de demostración (`cargar-demo.py`; el pase de lista dura 2 horas). Toma la contraseña de `docs/fase-final/CUENTAS_DEMO.md` o de `GOGROUP_DEMO_PASSWORD`, y si no la encuentra la pide. |
| `detener.cmd` | Cierra la API y Expo. |

Lo único que haces tú: conectar el celular **al mismo Wi-Fi** que la computadora, abrir **Expo Go** y escanear el QR.

`iniciar.cmd` ejecuta `iniciar.ps1` (PowerShell 5.1, sin cambiar la política de ejecución de Windows) y hace, en orden:

1. Cierra la API y Expo que hayan quedado abiertos (puertos 5080 y 8081).
2. Revisa SQL Server Express (`MSSQL$SQLEXPRESS`) y lo inicia si está detenido; si hacen falta permisos, Windows los pide (UAC).
3. Revisa los user-secrets `Jwt:Key` y `ConnectionStrings:GoGroup`; si faltan, explica cómo crearlos y se detiene. Avisa si falta `Seed:AdminPassword`.
4. Detecta la IP del Wi-Fi (ignora VirtualBox, WSL, Hyper-V y similares) y la escribe en `EXPO_PUBLIC_API_URL` de `mobile/.env` (lo crea desde `.env.example` si no existe; conserva UTF-8 y los finales de línea).
5. Revisa la regla del firewall "GO-GROUP (API y Metro)"; si no existe, pide permisos de administrador **solo** para crearla.
6. Aplica las migraciones pendientes (`dotnet ef database update`) y ajusta SQL Server: `AUTO_CLOSE` apagado y 1 GB de memoria máxima (necesita ser administrador de SQL Server; si no, avisa y continúa).
7. Abre la API (perfil `lan`) en una ventana aparte y espera a que Swagger responda (máximo 150 s).
8. Muestra un resumen (IP, URL de la API y de Swagger) y arranca Expo con caché limpia en la misma ventana (`npx expo start -c`), con el QR apuntando a la IP detectada.

Si algo falla, la ventana se queda abierta con el error y los pasos para resolverlo. También se puede ejecutar
desde PowerShell: `powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 [-Demo]`.

---

## 1. Requisitos

| Herramienta | Versión | Instalación (Windows) |
|---|---|---|
| .NET SDK | 10.0.x | `winget install Microsoft.DotNet.SDK.10` |
| SQL Server | 2022 Express | `winget install Microsoft.SQLServer.2022.Express` (instalación "Básica") |
| Node.js | 20 o superior | `winget install OpenJS.NodeJS.LTS` |
| Git | cualquiera | `winget install Git.Git` |
| Expo Go | la más reciente | Play Store (celular Android) |

`dotnet-ef` **no** hace falta instalarlo globalmente: el repositorio trae un manifiesto de herramientas
(`backend/dotnet-tools.json`) con la versión 10 y se restaura con `dotnet tool restore`.
`backend/global.json` fija el SDK 10, aunque tengas otras versiones instaladas.

---

## 2. Backend (API)

### 2.1 Secretos (solo la primera vez)

Los secretos **nunca** se suben al repositorio; se guardan con *user-secrets* (ver
`backend/GoGroup.Api/appsettings.Development.example.json`).

```powershell
cd backend
dotnet tool restore

# Clave del JWT (mínimo 32 caracteres). Para generar una aleatoria:
$clave = [Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
dotnet user-secrets set "Jwt:Key" $clave --project GoGroup.Api

# Cadena de conexión a SQL Server Express (autenticación de Windows)
dotnet user-secrets set "ConnectionStrings:GoGroup" "Server=localhost\SQLEXPRESS;Database=GoGroup;Trusted_Connection=True;TrustServerCertificate=True" --project GoGroup.Api

# (Opcional) Client IDs de Google separados por coma; vacío = Google deshabilitado
dotnet user-secrets set "Google:ClientId" "" --project GoGroup.Api

# Contraseña del administrador semilla (mínimo 12 caracteres con letras y números).
# Cada máquina (PC y laptop) tiene la suya; la API la aplica al arrancar.
dotnet user-secrets set "Seed:AdminPassword" "<tu-contraseña-de-admin>" --project GoGroup.Api

# (Opcional) Clave de la API de Anthropic para las funciones con IA (RF-23 y RF-24). Sin ella, la IA responde 503
# con un mensaje claro y el resto de la app funciona igual. NUNCA va en la app, en appsettings ni en el repositorio.
dotnet user-secrets set "Anthropic:ApiKey" "<tu-clave-de-anthropic>" --project GoGroup.Api
```

**IA (RF-23).** El modelo se cambia en `appsettings.json` (`Anthropic:Model`, por defecto `claude-sonnet-5-5`),
junto con el tiempo límite (`SegundosLimite`, 60) y los usos por usuario al día (`UsosPorDia`, 5).

**Contraseña del administrador.** No está en el código ni en el repositorio: la API la lee de
`Seed:AdminPassword` (user-secrets) o de la variable de entorno `Seed__AdminPassword` y, al arrancar,
guarda su hash BCrypt en la base de esa máquina. Si no está configurada, el administrador no puede iniciar
sesión con contraseña (el hash que trae la migración se invalida). Para cambiarla: vuelve a ejecutar el
`user-secrets set` y reinicia la API. Para verla en tu máquina: `dotnet user-secrets list --project GoGroup.Api`.

### 2.2 Base de datos

```powershell
cd backend
dotnet ef database update --project GoGroup.Api
```

Crea la base `GoGroup` con las 16 tablas, sus restricciones y los datos semilla:

- El administrador del panel (rol Admin). Su contraseña sale de `Seed:AdminPassword` (ver §2.1).
- 3 plantillas del catálogo (Mazatlán, Barrancas del Cobre y CDMX) con 19 actividades y costos **estimados**.

### 2.3 Ejecutar

```powershell
cd backend
dotnet run --project GoGroup.Api --launch-profile lan     # http://0.0.0.0:5080 (para el celular)
# o
dotnet run --project GoGroup.Api --launch-profile https   # https://localhost:7001 (abre Swagger)
```

- Swagger: <http://localhost:5080/swagger>. Para probar los endpoints protegidos, haz login, copia el `token`,
  presiona **Authorize** y pégalo, sin escribir "Bearer".
- CORS está abierto **solo** en el entorno Development. En producción se fuerzan HTTPS y HSTS.
- Los comprobantes de la vaca se guardan en `backend/GoGroup.Api/wwwroot/uploads/comprobantes` (fuera de Git)
  y solo se descargan desde `GET /api/aportaciones/{id}/comprobante` con sesión de un integrante del viaje.
  La carpeta se puede cambiar con `Almacenamiento:RutaLocal`.

### 2.4 Pruebas y verificación

```powershell
cd backend
dotnet test                                   # 148 casos xUnit (dos usan SQL Server real y se omiten si no está)
dotnet test --filter "Categoria!=Integracion" # solo las unitarias (146, segundos; sin SQL Server)
```

Con la API encendida (Python 3 y Git Bash):

```bash
python docs/fase-final/verificar-gastos.py http://localhost:5080              # 20 casos
python docs/fase-final/verificar-pendientes.py http://localhost:5080          # 19 casos
python docs/fase-final/verificar-catalogo-votaciones.py http://localhost:5080 # 37 casos
python docs/fase-final/verificar-vaca-pase-admin.py http://localhost:5080     # 57 casos (multipart; admin con GOGROUP_ADMIN_PASSWORD)
python docs/fase-final/verificar-accesorios.py http://localhost:5080          # 11 casos
python docs/fase-final/verificar-equipaje.py http://localhost:5080            # 29 casos (RF-22)
python docs/fase-final/verificar-monedas.py http://localhost:5080             # 8 casos (RF-21; opciones sin internet en el script)
python docs/fase-final/verificar-mapa.py http://localhost:5080                # 24 casos (RF-18; la búsqueda necesita internet)
python docs/fase-final/verificar-push.py http://localhost:5080                # 17 casos (RF-19; los avisos de prueba van a Expo)
python docs/fase-final/verificar-ia.py http://localhost:5080                  # 20 casos sin gastar saldo (RF-23/24); --con-ia: 34, una propuesta y una pregunta reales
python docs/semana3/verificar-itinerario.py http://localhost:5080             # 13 casos
bash docs/semana2/verificar-flujo.sh http://localhost:5080                    # flujo de la semana 2 con curl
python docs/fase-final/verificar-feria.py http://localhost:5080               # 29 casos; córrelo al final y solo
```

La API limita los intentos por minuto (login, registro, códigos y subidas). Para correr varios scripts seguidos o
la colección de Postman, arráncala con límites altos: en PowerShell, antes de `dotnet run`,
`$env:Limites__Registro=1000; $env:Limites__Login=1000; $env:Limites__Unirse=1000; $env:Limites__Subidas=1000`.

En Postman: **Import** → `docs/postman/GO-GROUP_FaseFinal.postman_collection.json` → *Run collection*
(75 peticiones; se regenera con `python docs/postman/generar_fase_final.py`). Antes de correrla, llena la
variable de colección `adminPassword` (no se guarda en el repositorio). La petición "Registrar aportación con
foto" pide elegir una imagen a mano. La colección de la semana 2 sigue en `docs/postman/`.

### 2.5 Datos de demostración

```powershell
$env:GOGROUP_DEMO_PASSWORD = "<contraseña de las cuentas de demo>"
python docs/fase-final/cargar-demo.py http://localhost:5080
```

Crea 4 usuarios de demostración con avatares y accesorios; el viaje grupal "Mazatlán con la banda" (desde la plantilla del catálogo) con gastos,
un pago, la vaca con comprobantes, votaciones, notas y un pase de lista activo; y el viaje individual
"Mochilazo a Oaxaca". Se puede volver a ejecutar: reemplaza los viajes de demo.

En el login, **"Probar la demo"** entra a ese viaje sin registrarse y en modo de solo lectura. Solo funciona con la
API en el perfil `lan` (el de `iniciar.cmd`) y con la demo cargada.

Los correos y contraseñas de las cuentas de demo están en `docs/fase-final/CUENTAS_DEMO.md`, que **no se sube
al repositorio** (está en `.gitignore`); pásalo por un canal privado.

Antes de la exposición, para quitar los usuarios `@prueba.mx` que dejan los scripts de verificación
(**solo en la base de desarrollo**):

```powershell
sqlcmd -S localhost\SQLEXPRESS -d GoGroup -E -f 65001 -i docs\fase-final\limpiar-pruebas.sql
```

---

## 3. App móvil (Expo Go)

### 3.1 Configurar la URL de la API

```powershell
cd mobile
copy .env.example .env
ipconfig     # busca la "Dirección IPv4" de tu Wi-Fi o Ethernet (ej. 192.168.100.237)
```

Edita `.env` (`EXPO_PUBLIC_API_URL=http://TU_IP:5080`). En el celular **no** funciona `localhost`,
porque se refiere al propio celular.

### 3.2 Permitir la conexión en el firewall (una sola vez, PowerShell **como administrador**)

Si tu red de Windows está marcada como "Pública", el firewall bloquea al celular:

```powershell
New-NetFirewallRule -DisplayName "GO-GROUP (API y Metro)" -Direction Inbound -Protocol TCP -LocalPort 5080,8081 -Action Allow
```

### 3.3 Ejecutar

```powershell
cd mobile
npm install
npx expo start          # escanea el QR con Expo Go (celular y PC en la misma red)
```

Si el QR no conecta por la red, prueba con `npx expo start --tunnel`. Ojo: con el túnel, la API sigue
necesitando la IP local, así que el celular debe estar en la misma red Wi-Fi.

Otros comandos: `npm run typecheck` (TypeScript), `npx expo-doctor` (diagnóstico de dependencias).

### 3.4 Inicio de sesión con Google

> **BLOQUEADO: no configures los client IDs todavía.** Falta corregir el hallazgo S-01 de `docs/auditoria/AUDITORIA.md`
> (alguien puede registrar el correo de otra persona y conservar el acceso cuando ella entre con Google).

El botón "Continuar con Google" aparece **deshabilitado** mientras no haya client IDs en `.env`.

1. Entra a <https://console.cloud.google.com/> y crea un proyecto (por ejemplo, "GO-GROUP").
2. **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo *Externo*, nombre "GO-GROUP", tu correo
   de soporte, y agrega tu cuenta como *usuario de prueba*.
3. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - **Aplicación web** → copia el ID en `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
   - **Android** → nombre del paquete `com.gogroup.app` y la huella SHA-1 de tu keystore
     (con EAS: `npx eas-cli@latest credentials`; en local: `keytool -list -v -keystore <ruta> -alias <alias>`).
     Copia el ID en `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`.
   - (Opcional) **iOS** → bundle ID `com.gogroup.app` → `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
4. Registra en la API **los mismos** client IDs, separados por coma (son la audiencia válida del `id_token`):
   `dotnet user-secrets set "Google:ClientId" "<web>,<android>" --project GoGroup.Api`.
5. Reinicia la API y Expo (`npx expo start -c`).

> **Limitación de Expo Go:** Google solo acepta redirecciones hacia el paquete de la propia app
> (`com.gogroup.app`) y Expo Go usa el suyo, así que el flujo de Google en Android se prueba con un
> *development build* (`npx expo run:android` o `npx eas-cli@latest build --profile development`).
> El correo y la contraseña sí funcionan en Expo Go.

---

### 3.5 APK para Android (EAS Build)

El proyecto de EAS es `@panzzer83/go-group` y el paquete es `com.gogroup.app`. El perfil `preview` de
`mobile/eas.json` genera un APK que se instala directo, sin la Play Store.

```powershell
cd mobile
npx eas-cli build -p android --profile preview    # unos 15-20 min; al final da el enlace de descarga
```

- **IP de la API:** el APK trae la de `EXPO_PUBLIC_API_URL` en el perfil `preview`. Si la laptop cambia de red, se
  corrige desde la app (**Servidor**, abajo del login o en **Perfil**) sin recompilar. El APK permite HTTP en la red
  local.
- **Variables de EAS** (`npx eas-cli env:list --environment preview`), nunca en el repositorio:
  - `GOOGLE_SERVICES_JSON`: archivo de Firebase para las notificaciones (RF-19). Ya está subido.
  - `GOOGLE_MAPS_API_KEY`: clave de Google Maps (RF-18). Sin ella, el APK muestra la lista del día en lugar del mapa.
    Para crearla:

    ```powershell
    npx eas-cli env:create --name GOOGLE_MAPS_API_KEY --value "<clave>" --environment preview --visibility secret
    ```

- **Cuenta de servicio de Firebase (FCM V1)**, para que Expo pueda entregar los avisos en Android. Se sube una vez
  con el menú interactivo:

  ```powershell
  cd mobile
  npx eas-cli credentials -p android
  # preview → Google Service Account → Manage your Google Service Account Key for Push Notifications (FCM V1)
  # → Set up a Google Service Account Key for Push Notifications (FCM V1) → Upload a new service account key
  # → escribe la ruta del .json de la cuenta de servicio
  ```

- **Widget (RF-20):** en el celular, mantener presionada la pantalla de inicio → Widgets → GO-GROUP.
- En **Expo Go** no hay notificaciones push ni widget; todo lo demás funciona igual.

## 4. Ramas de Git

- `main`: versión estable (entrega final).
- `develop`: integración.
- `feature/<bloque>`: una por bloque, integrada en `develop` sin squash (por ejemplo, `feature/gastos`,
  `feature/catalogo-votaciones-ruleta` o `feature/vaca-pase-lista-admin`).

Los commits usan el formato convencional en español: `feat(mobile): …`, `fix(backend): …`, `docs: …`.

---

## 5. Documentación

- `docs/Documentacion_General_GO-GROUP_v1.2.pdf`: documento general vigente (requerimientos, arquitectura, API, BD).
- `docs/Semana1_GO-GROUP.pdf`: versión 1.0 del documento.
- `docs/semana2/RESUMEN_SEMANA2.md` y `docs/semana3/RESUMEN_SEMANA3.md`: resúmenes de las semanas 2 y 3.
- `docs/fase-final/RESUMEN.md`: bloques de la fase final (gastos, modo individual, catálogo, votaciones, ruleta,
  vaca, pase de lista, administración, pulido visual y cierre), con endpoints, pantallas, pruebas, qué probar en
  el celular, capturas y los cambios respecto al documento v1.2.
- `docs/prototipos/GoGroupInicio.jsx`: prototipo web de la pantalla de Inicio (guía visual).
- `docs/postman/`: colecciones de la semana 2 y de la fase final.

---

## 6. Créditos y licencias de recursos

- **Textura de la Tierra** (`mobile/assets/planeta/tierra.webp`): mapa equirectangular *"Whole world – land and oceans"*,
  NASA Earth Observatory / NASA Goddard Space Flight Center. **Dominio público** (obra del gobierno de EE. UU.).
  Se obtuvo de [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans.jpg)
  y se redujo a 1024 × 512 en WebP (58 KB). Imágenes de la NASA: <https://visibleearth.nasa.gov/>.
- **Íconos:** [Lucide](https://lucide.dev) (licencia ISC).
- **Tipografía:** Plus Jakarta Sans (SIL Open Font License), vía `@expo-google-fonts/plus-jakarta-sans`.
- **Avatares de animales y accesorios:** ilustraciones SVG propias del proyecto (`mobile/src/components/ui/AvatarAnimal.tsx`
  y `AccesoriosAvatar.tsx`).
