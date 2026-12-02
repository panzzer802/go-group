# GO-GROUP · Resumen de la Semana 2

> Este documento explica **qué** se construyó en la semana 2, **cómo** funciona por dentro y **cómo**
> comprobarlo. Está escrito como apuntes de clase: léelo en orden la primera vez.

---

## 1. Resumen de lo que se logró

### Backend (ASP.NET Core · .NET 10)

- Solución `GoGroup.sln` con dos proyectos: `GoGroup.Api` y `GoGroup.Tests`, con la estructura de carpetas de la sección 2.3.
- **Las 16 tablas** del diccionario de datos, configuradas con Fluent API:
  - `DECIMAL(10,2)` para el dinero.
  - 21 restricciones `CHECK`.
  - UNIQUE en `Correo`, `(ViajeId, UsuarioId)` y `(VotacionId, UsuarioId)`.
  - Índice único **filtrado** en `CodigoInvitacion`.
  - Cascadas hacia `Viajes`.
  - Llaves compuestas en `GastoParticipantes` y `ConfirmacionesPase`.
- Migración `Inicial` aplicada en SQL Server Express. Datos semilla: 1 administrador y 3 plantillas mexicanas con 19 actividades de costo estimado.
- Respuesta estándar `ApiResponse<T>`, `ExceptionMiddleware` global y excepciones de negocio que se traducen a 400, 401, 403, 404 y 409. Los errores 500 se registran en el log sin exponer detalles.
- Autenticación:
  - Registro con BCrypt (costo 12).
  - Login con JWT HS256 de 24 h y mensaje genérico ante un fallo.
  - Google: valida el `id_token` con `Google.Apis.Auth` y emite nuestro JWT.
- 13 endpoints de la semana: `auth` (3), `usuarios/me` (2), `viajes` (8, incluyendo `unirse` y `miembros`).
- Reglas de negocio en `ViajeService`:
  - Código de invitación sin caracteres ambiguos.
  - Máximo 8 integrantes, en una transacción `SERIALIZABLE`.
  - No se puede unir dos veces al mismo viaje.
  - Solo los integrantes ven un viaje.
  - Solo el organizador edita, elimina y quita integrantes.
  - El organizador no puede salirse.
- Swagger con el botón **Authorize**, CORS solo en desarrollo y secretos en *user-secrets*.
- **28 pruebas unitarias** (xUnit + EF Core InMemory), todas en verde (26 iniciales + 2 de la vaca agregadas en los ajustes).
- Colección de Postman (41 peticiones, 87 aserciones; pasa completa con Newman) y un script de verificación con curl (24 verificaciones; pasa completo).

### App móvil (Expo SDK 58 · React Native 0.88 · TypeScript)

- Estructura de la sección 2.2: `navigation/`, `screens/`, `components/`, `services/`, `hooks/`, `store/`, `schemas/`, `theme/`, `types/`.
- NativeWind (Tailwind), Reanimated 4, Gesture Handler 3, SVG, íconos de línea (lucide) y hápticos. Estilo **minimalista oscuro** con un solo color de acento (ver §11).
- Navegación: `AuthStack` (Splash, Login, Registro) → `MainTabs` (Inicio, Explorar, Perfil) → `TripStack` (Detalle). El flujo se decide con la sesión.
- Sesión con Zustand y `expo-secure-store`. Axios agrega el JWT en un interceptor y cierra la sesión ante un 401.
- Pantallas: Splash, Login, Registro, Inicio, Unirme con código, Crear/editar viaje, Detalle del viaje, Perfil y Explorar (placeholder).
- Componentes reutilizables en `components/ui/`: `Planeta` (Tierra con textura real y avión en órbita), `HojaInferior`, `TabBarAnimada`, `PestanasAnimadas`, `Skeleton`, `CampoTexto` con temblor, `BotonAnimado`, `BotonIcono`, `Avatar` (12 animales en SVG), `EstadoVacio`, etc.
- Verificación: `npx tsc --noEmit` sin errores, `npx expo-doctor` 20/20, `npx expo export --platform android` compila el bundle y `npx expo start` arranca.

---

## 2. Recorrido por la estructura del proyecto

```
go-group/
├── backend/
│   ├── global.json              ← fija el SDK de .NET 10 (tienes también el 11 instalado)
│   ├── dotnet-tools.json        ← dotnet-ef 10 como herramienta local (dotnet tool restore)
│   ├── GoGroup.sln
│   ├── GoGroup.Api/
│   │   ├── Program.cs           ← "arranque": DI, JWT, Swagger, CORS, middleware
│   │   ├── appsettings.json     ← configuración NO secreta
│   │   ├── appsettings.Development.example.json ← plantilla documentada de los secretos
│   │   ├── Properties/launchSettings.json ← perfiles "lan" (0.0.0.0:5080) y "https" (7001)
│   │   ├── Controllers/         ← reciben HTTP y responden; SIN reglas de negocio
│   │   ├── Services/            ← REGLAS de negocio (+ Interfaces/)
│   │   ├── Repositories/        ← ÚNICOS que tocan la BD (+ Interfaces/)
│   │   ├── Models/Entities/     ← las 16 entidades (clases C# = tablas)
│   │   ├── Models/Enums/        ← Tipo, Rol, Categoría… (se guardan como VARCHAR + CHECK)
│   │   ├── DTOs/                ← Requests/ (lo que entra) y Responses/ (lo que sale) + Mapeos
│   │   ├── Data/                ← GoGroupDbContext, Configurations/ (Fluent API), Migrations/, Seed/
│   │   ├── Middleware/          ← ExceptionMiddleware
│   │   ├── Security/            ← JwtTokenGenerator, PasswordHasher, GoogleTokenValidator
│   │   └── Common/              ← ApiResponse, CodigosError, Exceptions/
│   └── GoGroup.Tests/           ← ViajeServiceTests, AuthServiceTests, Utilidades/Fabrica
├── mobile/
│   ├── App.tsx                  ← proveedores (gestos, área segura, React Query) + fuentes
│   ├── app.json                 ← nombre, paquete com.gogroup.app, splash nativa, plugins
│   ├── babel.config.js / metro.config.js / tailwind.config.js / global.css ← NativeWind
│   ├── .env.example             ← EXPO_PUBLIC_API_URL y client IDs de Google
│   └── src/
│       ├── navigation/          ← RootNavigator (decide Auth/App), MainTabs, TripStack, tipos
│       ├── screens/             ← auth/, home/, explore/, trip/, profile/
│       ├── components/ui/       ← piezas animadas reutilizables
│       ├── components/trip/     ← TarjetaViaje
│       ├── services/            ← api.ts (Axios + interceptores) y un servicio por recurso
│       ├── hooks/               ← useViajes, useAuth (React Query), useGoogleAuth, haptica
│       ├── store/               ← authStore (sesión) y appStore (Splash)
│       ├── schemas/             ← reglas de Zod (mismas que el backend)
│       ├── theme/               ← paleta, movimiento (resortes y duraciones), avatares, fuentes
│       ├── types/               ← ApiResponse y DTOs en TypeScript
│       └── utils/               ← formato de fechas y pesos (MXN)
└── docs/
    ├── Semana1_GO-GROUP.pdf
    ├── prototipos/GoGroupInicio.jsx
    ├── postman/GO-GROUP_Semana2.postman_collection.json
    └── semana2/ (este resumen y verificar-flujo.sh)
```

