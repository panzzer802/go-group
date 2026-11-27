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
- **26 pruebas unitarias** (xUnit + EF Core InMemory), todas en verde.
- Colección de Postman (41 peticiones, 84 aserciones; pasa completa con Newman) y un script de verificación con curl (23 verificaciones; pasa completo).

### App móvil (Expo SDK 58 · React Native 0.88 · TypeScript)

- Estructura de la sección 2.2: `navigation/`, `screens/`, `components/`, `services/`, `hooks/`, `store/`, `schemas/`, `theme/`, `types/`.
- NativeWind (Tailwind), Reanimated 4, Moti, Gesture Handler 3, SVG, degradados, blur y hápticos configurados.
- Navegación: `AuthStack` (Splash, Login, Registro) → `MainTabs` (Inicio, Explorar, Perfil) → `TripStack` (Detalle). El flujo se decide con la sesión.
- Sesión con Zustand y `expo-secure-store`. Axios agrega el JWT en un interceptor y cierra la sesión ante un 401.
- Pantallas: Splash, Login, Registro, Inicio, Unirme con código, Crear/editar viaje, Detalle del viaje, Perfil y Explorar (placeholder).
- 20 componentes reutilizables en `components/ui/`: `Planeta`, `HojaInferior`, `TabBarAnimada`, `PestanasAnimadas`, `Skeleton`, `CampoTexto` con temblor, `BotonAnimado`, `TarjetaAnimada`, `ScrollConRefresco`, `Celebracion`, etc.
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
(`theme/paleta.js` alimenta también a `tailwind.config.js`). Si mañana cambian el naranja, se cambia una línea.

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

### 4.1 El planeta (`components/ui/Planeta.tsx`)

Tiene cuatro capas y tres valores animados en bucle:

```tsx
desplazamiento.value = withRepeat(withTiming(1, curvas.lineal(16000)), -1, false); // continentes
halo.value          = withRepeat(withTiming(1, curvas.respirar(2000)), -1, true);  // respiración (ida y vuelta)
orbita.value        = withRepeat(withTiming(360, curvas.lineal(7000)), -1, false); // avión
```

1. **Halo:** un `RadialGradient` de SVG (el equivalente del `blur-2xl` del prototipo) cuyo `scale` y `opacity` dependen de `halo`.
2. **Esfera:** un `View` circular con `overflow: 'hidden'` y un `LinearGradient` de cielo → azul → índigo.
3. **Continentes:** **dos copias** del SVG, una junto a la otra, dentro de la esfera. Se mueven de `0` a
   `-diámetro` en `translateX`. Cuando la primera copia sale por la izquierda, la segunda ocupa exactamente
   su lugar y el bucle reinicia sin que se note: parece que el planeta gira.
   ```tsx
   const estiloContinentes = useAnimatedStyle(() => ({
     transform: [{ translateX: -desplazamiento.value * diametro }],
   }));
   ```
4. **Sombra interna y brillo:** otro gradiente radial (transparente al centro y negro al 50 % en el borde)
   da volumen. El avión ✈️ está en la parte superior de un `View` del tamaño de la órbita que gira de 0 a 360°.

Con **"Reducir movimiento"** activado en el sistema (`useReducedMotion()`), los bucles no se inician.

### 4.2 La hoja inferior arrastrable (`components/ui/HojaInferior.tsx`)

Un solo valor, `y`, controla todo: la posición de la hoja y la opacidad del fondo.

