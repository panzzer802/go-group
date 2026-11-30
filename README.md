# GO-GROUP ✈️

Aplicación móvil para organizar viajes individuales o en grupo (2 a 8 personas): itinerario, notas,
gastos compartidos con gastos opcionales, vaca, votaciones, pase de lista y catálogo de viajes recomendados.

Proyecto final de **Programación de Dispositivos Móviles** (UAdeO · Ingeniería en Software · J305).
Equipo: Jose Galván Beltrán y Jesús Adrián Isaguirre Ramírez.

| Carpeta | Contenido |
|---|---|
| `backend/` | API REST en ASP.NET Core (.NET 10), 3 capas, EF Core + SQL Server, pruebas xUnit |
| `mobile/` | App en React Native con Expo (SDK 58) + TypeScript, NativeWind, Reanimated y lucide (íconos) |
| `docs/` | Documentación por semana, prototipos, colección de Postman |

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
```

### 2.2 Base de datos

```powershell
cd backend
dotnet ef database update --project GoGroup.Api
```

Crea la base `GoGroup` con las 16 tablas, sus restricciones y los datos semilla:

- Administrador: `admin@gogroup.mx` / `AdminGoGroup2026` (**solo para desarrollo; cámbiala antes de publicar**).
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

### 2.4 Pruebas y verificación

```powershell
cd backend
dotnet test                                   # 28 pruebas unitarias (xUnit + EF Core InMemory)
```

Con la API encendida:

```bash
bash docs/semana2/verificar-flujo.sh http://localhost:5080   # flujo completo con curl (Git Bash)
npx newman run docs/postman/GO-GROUP_Semana2.postman_collection.json   # misma colección que Postman
```

En Postman: **Import** → `docs/postman/GO-GROUP_Semana2.postman_collection.json` → *Run collection*.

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

## 4. Ramas de Git

- `main`: versión estable (se actualiza al cerrar cada semana).
- `develop`: integración.
- `feature/<módulo>`: una por funcionalidad (por ejemplo, `feature/semana2-backend` y `feature/semana2-mobile`).

Los commits usan el formato convencional en español: `feat(mobile): …`, `fix(backend): …`, `docs: …`.

---

## 5. Documentación

- `docs/Semana1_GO-GROUP.pdf`: requerimientos, arquitectura, endpoints, BD y plan de trabajo.
- `docs/semana2/RESUMEN_SEMANA2.md`: qué se hizo en la semana 2 y cómo funciona, más evidencias y control de cambios.
- `docs/prototipos/GoGroupInicio.jsx`: prototipo web de la pantalla de Inicio (guía visual).
- `docs/postman/`: colección con el flujo completo.

---

## 6. Créditos y licencias de recursos

- **Textura de la Tierra** (`mobile/assets/planeta/tierra.webp`): mapa equirectangular *"Whole world – land and oceans"*,
  NASA Earth Observatory / NASA Goddard Space Flight Center. **Dominio público** (obra del gobierno de EE. UU.).
  Se obtuvo de [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans.jpg)
  y se redujo a 1024 × 512 en WebP (58 KB). Imágenes de la NASA: <https://visibleearth.nasa.gov/>.
- **Íconos:** [Lucide](https://lucide.dev) (licencia ISC).
- **Tipografía:** Plus Jakarta Sans (SIL Open Font License), vía `@expo-google-fonts/plus-jakarta-sans`.
- **Avatares de animales:** ilustraciones SVG propias del proyecto (`mobile/src/components/ui/AvatarAnimal.tsx`).