**¿Por qué tres capas?** Cada capa tiene una sola razón para cambiar:

- Si cambia la forma de la URL, solo se toca el **Controller**.
- Si cambia una regla ("ahora el máximo es 10"), solo se toca el **Service**.
- Si cambiamos de base de datos, solo se tocan los **Repositories**.

Las **interfaces** (`IViajeService`, `IViajeRepository`…) más la **inyección de dependencias** permiten
probar un Service con un repositorio distinto: así funcionan las pruebas con la BD en memoria.

**¿Por qué `theme/` en la app?** Todos los colores, resortes y duraciones viven en un solo lugar
(`theme/paleta.js` alimenta también a `tailwind.config.js`). Los colores tienen nombres **semánticos** (`fondo`, `superficie`,
`texto-2`, `acento`…): si mañana cambia el acento, se cambia una línea, y el tema claro se podrá agregar sin tocar las pantallas.

---

## 3. Cómo viaja una petición por las capas

### Ejemplo A: Iniciar sesión

```
LoginScreen ─▶ useLogin (React Query) ─▶ authService.login ─▶ Axios POST /api/auth/login
   ─▶ ExceptionMiddleware ─▶ AuthController.Login ─▶ AuthService.IniciarSesionAsync
   ─▶ UsuarioRepository.ObtenerPorCorreoAsync ─▶ SQL Server (SELECT … WHERE Correo = @p0)
   ◀─ Usuario ◀─ verifica BCrypt ◀─ JwtTokenGenerator ◀─ 200 { success, data: { token, usuario } }
   ◀─ authStore.iniciarSesion (SecureStore) ◀─ RootNavigator cambia a MainTabs
```

**1. La pantalla** valida con Zod y llama a la mutación (`mobile/src/screens/auth/LoginScreen.tsx`):

```tsx
const enviar = handleSubmit((datos) => {
  login.mutate(datos, {
    onSuccess: () => haptica.exito(),
    onError: (e) => { haptica.error(); setErrorApi(e.message); setIntentos((n) => n + 1); },
  });
}, () => haptica.error());
```

**2. El hook** une React Query con la sesión (`hooks/useAuth.ts`); el **servicio** hace la petición (`services/authService.ts`):

```ts
export function useLogin() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  return useMutation({ mutationFn: (d: LoginPeticion) => authService.login(d), onSuccess: iniciarSesion });
}
// authService.login = desenvolver(await api.post<ApiResponse<AuthRespuesta>>('/auth/login', datos))
```

**3. El Controller** solo traduce HTTP ↔ Service (`Controllers/AuthController.cs`):

```csharp
[HttpPost("login")]
public async Task<IActionResult> Login(LoginRequest req, CancellationToken ct) =>
    Ok(ApiResponse.Ok(await auth.IniciarSesionAsync(req, ct)));
```

**4. El Service** aplica las reglas (`Services/AuthService.cs`):

```csharp
var usuario = await usuarios.ObtenerPorCorreoAsync(NormalizarCorreo(req.Correo), ct);
if (usuario?.PasswordHash is null) {
    hasher.Verificar(req.Password, HashRelleno);   // mismo tiempo de respuesta → no revela correos
    throw CredencialesInvalidas();                 // 401 "Correo o contraseña incorrectos."
}
if (!hasher.Verificar(req.Password, usuario.PasswordHash)) throw CredencialesInvalidas();
if (!usuario.Activo) throw new ProhibidoException(CodigosError.CuentaDesactivada, "…");
return CrearRespuesta(usuario);                    // JWT HS256 de 24 h con sub, email y role
```

**5. El Repository** es el único que habla con EF Core (`Repositories/UsuarioRepository.cs`):

```csharp
public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken ct = default) =>
    db.Usuarios.FirstOrDefaultAsync(u => u.Correo == correo, ct);   // consulta parametrizada
```

**6. De regreso**, `authStore.iniciarSesion` guarda `{ token, expiraEn, usuario }` en `expo-secure-store`
y cambia `estado` a `'autenticado'`. `RootNavigator` lee ese estado y muestra `MainTabs`; no hace falta
navegar a mano. Si algo falla, el Service lanza una excepción, `ExceptionMiddleware` la convierte en
`{ success: false, error: { code, message } }`, el interceptor de Axios la convierte en `ApiError` y
`AvisoError` la muestra temblando.

### Ejemplo B: Crear un viaje grupal

```
FormularioViajeScreen (3 pasos + Zod) ─▶ useCrearViaje ─▶ POST /api/viajes (Authorization: Bearer …)
  ─▶ JwtBearer valida el token ─▶ ViajesController.Crear (lee el id del token)
  ─▶ ViajeService.CrearAsync (fechas, presupuesto, código único, organizador)
  ─▶ ViajeRepository.AgregarAsync ─▶ INSERT Viajes + INSERT MiembrosViaje (un solo SaveChanges)
  ◀─ 201 Created + detalle ◀─ React Query guarda el detalle e invalida "Mis viajes" ◀─ navega al Detalle
```

**El interceptor** agrega el token a cada petición (`services/api.ts`):