```tsx
const y = useSharedValue(alto);                      // empieza fuera de la pantalla
useEffect(() => { y.value = withSpring(0, resortes.hoja); }, []);   // sube con resorte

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

### 4.3 El indicador de pestañas (`TabBarAnimada.tsx` y `PestanasAnimadas.tsx`)

En la web, el prototipo usa `layoutId`. En React Native se calcula la posición a mano:

```tsx
const [ancho, setAncho] = useState(0);                 // se mide con onLayout
const anchoTab = ancho / state.routes.length;
const x = useSharedValue(0);
useEffect(() => { x.value = withSpring(state.index * anchoTab, resortes.indicador); }, [state.index, anchoTab]);
const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
```

Cada vez que cambia la pestaña activa, la píldora se desliza con un resorte (`damping 30`, `stiffness 400`)
hasta `índice × ancho`. La misma idea se usa en el selector Individual/Grupal y en las pestañas del Detalle.

### 4.4 Cómo crear una animación nueva con los componentes reutilizables

| Quiero… | Uso |
|---|---|
| Un botón que se encoja y vibre | `<BotonAnimado titulo="Guardar" onPress={…} />` o `<Presionable>` para cualquier contenido |
| Una lista que entre en cascada | `<TarjetaAnimada indice={i}>` o `entering={entradaCascada(i)}` en un `Animated.View` |
| Un campo que tiemble con error | `<CampoTexto error={…} sacudir={submitCount} />` o el hook `useTemblor()` |
| Una hoja inferior | Ruta `transparentModal` + `<HojaInferior onCerrada={navigation.goBack}>` |
| Un estado de carga | `<Skeleton alto={16} />` o `<SkeletonTarjetaViaje />` |
| Un estado vacío | `<EstadoVacio emoji="💸" titulo="…" descripcion="…" />` |

Ejemplo: una tarjeta de gasto (semana 4) que entra en cascada, se presiona y tiembla si falla algo:

```tsx
function TarjetaGasto({ gasto, indice, error }) {
  const { temblar, estiloTemblor } = useTemblor();
  useEffect(() => { if (error) temblar(); }, [error]);
  return (
    <Animated.View style={estiloTemblor}>
      <TarjetaAnimada indice={indice} onPress={() => abrir(gasto.id)}>
        <Texto peso="bold">{gasto.concepto}</Texto>
        <Texto className="text-white/60">{pesos(gasto.monto)}</Texto>
      </TarjetaAnimada>
    </Animated.View>
  );
}
```

Recuerda: duraciones de 200 a 400 ms (`theme/movimiento.ts`), resortes de `resortes.*` y, si es decorativa
y se repite en bucle, revisa `useReducedMotion()`.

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
| 6 | Terminal: `dotnet test` | "Correctas! … Superado: 26 … Total: 26" |
| 7 | Terminal: `bash docs/semana2/verificar-flujo.sh` | Los ✔ en verde, el **403 SOLO_ORGANIZADOR**, el **409 VIAJE_LLENO** y "Flujo completo verificado" |
| 8 | Postman: Runner | 41 peticiones con sus pruebas en verde |
| 9 | App: Login con error | El aviso rojo "Correo o contraseña incorrectos." y los campos marcados |
| 10 | App: Registro | Los 4 campos y el mensaje de contraseña débil |
| 11 | App: Inicio con viajes | "¿A dónde vamos?", el planeta, los dos botones y "Mis viajes" con la barra de la vaca |
| 12 | App: Inicio vacío y skeleton | El estado vacío 🧳 y los skeletons mientras carga (activa el modo avión unos segundos) |
| 13 | App: hoja "Unirme con código" | La hoja blanca con el código y el error "Ese código no existe" |
| 14 | App: celebración | 🎉 "¡Ya estás dentro!" con el confeti |
| 15 | App: Crear viaje, pasos 1 y 3 | El selector Individual/Grupal y el resumen final |
| 16 | App: Detalle (organizador) | El encabezado con degradado, el código con "Compartir", los integrantes y los botones ✏️ 🗑️ |
| 17 | App: Detalle (participante) | Sin botones de editar ni eliminar; "Salir del viaje" en la pestaña Más |
| 18 | App: hoja de Compartir de Android | El mensaje con el código |
| 19 | App: Perfil | El avatar elegido, la cuadrícula de animales y "Cerrar sesión" |

### Videos cortos (5 a 15 s; grábalos con la grabadora de pantalla de Android)

1. **Splash → Login:** el logo escala, el planeta gira y entra el Login en cascada.
2. **Error en Login:** envía el formulario vacío; los campos tiemblan y el celular vibra.
3. **Inicio:** el título letra por letra, el planeta (continentes, halo y avión) y las tarjetas en cascada con la vaca llenándose.
4. **Pull-to-refresh:** jala hacia abajo; aparece el 🌎 con el ✈️, dice "¡Despegando!" y recarga.
5. **Hoja inferior:** ábrela, escribe un código inválido (tiembla), arrástrala hacia abajo para cerrarla y luego únete con uno válido (confeti).
6. **Crear viaje:** pasa entre los 3 pasos (deslizamiento) y cambia Individual/Grupal (indicador).
7. **Detalle:** haz scroll; el encabezado se mueve en parallax y aparece la barra con el título. Cambia de pestaña.
8. **Tab bar:** cambia entre Inicio, Explorar y Perfil; la píldora se desliza.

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

### Pendiente o por verificar

- **Probar en el celular.** Desde aquí no se puede abrir Expo Go. Se verificó todo lo que se puede verificar
  en la computadora: `tsc` sin errores, `expo-doctor` 20/20, bundle de Android compilado y `expo start`
  arrancando. **Falta que corras la app en tu Android de gama media** y revises que las animaciones vayan
  fluidas; avísame si alguna se traba.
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