```ts
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**El Controller** obtiene el usuario **del token**, nunca del cuerpo, para que nadie pueda hacerse pasar por otro:

```csharp
[HttpPost]
public async Task<IActionResult> Crear(CrearViajeRequest req, CancellationToken ct)
{
    var viaje = await viajes.CrearAsync(User.ObtenerUsuarioId(), req, ct);
    return CreatedAtAction(nameof(Obtener), new { id = viaje.Id }, ApiResponse.Ok(viaje));
}
```

**El Service** concentra las reglas (`Services/ViajeService.cs`):

```csharp
ValidarFechasYPresupuesto(req.FechaInicio!.Value, req.FechaFin!.Value, req.PresupuestoPorPersona);
var viaje = new Viaje {
    …,
    // Solo los viajes grupales tienen código de invitación.
    CodigoInvitacion = tipo == TipoViaje.Grupal ? await GenerarCodigoUnicoAsync(ct) : null,
};
// Quien crea el viaje queda como Organizador.
viaje.Miembros.Add(new MiembroViaje { UsuarioId = usuarioId, RolEnViaje = RolEnViaje.Organizador, … });
await viajes.AgregarAsync(viaje, ct);
```

**El Repository** guarda el viaje y su organizador en la misma transacción:

```csharp
public async Task AgregarAsync(Viaje viaje, CancellationToken ct = default)
{
    db.Viajes.Add(viaje);          // EF también inserta los MiembrosViaje de la colección
    await db.SaveChangesAsync(ct); // SaveChanges = una transacción
}
```

**La base de datos** es la última defensa: aunque alguien se saltara el Service, `CK_Viajes_Fechas`
(`[FechaFin] >= [FechaInicio]`) y el índice único filtrado de `CodigoInvitacion` rechazarían datos inválidos.

---

## 4. Cómo funcionan las animaciones

**La regla de oro:** las animaciones corren en el **hilo de UI** con *worklets* de Reanimated. Un
`useSharedValue` es un valor que vive en ese hilo; `useAnimatedStyle` lo convierte en estilo 60 veces
por segundo **sin** pasar por React. Por eso nunca animamos con `setState`.

### 4.1 El planeta (`components/ui/Planeta.tsx` y `components/ui/planeta/`)

> Tercera versión. La primera usaba continentes en SVG; la segunda, un mapa que se desplazaba dentro de
> un círculo (en algunos celulares solo cubría la mitad y el avión desaparecía). Ahora se dibuja con
> **@shopify/react-native-skia** y se puede **girar con el dedo**.

**Archivos:**

| Archivo | Qué hace |
|---|---|
| `Planeta.tsx` | Carga Skia de forma protegida (`try { require(...) }` + límite de error). Si Skia o el shader fallan, muestra `PlanetaRespaldo` y la app no truena |
| `planeta/PlanetaSkia.tsx` | Canvas, reloj, avión, órbita y gesto de arrastre |
| `planeta/sombreador.ts` | Shader SkSL de la esfera |
| `planeta/PlanetaRespaldo.tsx` | Círculo con degradado estático, del mismo tamaño |
| `planeta/medidas.ts` | Medidas compartidas (sin saltos de layout entre versiones) |

**Capas del Canvas, de atrás hacia adelante:** mitad trasera de la órbita → avión cuando va por detrás →
círculo oscuro de carga (se desvanece) → esfera con el shader y su halo → mitad delantera de la órbita →
avión cuando va por delante. Como la esfera se dibuja después del avión trasero, lo tapa sola.

**El shader, por píxel:** píxel → punto del disco `q` → altura `z = √(1 − x² − y²)` (proyección
ortográfica) → se deshace la inclinación → latitud `asin(y)` y longitud `atan(x, z) + lon` → se lee la
textura de la NASA → luz de día/noche con terminador suave (`smoothstep`), brillo en el océano,
oscurecimiento del borde y atmósfera. La textura usa **TileMode.Repeat** en horizontal (sin costura en el
meridiano 180°) y **Clamp** en vertical; en los polos se evita `atan(0, 0)` y se mezcla con el color
promedio de la fila polar.

**Girar con el dedo** (`usePanGesture`, Gesture Handler v3):

```tsx
const arrastre = usePanGesture({
  activeOffsetX: [-10, 10], // se activa tras 10 px en horizontal…
  failOffsetY: [-10, 10],   // …pero si antes hubo 10 px en vertical, falla y gana el scroll
  onUpdate: (e) => {
    'worklet';
    giroDedo.value = inicioDedo.value - e.translationX / radio;             // 1 radio = 1 radián
    latitud.value = clamp(inicioLat.value + e.translationY / radio, ±30°);
  },
  onDeactivate: (e) => {
    'worklet';
    giroDedo.value = withDecay({ velocity: -e.velocityX / radio }, regresarAlGiroAutomatico);
  },
});
```

- El giro automático (`giroAuto`) y el del dedo (`giroDedo`) son valores **separados** que se suman en el
  shader: así la inercia de `withDecay` y el reloj no se pelean por el mismo valor.
- Al empezar el arrastre: vibración ligera y la lista de Inicio pone `scrollEnabled={false}` (en iOS el
  scroll nativo reconocería el movimiento vertical a la vez). Solo cambia al empezar y al terminar.
- Al terminar la inercia, el giro automático vuelve poco a poco (`factorAuto` de 0 a 1) y la inclinación
  regresa a 12°.

**Un solo reloj** (`useFrameCallback`) en el hilo de UI mueve el giro automático y el avión; Skia lee los
valores compartidos directamente (sin `setState` por cuadro). Se apaga sin foco (`useIsFocused`), cuando
el planeta sale de la vista (`fueraDeVista`) o con **Reducir movimiento**; en ese caso tampoco hay inercia,
pero se puede girar con el dedo.

**El avión** (ícono `plane` de lucide dibujado como `Path` de Skia) sigue la elipse inclinada −12°, gira
según la tangente `atan2(ry·cosθ, −rx·sinθ)` (+45° porque el ícono apunta arriba a la derecha) y cambia
de capa en los extremos de la elipse, que quedan fuera del disco: el cambio no se nota.

### 4.2 La hoja inferior arrastrable (`components/ui/HojaInferior.tsx`)

Un solo valor, `y`, controla todo: la posición de la hoja y la opacidad del fondo.

```tsx
const y = useSharedValue(alto);                      // empieza fuera de la pantalla
useEffect(() => {
  y.value = withSpring(0, resortes.hoja, (fin) => { if (fin && onAbierta) scheduleOnRN(onAbierta); });
}, []);                                              // sube con resorte y avisa al terminar

const arrastre = usePanGesture({                      // Gesture Handler v3
  activeOffsetY: [-8, 8],
  onUpdate: (e) => {
    'worklet';
    y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.15; // hacia arriba: resistencia
  },
  onDeactivate: (e) => {
    'worklet';
    if (e.translationY > 120 || e.velocityY > 900) {
      y.value = withTiming(alto, { duration: 220 }, (fin) => { if (fin) scheduleOnRN(onCerrada); });
    } else {
      y.value = withSpring(0, resortes.hoja);         // regresa a su lugar
    }
  },
});

const estiloFondo = useAnimatedStyle(() => ({
  opacity: interpolate(y.value, [0, alto * 0.6], [1, 0], Extrapolation.CLAMP),
}));
```

- `interpolate` traduce la posición a opacidad: con la hoja arriba el fondo está oscuro y se aclara al bajar.
- `scheduleOnRN` (de `react-native-worklets`) es el puente del hilo de UI al hilo de JavaScript para
  llamar a `navigation.goBack()` **cuando termina** la animación.
- La pantalla `Unirse` es una ruta con `presentation: 'transparentModal'`, así la hoja cubre también la tab bar.
- `onAbierta` enfoca el campo del código **cuando la hoja terminó de subir**: antes el teclado se abría a la
  mitad de la animación y la hoja daba un salto.

### 4.3 El indicador de pestañas (`TabBarAnimada.tsx` y `PestanasAnimadas.tsx`)

En la web, el prototipo usa `layoutId`. En React Native se calcula la posición a mano:

```tsx
const [ancho, setAncho] = useState(0);                 // se mide con onLayout
const anchoTab = ancho / state.routes.length;
const x = useSharedValue(0);
useEffect(() => { x.value = withSpring(state.index * anchoTab, resortes.indicador); }, [state.index, anchoTab]);
const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
```

Cada vez que cambia la pestaña activa, el indicador (una línea de acento en la tab bar) se desliza con un resorte (`damping 30`, `stiffness 400`)
hasta `índice × ancho`. La misma idea se usa en el selector Individual/Grupal y en las pestañas del Detalle.

### 4.4 Cómo crear una animación nueva con los componentes reutilizables

| Quiero… | Uso |
|---|---|
| Un botón que se encoja y vibre al confirmarse | `<BotonAnimado titulo="Guardar" icono={Check} onPress={…} />` o `<Presionable>` para cualquier contenido |
| Que un bloque aparezca al montar la pantalla | `entering={entrada(retraso)}` en un `Animated.View` (desvanecimiento de 300 ms) |
| Un campo que tiemble con error | `<CampoTexto error={…} sacudir={submitCount} />` o el hook `useTemblor()` |
| Una hoja inferior | Ruta `transparentModal` + `<HojaInferior onCerrada={navigation.goBack} onAbierta={enfocar}>` |
| Un estado de carga | `<Skeleton alto={16} />` o `<SkeletonTarjetaViaje />` |
| Un estado vacío | `<EstadoVacio icono={Receipt} titulo="…" descripcion="…" />` |
| Un ícono | Agrégalo a `components/ui/iconos.ts` e impórtalo de ahí (no de `lucide-react-native`) |

Ejemplo: una tarjeta de gasto (semana 4) en una `FlatList`, memorizada, que se presiona y tiembla si falla algo:

```tsx
const TarjetaGasto = memo(function TarjetaGasto({ gasto, error, onAbrir }) {
  const { temblar, estiloTemblor } = useTemblor();
  useEffect(() => { if (error) temblar(); }, [error]);
  return (
    <Animated.View style={estiloTemblor}>
      <Presionable onPress={() => onAbrir(gasto.id)} className="rounded-xl border border-borde bg-superficie p-4">
        <Texto variante="subtitulo">{gasto.concepto}</Texto>
        <Texto variante="secundario">{pesos(gasto.monto)}</Texto>
      </Presionable>
    </Animated.View>
  );
});
```

Reglas: duraciones de 200 a 400 ms (`theme/movimiento.ts`); animar solo `transform` y `opacity` (nunca
`width`/`height`, que recalculan el layout); nada en bucle que no tenga propósito, y si algo se repite,
debe pausarse cuando no se ve y respetar `useReducedMotion()`.

---

## 5. Cómo correr todo, paso a paso

### En la computadora

```powershell
# 1. Backend (una sola vez: secretos y base de datos; ver README §2.1)
cd backend
dotnet tool restore
dotnet ef database update --project GoGroup.Api
dotnet run --project GoGroup.Api --launch-profile lan      # deja esta terminal abierta

# 2. Comprobar: abre http://localhost:5080/swagger en el navegador
```

### En el celular con Expo Go

1. Celular y computadora **en la misma red** (Wi-Fi o el mismo router).
2. Revisa tu IP con `ipconfig` y ponla en `mobile/.env`. Ya quedó creado con `192.168.100.237`, la IP
   actual de tu adaptador Ethernet; si cambia de red, actualízala.
3. Abre el firewall una vez (PowerShell **como administrador**):
   `New-NetFirewallRule -DisplayName "GO-GROUP (API y Metro)" -Direction Inbound -Protocol TCP -LocalPort 5080,8081 -Action Allow`
4. Desde el celular, abre `http://192.168.100.237:5080/swagger` en el navegador. Si carga, la red está bien.
5. En otra terminal:
   ```powershell
   cd mobile
   npm install
   npx expo start
   ```
6. Abre **Expo Go** → *Scan QR code* → escanea el QR de la terminal.
7. Si cambias el `.env`, reinicia con `npx expo start -c` (limpia la caché).
8. Para probar "Reducir movimiento": Ajustes de Android → Accesibilidad → *Quitar animaciones*.

---

## 6. Evidencias: capturas y videos para el documento

### Capturas de pantalla

| # | Captura | Qué debe verse |
|---|---|---|
| 1 | Swagger (`/swagger`) | Los 13 endpoints agrupados (Auth, Usuarios, Viajes) y el botón **Authorize** |
| 2 | Swagger después de Authorize | El candado cerrado y un `GET /api/viajes` respondiendo 200 con `success: true` |
| 3 | SSMS: árbol de la base `GoGroup` | Las 16 tablas + `__EFMigrationsHistory` |
| 4 | SSMS: diseño de `Viajes` | `CodigoInvitacion char(6)`, `PresupuestoPorPersona decimal(10,2)` y los CHECK |
| 5 | SSMS: `SELECT * FROM PlantillasCatalogo` | Las 3 plantillas semilla con sus costos estimados |
| 6 | Terminal: `dotnet test` | "Correctas! … Superado: 28 … Total: 28" |
| 7 | Terminal: `bash docs/semana2/verificar-flujo.sh` | Los ✔ en verde, el **403 SOLO_ORGANIZADOR**, el **409 VIAJE_LLENO** y "Flujo completo verificado" |
| 8 | Postman: Runner | 41 peticiones con sus 87 pruebas en verde |
| 9 | App: Login con error | El aviso rojo "Correo o contraseña incorrectos." y los campos marcados |
| 10 | App: Registro | Los 4 campos y el mensaje de contraseña débil |
| 11 | App: Inicio con viajes | "¿A dónde vamos?", la Tierra con el avión, los dos botones y "Mis viajes" con "4 de 6 ya aportaron" |
| 12 | App: Inicio vacío y skeleton | El estado vacío (ícono de maleta) y los skeletons mientras carga (activa el modo avión unos segundos) |
| 13 | App: hoja "Unirme con código" | La hoja con el código y el error "Ese código no existe" |
| 14 | App: unión confirmada | El círculo con la palomita y "Ya estás dentro" |
| 15 | App: Crear viaje, pasos 1 y 3 | El selector Individual/Grupal y el resumen final |
| 16 | App: Detalle (organizador) | La lista de datos, el código con "Compartir código" debajo, los integrantes y el menú de los tres puntos con Editar/Eliminar |
| 17 | App: Detalle (participante) | Sin botones de editar ni eliminar; "Salir del viaje" en la pestaña Más |
| 18 | App: hoja de Compartir de Android | El mensaje con el código |
| 19 | App: Perfil | El avatar elegido, la cuadrícula de animales y "Cerrar sesión" |

### Videos cortos (5 a 15 s; grábalos con la grabadora de pantalla de Android)

1. **Splash → Login:** la Tierra aparece girando con el avión en órbita, entra el logo y luego el Login con un desvanecimiento.
2. **Error en Login:** envía el formulario vacío; los campos tiemblan y el celular vibra.
3. **Inicio:** la Tierra girando y el avión que pasa por delante y por detrás; haz scroll rápido para mostrar que va fluido.
4. **Pull-to-refresh:** jala hacia abajo; aparece el indicador nativo de Android en el color de acento y recarga.
5. **Hoja inferior:** ábrela (el teclado se abre al terminar de subir), escribe un código inválido (tiembla), arrástrala hacia abajo para cerrarla y luego únete con uno válido.
6. **Crear viaje:** pasa entre los 3 pasos (deslizamiento) y cambia Individual/Grupal (indicador).
7. **Detalle:** haz scroll; aparecen el título y la línea en la barra superior fija. Cambia de pestaña.
8. **Tab bar:** cambia entre Inicio, Explorar y Perfil; la línea de acento se desliza.

---

## 7. Fragmentos de código para la sección de Evidencias

**7.1 Restricciones de la BD con Fluent API** (`Data/Configurations/UsuarioViajeConfigurations.cs`).
Las reglas del diccionario de datos quedan en la base de datos, no solo en el código:

```csharp
b.ToTable("Viajes", t =>
{
    t.HasCheckConstraint("CK_Viajes_Tipo", "[Tipo] IN ('Individual','Grupal')");
    t.HasCheckConstraint("CK_Viajes_Fechas", "[FechaFin] >= [FechaInicio]");
    t.HasCheckConstraint("CK_Viajes_Presupuesto", "[PresupuestoPorPersona] >= 0");
});
b.Property(v => v.PresupuestoPorPersona).HasPrecision(10, 2);
// UNIQUE con índice filtrado: muchos viajes individuales pueden tener código NULL.
b.HasIndex(v => v.CodigoInvitacion).IsUnique().HasFilter("[CodigoInvitacion] IS NOT NULL");
```

**7.2 Unirse con un máximo de 8 sin condiciones de carrera** (`Repositories/MiembroViajeRepository.cs`).
Si dos amigos se unen al mismo tiempo cuando hay 7, la transacción `SERIALIZABLE` evita que entren ambos:

```csharp
await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
if (await db.MiembrosViaje.AnyAsync(m => m.ViajeId == miembro.ViajeId && m.UsuarioId == miembro.UsuarioId, ct))
    return ResultadoUnion.Duplicado;   // → 409 YA_ES_MIEMBRO
if (await ContarAsync(miembro.ViajeId, ct) >= maximo)
    return ResultadoUnion.Lleno;       // → 409 VIAJE_LLENO
db.MiembrosViaje.Add(miembro);
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);
```

**7.3 Código de invitación seguro y sin caracteres ambiguos** (`Services/CodigoInvitacionGenerador.cs`):

```csharp
public const string Alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I
public string Generar() => RandomNumberGenerator.GetString(Alfabeto, 6); // aleatorio criptográfico
```

**7.4 Manejo global de errores** (`Middleware/ExceptionMiddleware.cs`). Una sola pieza produce todas las respuestas de error:

```csharp
catch (AppException ex)   // reglas de negocio → 400/401/403/404/409
{
    await EscribirAsync(ctx, ex.Status, ex.Codigo, ex.Message);
}
catch (Exception ex)      // inesperado → 500 sin detalles; el detalle va al log
{
    log.LogError(ex, "Error no controlado en {Metodo} {Ruta}", ctx.Request.Method, ctx.Request.Path);
    await EscribirAsync(ctx, HttpStatusCode.InternalServerError, CodigosError.ErrorInterno,
        "Ocurrió un error inesperado. Intenta de nuevo más tarde.");
}
```

**7.5 Sesión segura en la app** (`services/api.ts`). Cada petición lleva el JWT y un 401 cierra la sesión:

```ts
api.interceptors.response.use((r) => r, async (error) => {
  if (error.response?.status === 401 && useAuthStore.getState().token) {
    await useAuthStore.getState().cerrarSesion(); // borra SecureStore → RootNavigator muestra Login
    return Promise.reject(new ApiError('SESION_EXPIRADA', 'Tu sesión expiró. Inicia sesión de nuevo.', 401));
  }
  …
});
```

**7.6 Prueba unitaria de la regla de viaje lleno** (`GoGroup.Tests/ViajeServiceTests.cs`):

```csharp
[Fact]
public async Task Unirse_ViajeConOchoIntegrantes_LanzaViajeLleno()
{
    // … se crea el viaje y se unen 7 amigos (8 en total)
    var ex = await Assert.ThrowsAsync<ConflictoException>(() => servicio.UnirseAsync(noveno.Id, codigo));
    Assert.Equal(CodigosError.ViajeLleno, ex.Codigo);
    Assert.Equal(8, db.MiembrosViaje.Count(m => m.ViajeId == viaje.Id));
}
```

---

## 8. `git log --oneline` de la semana

```
706efe3 docs: agregar README con instrucciones para correr backend y app
087405f merge: integrar feature/semana2-backend en develop
fa2a618 docs: agregar colección de Postman y script de verificación del flujo con curl
d569009 test(backend): agregar 26 pruebas unitarias de ViajeService y AuthService
9a5498c feat(backend): agregar controllers, ExceptionMiddleware, Swagger con Authorize y CORS de desarrollo
265d0d5 feat(backend): agregar servicios con las reglas de negocio de auth, perfil y viajes
5cc90ac feat(backend): agregar DTOs y repositorios de usuarios, viajes y miembros
51d534f feat(backend): agregar JWT HS256, BCrypt costo 12 y validación de id_token de Google
5a7770e feat(backend): agregar migración inicial de la base de datos
2eedd4f feat(backend): agregar datos semilla con administrador y 3 plantillas del catálogo
77d236b feat(backend): configurar GoGroupDbContext con Fluent API, CHECK, UNIQUE y cascadas
8b4a905 feat(backend): agregar las 16 entidades del diccionario de datos
97e9235 feat(backend): agregar respuesta estándar ApiResponse y excepciones de negocio
7ba39b7 chore(backend): crear solución .NET 10 con GoGroup.Api y GoGroup.Tests
c707b0e merge: integrar feature/semana2-mobile en develop
47f9165 feat(mobile): agregar Perfil con avatares y Explorar como placeholder
082d342 feat(mobile): agregar detalle del viaje con encabezado parallax e integrantes
365a3a6 feat(mobile): agregar formulario de crear y editar viaje por pasos
3211ef4 feat(mobile): agregar Inicio con Mis viajes y hoja Unirme con código
836ccf1 feat(mobile): agregar pantallas Splash, Login y Registro con validación y Google
308a002 feat(mobile): configurar navegación AuthStack, MainTabs y TripStack según la sesión
135aec2 feat(mobile): agregar pull-to-refresh con animación propia
08df102 feat(mobile): agregar pestañas y tab bar con indicador deslizante
bd8e74f feat(mobile): agregar hoja inferior arrastrable y celebración con confeti
48c968c feat(mobile): agregar planeta animado con continentes, halo y avión en órbita
8905d19 feat(mobile): agregar componentes base animados (botón, campo con temblor, skeleton, estados vacíos)
4f88920 feat(mobile): agregar cliente Axios con JWT, authStore con SecureStore y servicios de la API
95fe1a4 feat(mobile): configurar NativeWind, Reanimated y tema visual de GO-GROUP
a1e8e00 chore(mobile): crear proyecto Expo SDK 58 con TypeScript y dependencias
ce9fc06 chore: inicializar repositorio con documentación de la semana 1 y .gitignore
```

(Más el commit que agrega este resumen.) Ramas: `main`, `develop`, `feature/semana2-backend` y `feature/semana2-mobile`.

**Ajustes después de probar en el celular** (rama `feature/semana2-ajustes-ui`, sale de `develop`):

```
4b6085f chore(mobile): quitar moti, expo-blur y expo-linear-gradient; agregar lucide-react-native
4773f4a fix(mobile): teclado, insets y elementos encimados en pantallas pequeñas
b57905a feat(mobile): planeta con textura de la NASA y avión en órbita elíptica
b583701 perf(mobile): FlatList, refresco nativo, sin blur y sin animaciones decorativas
78326a5 feat(mobile): íconos de línea y avatares SVG; eliminar todos los emojis
b84f527 refactor(mobile): paleta minimalista oscura con tokens semánticos y una sola tipografía
40d3ef8 fix(backend): calcular la vaca por integrantes que ya aportaron
```

(Más el commit de documentación.) Los commits de la app están separados por tema y dependen unos de
otros (por ejemplo, el botón del commit de la paleta usa los íconos del commit siguiente), así que la app
compila y se verificó **al final de la rama**, no en cada commit intermedio.

---

## 9. Problemas encontrados y cómo se resolvieron

| Problema | Solución |
|---|---|
| Faltaban .NET 10, SQL Server y dotnet-ef. Al instalarlos quedaron también el SDK 11 y `dotnet-ef` 11 | `global.json` fija el SDK 10; `dotnet-ef` 10.0.15 quedó como herramienta **local** del repositorio |
| El prototipo estaba como `.html`, no como `GoGroupInicio.jsx` | Se extrajo el código a `docs/prototipos/GoGroupInicio.jsx` sin borrar el original |
| `create-expo-app` agregó un `AGENTS.md` que recomienda Expo Router | Se eliminó y se conservó React Navigation, como dice la sección 2.2 |
| Gesture Handler 3 cambió `Gesture.Pan()` por hooks | Se usó `usePanGesture` y la prop `simultaneousWith` del `ScrollView` |
| Reanimated 4 separó los worklets (`react-native-worklets`) | Se usa `scheduleOnRN` en lugar de `runOnJS`; `babel-preset-expo` configura el plugin solo |
| `className` no funcionaba en `Animated.View`, `MotiView`, `LinearGradient` ni `BlurView` | Se registraron con `cssInterop` en `theme/interop.ts` |
| Los tipos de `transition` de Moti 0.30 chocan con Reanimated 4 (en ejecución funciona) | Helper `transicion()` en `theme/moti.ts` que concentra el ajuste de tipos |
| `expo-doctor`: **React duplicado**. Moti → framer-motion pedía `react-dom` y npm instaló otra copia de React; dos Reacts provocan "Invalid hook call" | Se instaló `react-dom` 19.3.0, se agregaron `overrides` y se regeneró el lockfile → 20/20 |
| TypeScript 6 exige tipos para `import './global.css'` | `declare module '*.css'` en `nativewind-env.d.ts` |
| Android no tiene "rebote" al hacer scroll, así que no hay pull-to-refresh propio con `onScroll` | `ScrollConRefresco`: un pan simultáneo con el scroll que solo cuenta cuando el scroll está hasta arriba |
| SQL Server no permite dos caminos de cascada (Viaje→Notas y Viaje→Actividades→Notas; lo mismo con Votos) | Esas llaves quedan `NO ACTION` en la BD con `ClientCascade` en EF |
| Un `DEFAULT 1` en un `BIT` hace que EF ignore el `false` al insertar | `.ValueGeneratedNever()`: EF siempre envía el valor y el DEFAULT sigue en la tabla |
| `HasData` necesita valores fijos (no se puede ejecutar BCrypt en la migración) | Hash BCrypt precalculado (costo 12) de la contraseña de desarrollo del administrador |
| Las fechas salían sin `Z` (SQL Server no guarda la zona) y la app las tomaba como hora local | Convención de EF que marca todos los `DateTime` como UTC al leer |
| curl en Git Bash (Windows) dañaba los acentos de los argumentos ("José" → JSON inválido) | El script envía el cuerpo desde un archivo UTF-8 (`--data-binary @archivo`) |
| En Postman, `pm.sendRequest` es asíncrono y "llenar el viaje" contaba 7 en lugar de 8 | Se cambió por 12 peticiones explícitas y secuenciales → 84/84 aserciones |
| Medir el tiempo del login podía revelar qué correos existen | Si el correo no existe se verifica contra un hash de relleno (mismo tiempo de respuesta) |
| Dos personas uniéndose a la vez podían rebasar el máximo de 8 | Transacción `SERIALIZABLE` con reintento si SQL Server elige un *deadlock victim* |

### Ajustes después de probar en el celular (Samsung con Expo Go)

Problemas que se reportaron al probar la app en un Android de gama media y cómo se resolvieron:

| Problema | Causa | Solución |
|---|---|---|
| **El scroll de Inicio se trababa** | 1) El `BlurView` de la tab bar recalculaba el desenfoque en **cada cuadro** del scroll. 2) El planeta tenía 3 bucles infinitos que nunca se pausaban (ni fuera de la vista ni en otra pestaña). 3) `ScrollConRefresco` leía el scroll en el **hilo de JS** y competía con un gesto simultáneo. 4) Cada toque al empezar el scroll encogía la tarjeta y vibraba. 5) `.map()` sin virtualizar y tarjetas sin `memo`. 6) La barra de la vaca animaba `width` (layout) | Tab bar sólida; un solo reloj del planeta que se pausa sin foco y fuera de la vista; `FlatList` con `RefreshControl` nativo y `useAnimatedScrollHandler`; `Presionable` con 90 ms de retraso y vibración solo en `onPress`; `TarjetaViaje` con `memo` y `onAbrir` estable; barra de la vaca estática |
| Animaciones con errores | Teclado abriéndose a la mitad de la subida de la hoja; avatar elegido que crecía y tocaba a los vecinos; resortes con rebote en los pasos del formulario; bucles decorativos sin propósito (emoji flotante, halo que respira, título letra por letra, confeti) | Foco al terminar la hoja (`onAbierta`); borde de acento en vez de escala; desvanecimiento de 250 ms; se quitaron las decorativas. Se conservan: escala al presionar, transiciones, hoja, temblor de error, indicador de pestañas y el planeta |
| Botones encimados | Ver la tabla de abajo | Ver la tabla de abajo |
| El planeta no se veía realista | Continentes dibujados a mano y un degradado plano | Textura real de la NASA desplazándose en un círculo recortado + sombreado estático (noche, terminador, brillo, atmósfera) |
| El avión no giraba alrededor del mundo | Era un emoji ✈️ girando en un círculo, siempre encima del planeta y con un ángulo fijo de 45° | Avión SVG en una órbita **elíptica inclinada**, rotado según la tangente, con dos copias (detrás y delante) para el efecto 3D |
| Estilo recargado y con emojis | Degradados, vidrio, manchas de luz, sombras de color, 5 pesos de letra y emojis en toda la app | Estilo minimalista oscuro (ver §11), íconos de línea de lucide y avatares SVG |
| Bundle más grande tras agregar lucide (8.8 MB) | Metro no elimina el código que no se usa: importar desde `lucide-react-native` metía los ~1,600 íconos | `components/ui/iconos.ts` importa cada ícono desde su archivo → **6.3 MB** (antes de los ajustes era 6.7 MB) |
| "Mazatlán con la banda ??" en la base de datos | **No era un error de guardado.** La columna es `nvarchar(80)` y los bytes guardados terminan en `3CD8 0ADF` = 🌊 en UTF-16, correcto. El "??" lo pone `sqlcmd` porque la consola de Windows no usa UTF-8. El nombre venía de la petición "Editar viaje" de la colección de Postman | Se quitó el emoji de los datos de ejemplo de Postman. Para ver bien los acentos y emojis: `sqlcmd -f 65001`, SSMS o Azure Data Studio |
| La vaca dependía del presupuesto | La fórmula era aportado ÷ (presupuesto × integrantes) y daba `null` sin presupuesto | Nueva fórmula: integrantes con `Confirmado = 1` ÷ total; se muestra "4 de 6 ya aportaron" |
| La NASA no respondía desde la red de desarrollo | `eoimages.gsfc.nasa.gov` rechazaba la conexión | Se usó la copia de dominio público en Wikimedia Commons (misma imagen de NASA Earth Observatory) |

**Elementos encimados o cortados (revisados para 360, 411 y 480 dp, con el teclado abierto y con la letra del sistema al 130 %):**

| Pantalla | Elemento | Qué pasaba | Corrección |
|---|---|---|---|
| Detalle | Código + botón "Compartir" | Fila `justify-between` de ~305 dp en un espacio de 286 dp (en 360 dp): el botón se salía o se encimaba | El botón va debajo del código, a lo ancho |
| Detalle | Barra superior (←, editar, eliminar) | Botones `absolute` sin fondo: entre 100 y 140 px de scroll el contenido pasaba por debajo; además Editar/Eliminar estaban duplicados | Barra **fija** (ya no flota) con título y línea que aparecen al hacer scroll; menú de tres puntos con Editar/Eliminar (o Salir) |
| Detalle | 3 datos en cajas | ~90 dp por caja: "POR PERSONA" se partía y el monto se cortaba con letra grande | Lista vertical etiqueta → valor |
| Perfil | Tab bar con el teclado abierto | La tab bar (`absolute`) subía con el teclado y tapaba "Nombre visible" y "Guardar" | La tab bar se oculta mientras el teclado está abierto |
| Crear/editar viaje | Paso 3 y botones | `KeyboardAvoidingView` sin `behavior` en Android; con *edge-to-edge* (SDK 58) el teclado tapaba el presupuesto y los botones | `behavior="padding"` en ambas plataformas |
| Login y Registro | Contraseña y botón | Mismo caso que el anterior | `behavior="padding"` |
| Hoja "Unirme" | Botón "Unirme" | `behavior="height"` sobre una vista `absoluteFill` + `autoFocus` durante la animación | `behavior="padding"` y foco al terminar de subir |
| Inicio | 2 botones en una fila | 122 dp útiles por botón: "Unirme con código" se cortaba | Botón principal a lo ancho y el secundario debajo |
| Todas | Texto con la letra del sistema grande (Samsung) | Alturas fijas y textos de 10–11 px se rompían | `maxFontSizeMultiplier={1.3}` en `Texto` y en los campos |

### Pendiente o por verificar

- **Volver a probar en el celular** después de los ajustes. Desde la computadora se verificó: `tsc` sin
  errores, `expo-doctor` 20/20, bundle de Android compilado (6.3 MB), `expo start` arrancando y Metro
  entregando el bundle de desarrollo a Android. Lo que solo se puede confirmar en el teléfono: la fluidez del
  scroll, el planeta y los elementos encimados con tu tamaño de letra.
- **Google en Expo Go:** necesita los client IDs y, en Android, un *development build* (ver README §3.4).
- **Firewall de Windows:** tu red está como "Pública"; hay que crear la regla para los puertos 5080 y 8081 (README §3.2).
- **GitHub:** no hay remoto configurado (ver la sección "Cómo subirlo a GitHub" en la respuesta final o en el README).
- Foto de perfil propia (subida con `expo-image-picker`): la API ya acepta `fotoUrl`; la subida de archivos llega con la vaca (semana 4).
- Pestañas Itinerario, Gastos y Votos con estados vacíos (semanas 3 y 4). Explorar como placeholder (semana 5).
- Cambiar la contraseña del administrador semilla antes de publicar.
- `main` sigue en el commit inicial; conviene integrar `develop` → `main` cuando revisen la semana.

---

## 10. Cambios respecto a la documentación de la semana 1 (control de cambios)

| # | Sección | Qué cambió | Por qué |
|---|---|---|---|
| 1 | 2.2 Librerías | Se agregó **NativeWind** (+ `tailwindcss` 3.4) | Estilos con clases de Tailwind, iguales al prototipo, centralizados en `tailwind.config.js` |
| 2 | 2.2 Librerías | Se agregó **Moti** | API declarativa (`from`/`animate`, `AnimatePresence`) sobre Reanimated, equivalente a Framer Motion |
| 3 | 2.2 Librerías | Se agregó **react-native-gesture-handler** (v3) | Gestos en el hilo de UI: arrastrar la hoja inferior y el pull-to-refresh |
| 4 | 2.2 Librerías | Se agregó **react-native-svg** | Continentes, halo, órbita e íconos de la tab bar en vectores |
| 5 | 2.2 Librerías | Se agregó **expo-linear-gradient** | Fondos, botón principal, planeta, encabezado del detalle y shimmer |
| 6 | 2.2 Librerías | Se agregó **expo-blur** | Efecto vidrio de la tab bar |
| 7 | 2.2 Librerías | Se agregó **expo-haptics** | Vibración al presionar, al fallar y al tener éxito |
| 8 | 2.2 Librerías | Se agregaron **react-native-worklets**, **expo-font** + **@expo-google-fonts/plus-jakarta-sans**, **@react-native-community/datetimepicker**, **@hookform/resolvers**, **expo-splash-screen** y **react-dom** | Worklets es requisito de Reanimated 4; tipografía Plus Jakarta Sans; selector de fechas nativo; Zod con React Hook Form; splash nativa; `react-dom` evita una copia duplicada de React |
| 9 | 2.2 Librerías | **Lottie** no se usa por ahora | Las animaciones se hicieron con Reanimated, Moti y SVG: más control, sin archivos extra. Se puede retomar si hace falta |
| 10 | 2.2 / 2.3 Versiones | Expo SDK 58, React Native 0.88, React 19.3, React Navigation 7, Reanimated 4.7, Gesture Handler 3.3, TypeScript 6, EF Core 10.0.15, Swashbuckle 11 | Versiones vigentes al iniciar la semana 2 |
| 11 | 2.2 Carpetas | Nuevas: `src/utils/` (formato de fechas y pesos), `src/store/appStore.ts` | Utilidades sin estado que no encajaban en otra carpeta; control de la Splash animada |
| 12 | 2.3 Carpetas | Nuevas: `Models/Enums/`, `Data/Configurations/`, `DTOs/Mapeos.cs`, `backend/global.json`, `backend/dotnet-tools.json` | Enums de los campos con CHECK; Fluent API separada por tabla; versión fija del SDK y de `dotnet-ef` |
| 13 | 2.2 Navegación | `AuthStack` = Splash, Login y Registro (`RecuperarContrasena` queda pendiente) | La Splash animada decide el flujo; recuperar la contraseña no estaba en el alcance de la semana |
| 14 | 2.4 Endpoints | La columna "Requiere sesión" de la tabla está desfasada en el PDF. Implementado: `auth/*` sin sesión y todo lo demás con `[Authorize]`; editar, eliminar y quitar integrantes **solo el organizador** | Corregir la tabla según la regla de la sección 2.3 |
| 15 | 2.4 Endpoints | `PUT /api/viajes/{id}` no permite cambiar el **tipo** de viaje | Un viaje grupal con integrantes no puede volverse individual sin perder datos |
| 16 | 2.4 / 2.3 Códigos HTTP | Login fallido = **401** `CREDENCIALES_INVALIDAS`; código con formato inválido = 400 y código inexistente = 404 (`CODIGO_INVALIDO`); el organizador que intenta salirse = 400 `ORGANIZADOR_NO_PUEDE_SALIR`; cuenta desactivada = 403 | Definir los casos que el documento no detallaba |
| 17 | 2.4 Respuestas | Los viajes incluyen los campos calculados `totalMiembros`, `miRol` y `avanceVaca` (aportaciones confirmadas ÷ (presupuesto por persona × integrantes), de 0 a 1) | La pantalla de Inicio muestra la barra de la vaca y el rol sin hacer más peticiones |
| 18 | 2.6 Google | `Google:ClientId` acepta varios IDs separados por coma. Si el correo ya existe, se vincula la cuenta sin cambiar su `ProveedorAuth` | Android, iOS y web tienen client IDs distintos; una cuenta local puede entrar también con Google |
| 19 | 2.7 Entornos | Perfil `lan` en `http://0.0.0.0:5080` además de `https://localhost:7001`; HTTPS forzado solo fuera de Development | Expo Go en el celular no confía en el certificado de desarrollo; en producción todo va por HTTPS |
| 20 | 2.5 Datos | Administrador semilla `admin@gogroup.mx` con contraseña de desarrollo documentada | `HasData` requiere valores fijos; se debe cambiar antes de publicar |
| 21 | Diseño visual | **El estilo pasa a minimalista oscuro** (reemplaza el estilo del prototipo con degradados): fondo sólido, un solo color de acento, bordes finos, sin emojis. Detalle en §11 | Pedido del equipo tras probar en el celular; además mejora el rendimiento |
| 22 | 2.2 Librerías | Se **quitan Moti, expo-blur y expo-linear-gradient** (anula las filas 2, 5 y 6) | Ya no se usan; quitar Moti elimina también el React duplicado (fila 8). `react-dom` se conserva porque lo usa `@expo/cli` |
| 23 | 2.2 Librerías | Se agrega **lucide-react-native** (íconos de línea) | Una sola librería de íconos; Feather (`@expo/vector-icons`) no tiene avión, maleta ni urna |
| 24 | 2.4 Respuestas | `avanceVaca` se reemplaza por **`vaca: { aportaron, total }`** (anula la fórmula de la fila 17). `aportaron` = integrantes con `MiembrosViaje.Confirmado = 1`; solo en viajes grupales | La vaca se entiende mejor como "4 de 6 ya aportaron" y debe funcionar aunque el viaje no tenga presupuesto |
| 25 | 2.2 Pantallas | Sin pull-to-refresh personalizado ni celebración con confeti; refresco con `RefreshControl` nativo | Rendimiento y estilo minimalista |
| 26 | Recursos | Textura de la Tierra de la NASA (dominio público) en `mobile/assets/planeta/` | Planeta realista; créditos en el README |
| 27 | 2.2 Librerías | Se agrega **@shopify/react-native-skia** 2.14 | El planeta se dibuja con un shader que proyecta la textura sobre una esfera real (antes la textura solo cubría la mitad en algunos celulares y el avión desaparecía). Si Skia no carga, se usa un respaldo estático |
| 28 | 2.2 Pantallas | **Inicio: girar el mundo con el dedo** (horizontal = longitud, vertical = inclinación ±30°), con inercia, háptica y regreso al giro automático. Detalle en §4.1 | Interacción pedida por el equipo; no interfiere con el scroll vertical |

---

## 11. Estilo visual minimalista (ajustes de la semana 2)

**Tema:** solo oscuro por ahora. Los colores tienen nombres semánticos para poder agregar el tema claro
después sin rehacer las pantallas (ver *Trabajo futuro*).

**Paleta** (`mobile/src/theme/paleta.js`):

| Token | Color | Uso |
|---|---|---|
| `fondo` | `#0B0B0D` | Fondo sólido de toda la app |
| `superficie` | `#141417` | Tarjetas, hoja inferior, barra de pestañas |
| `borde` | `#26262B` | Bordes de 1 px y separadores |
| `texto` | `#F4F4F5` | Texto principal |
| `texto-2` | `#A1A1AA` | Texto secundario |
| `texto-3` | `#71717A` | Placeholders y deshabilitado |
| `acento` | `#3B82F6` | **Único** color de acción: botón principal, enlaces, indicador de pestaña, foco |
| `sobre-acento` | `#FFFFFF` | Texto sobre el acento |
| `peligro` | `#F87171` | Solo eliminar, salir y errores |
| `exito` | `#4ADE80` | Solo confirmaciones |

**Tipografía:** una sola familia, **Plus Jakarta Sans**, en 3 pesos (400 regular, 500 medium, 600 semibold).
Escala en `theme/fuentes.ts`, usada con `<Texto variante="…">`:

| Variante | Tamaño / interlínea | Peso | Uso |
|---|---|---|---|
| `display` | 28 / 34, tracking −0.5 | 600 | Título de pantalla ("¿A dónde vamos?") |
| `titulo` | 20 / 26 | 600 | Nombre del viaje, encabezados |
| `subtitulo` | 16 / 22 | 500 | Títulos de tarjeta |
| `cuerpo` | 15 / 22 | 400 | Texto general |
| `secundario` | 13 / 18 | 400 | Fechas, metadatos |
| `etiqueta` | 12 / 16, mayúsculas, tracking +0.5 | 500 | Etiquetas de campos y secciones |

**Forma y espaciado:** tarjetas y campos con esquinas de 12 dp, botones de 10 dp, avatares circulares;
márgenes laterales de 20 dp, 24 a 32 dp entre secciones y botones de 48 dp de alto.

**Íconos:** `lucide-react-native` (línea, trazo 1.75), importados uno por uno desde `components/ui/iconos.ts`.

**Avatares:** 12 ilustraciones SVG propias (`components/ui/AvatarAnimal.tsx`), con la misma retícula de 48 × 48,
ojos de punto y un color plano por animal, sobre un círculo neutro. Las claves (`panda`, `zorro`… `ajolote`)
no cambiaron, así que el backend tampoco.

**Animaciones que se quedaron (con propósito):** escala al presionar, transiciones de pantalla, hoja inferior,
temblor de error, indicador de pestañas y el planeta.

### Trabajo futuro

- **Tema claro.** Definir `claro` en `paleta.js` con las mismas claves y pasar los colores de
  `tailwind.config.js` a variables CSS de NativeWind (`rgb(var(--fondo))`) para cambiar según el sistema
  (`userInterfaceStyle: "automatic"`). Las pantallas no cambian porque solo usan nombres semánticos.
- **Planeta con Skia (mejora propuesta para la semana 5).** El mapa desplazado no curva los continentes en
  los bordes como una esfera real; el sombreado lo disimula. Un *shader* con `@shopify/react-native-skia`
  (incluido en Expo Go, no es un motor 3D) proyectaría la textura sobre una esfera de verdad, con luz.
  Requiere agregar la librería y documentarla en el control de cambios.
- **Contraste del botón principal.** El texto blanco sobre `#3B82F6` tiene un contraste de 3.7:1 (WCAG AA
  pide 4.5:1 para texto normal). Si se quiere cumplir AA, basta cambiar el token `acento` a `#2563EB`
  (5.2:1) en `paleta.js`.
