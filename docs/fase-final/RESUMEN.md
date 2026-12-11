# GO-GROUP · Resumen de la fase final

Cada bloque se trabaja en su rama `feature/<bloque>` desde `develop`, se integra sin squash y se sube al terminar.
Referencia: `docs/Documentacion_General_GO-GROUP_v1.2.pdf` (RF-09 a RF-17 pendientes al iniciar la fase).

**Estado de los requerimientos: 13 completos y 4 a medias.** Completos: RF-01, RF-04, RF-05 y RF-08 a RF-17.

| A medias | Qué funciona | Qué falta |
|---|---|---|
| RF-02 Google | El servidor valida el token y crea la sesión | Crear los client IDs y probarlo. **Bloqueado** hasta corregir S-01 de la auditoría |
| RF-03 Perfil | Nombre, 12 animales y 6 accesorios | Subir una foto propia y los bigotes que menciona el documento |
| RF-06 Integrantes | Ver la lista, quitar y salir | Dar el rol de organizador a otra persona, y que el organizador pueda salir |
| RF-07 Itinerario | Crear, editar, mover de día y eliminar, con tira de días | La vista de calendario |

| Bloque | Requerimientos | Rama | Estado |
|---|---|---|---|
| 1. Gastos y balance | RF-09, RF-10 (CU-02, CU-03, OE-4) | `feature/gastos` | Completo |
| 2. Pendientes rápidos | Notas por día (RF-08), hora nativa (RF-07) y modo individual (RF-17) | `feature/pendientes-rapidos` | Completo |
| 3. Catálogo, votaciones y ruleta | RF-14, RF-12, RF-16 | `feature/catalogo-votaciones-ruleta` | Completo |
| 4. Vaca, pase de lista y administración | RF-11, RF-13, RF-15 | `feature/vaca-pase-lista-admin` | Completo |
| 5. Pulido visual | Login con el planeta, accesorios del avatar (RF-03) | `feature/pulido-visual` | Completo |
| 6. Cierre | Datos de demo, limpieza, verificación y merge a `main` | `feature/cierre` | Completo |

Orden acordado después del bloque 1. Los comprobantes de la vaca se guardarán en `wwwroot/uploads/comprobantes` con nombre aleatorio, detrás de `IAlmacenamientoArchivos` (implementación local, intercambiable por Azure Blob Storage) y servidos solo a los integrantes.

**Herramientas compartidas por todos los bloques**

- Colección de Postman: `docs/postman/GO-GROUP_FaseFinal.postman_collection.json`, generada con `python docs/postman/generar_fase_final.py`. Cada bloque agrega su carpeta.
- Scripts de verificación contra la API real: `docs/fase-final/verificar-<bloque>.py [url]`.

---

## Bloque 1 · Gastos y balance (RF-09, RF-10)

**Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: 50/50 (18 nuevas).
- `npx tsc --noEmit`: sin errores.
- `verificar-gastos.py` contra SQL Server: 20/20.
- Colección de Postman con un ejecutor en Python que revisa el código HTTP y `error.code`: 25/25. Newman no se ejecutó (ver Problemas).

Sin cambios de esquema: `Gastos`, `GastoParticipantes` y `Liquidaciones` ya existían desde la migración `Inicial`.

### Qué se hizo

**Backend (3 capas)**

| Capa | Archivo | Qué hace |
|---|---|---|
| Controller | `Controllers/GastosController.cs` | 7 endpoints; solo lee el usuario del token y responde con `ApiResponse`. |
| Service | `Services/GastoService.cs` | CRUD de gastos con sus reglas: integrantes (403), participantes válidos (400), reparto al centavo y editar o eliminar solo quien pagó o el organizador (403). |
| Service | `Services/BalanceService.cs` | Saldos (pagado − le corresponde + pagos enviados − pagos recibidos), transferencias y registro de pagos con tope de la deuda. |
| Lógica pura | `Services/CalculadoraBalance.cs` | `DividirEnPartesIguales` y `CalcularTransferencias` (algoritmo de liquidación) sin acceso a datos. |
| Reglas comunes | `Services/ReglasViaje.cs` | `ExigirIntegranteAsync` (404/403) y `EsOrganizador()`, para reutilizar en los siguientes bloques. |
| Repository | `Repositories/GastoRepository.cs` | Única capa con EF Core: gastos con quien pagó y sus participantes, y las liquidaciones. |
| DTOs | `DTOs/Requests/GastoRequests.cs`, `DTOs/Responses/GastoResponses.cs` | `GastoRequest`, `LiquidacionRequest`, `GastoResponse`, `BalanceResponse`, `SaldoResponse`, `TransferenciaResponse` y `LiquidacionResponse`. |
| Errores | `Common/CodigosError.cs` | `GASTO_NO_ENCONTRADO`, `PARTICIPANTE_NO_ES_MIEMBRO`, `SIN_PARTICIPANTES`, `SOLO_PAGADOR_U_ORGANIZADOR`, `PAGO_INVALIDO` y `MONTO_EXCEDE_DEUDA`. |
| Pruebas | `GoGroup.Tests/CalculadoraBalanceTests.cs`, `GoGroup.Tests/GastoServiceTests.cs` | 18 casos (ver Pruebas). |

**App**

| Archivo | Qué hace |
|---|---|
| `types/dtos.ts`, `services/gastosService.ts`, `hooks/useGastos.ts` | Tipos, llamadas HTTP y React Query. Al crear, editar o eliminar un gasto se invalidan la lista y el balance; un pago invalida el balance. |
| `schemas/gastoSchemas.ts` | Zod con las mismas reglas del backend: concepto de 2 a 100 caracteres, monto > 0 con 2 decimales (acepta coma), categoría, quién pagó y al menos un participante. |
| `utils/dinero.ts` | El mismo reparto al centavo que el backend, para mostrar "a cada uno le toca" antes de guardar. |
| `components/trip/PestanaGastos.tsx` | Pestaña Gastos del detalle: total, "Te deben / Debes / Estás a mano" y accesos a Gastos y Cuentas del viaje. |
| `screens/trip/GastosScreen.tsx` | `FlatList` de gastos con refresco nativo, skeleton, vacío y error. |
| `screens/trip/FormularioGastoScreen.tsx` | Registrar o editar un gasto con React Hook Form y Zod. |
| `screens/trip/BalanceScreen.tsx` | `FlatList` de transferencias con "Marcar como pagado", saldos e historial de pagos. |
| `components/trip/categorias.ts`, `components/ui/iconos.ts` | Ícono lucide por categoría y 10 íconos nuevos. |
| `navigation/TripStack.tsx`, `navigation/tipos.ts` | Rutas `Gastos`, `FormularioGasto` (de abajo hacia arriba) y `Balance`. |

### Endpoints

Todos requieren JWT y responden `{ success, data, error }`.

| Método | Ruta | Respuestas | Regla |
|---|---|---|---|
| GET | `/api/viajes/{id}/gastos` | 200, 403, 404 | Solo integrantes; del más reciente al más antiguo. |
| POST | `/api/viajes/{id}/gastos` | 201, 400, 403 | Monto > 0, al menos un participante y todos (incluido quien pagó) deben ser integrantes. |
| GET | `/api/gastos/{id}` | 200, 403, 404 | Solo integrantes. |
| PUT | `/api/gastos/{id}` | 200, 400, 403, 404 | Solo quien pagó o el organizador; se recalcula el reparto. |
| DELETE | `/api/gastos/{id}` | 204, 403, 404 | Solo quien pagó o el organizador. |
| GET | `/api/viajes/{id}/balance` | 200, 403, 404 | Total, promedio por persona, saldos, transferencias mínimas y pagos registrados. |
| POST | `/api/viajes/{id}/liquidaciones` | 201, 400, 403 | Lo registra quien paga, quien recibe o el organizador; no puede superar la deuda actual. |

### Pantallas

- **Detalle del viaje, pestaña Gastos:**
  - Tarjeta con el total gastado y tu saldo en verde ("Te deben $350"), en rojo ("Debes $350") o en neutro ("Estás a mano").
  - Filas "Gastos (N)" y "Cuentas del viaje (N pagos / A mano)".
  - Botón principal "Agregar gasto".
  - Estados de carga, error con reintento y vacío.
- **Gastos:**
  - Lista con el ícono de la categoría, el concepto, "Pagó Jesús · entre 3 · 12 dic" y el monto.
  - Tocar un gasto propio (o cualquiera, si eres organizador) lo abre para editar; el ícono de basura pide confirmación.
  - Botón "+" en la barra, jalar para refrescar y el total de gastos arriba de la lista.
- **Nuevo gasto / Editar gasto:**
  - Una sola pantalla con concepto, monto, categoría (chips) y quién pagó (chips con avatar).
  - Participantes con casillas (por defecto, todos) y lo que le toca a cada uno, que se actualiza mientras escribes el monto.
  - Atajo "Elegir a todos / Quitar a todos".
  - En un viaje individual solo se muestran concepto, monto y categoría.
- **Cuentas del viaje:**
  - Total gastado y promedio por persona.
  - Saldo de cada integrante ("le deben $350", "debe $350", "a mano"); quien salió del viaje con saldo pendiente aparece como "(salió)".
  - Tarjetas "Jesús → José $350" con "Marcar como pagado" para quien paga, quien recibe o el organizador. Al confirmar se registra el pago y el balance se recalcula.
  - "Están a mano" cuando no hay transferencias, e historial de pagos.

Diseño: tokens del tema, íconos lucide, ningún emoji y ninguna animación nueva (las pantallas reutilizan la escala al presionar y la transición de la pila).

### Fragmentos de código

**a) Reparto al centavo** (`CalculadoraBalance.cs`). La suma siempre es el monto exacto:

```csharp
var centavos = (long)decimal.Round(monto * 100m, 0, MidpointRounding.AwayFromZero);
var baseCentavos = centavos / partes;
var sobrante = centavos % partes;
return Enumerable.Range(0, partes)
    .Select(i => (baseCentavos + (i < sobrante ? 1 : 0)) / 100m)   // $100 / 3 = 33.34 + 33.33 + 33.33
    .ToList();
```

**b) Algoritmo de liquidación** (`CalculadoraBalance.cs`). En cada vuelta al menos un saldo llega a cero, así que con n personas hay como máximo n − 1 transferencias (OE-4):

```csharp
while (deudores.Count > 0 && acreedores.Count > 0)
{
    var deudor = deudores[0];        // el que más debe
    var acreedor = acreedores[0];    // al que más le deben
    var monto = Math.Min(deudor.Monto, acreedor.Monto);
    resultado.Add(new Transferencia(deudor.Id, acreedor.Id, monto));
    // ...se reinsertan los restos, ordenados de mayor a menor
}
```

**c) Un pago no puede dejar a nadie "al revés"** (`BalanceService.cs`):

```csharp
var maximo = Math.Min(Math.Max(0, -deudor.Saldo), Math.Max(0, acreedor.Saldo));
if (monto > maximo)
    throw new ValidacionException(CodigosError.MontoExcedeDeuda, ...);
```

**d) Editar participantes con llave compuesta** (`GastoService.cs`). Se actualiza a quien sigue, se quita a quien sale y se agrega a los nuevos; borrar y volver a insertar la misma llave `(GastoId, UsuarioId)` en el mismo `SaveChanges` falla en EF:

```csharp
foreach (var p in gasto.Participantes.Where(p => !reparto.ContainsKey(p.UsuarioId)).ToList())
    gasto.Participantes.Remove(p);
foreach (var (id, monto) in reparto)
{
    var existente = gasto.Participantes.FirstOrDefault(p => p.UsuarioId == id);
    if (existente is null) gasto.Participantes.Add(new GastoParticipante { UsuarioId = id, MontoAsignado = monto });
    else existente.MontoAsignado = monto;
}
```

**e) Vista previa del reparto en la app** (`FormularioGastoScreen.tsx`). Usa el mismo orden por id que el backend para que los centavos sobrantes caigan en las mismas personas:

```tsx
const reparto = montoValido ? dividirEnPartesIguales(montoANumero(montoTexto), elegidos.length) : [];
const montoDe = (id: number) => {
  const orden = elegidos.map((m) => m.usuarioId).sort((a, b) => a - b);
  const i = orden.indexOf(id);
  return i >= 0 && reparto.length ? reparto[i] : null;
};
```

### Pruebas

**xUnit:**

- `CalculadoraBalanceTests`
  - `DividirEnPartesIguales_SumaSiempreElMontoExacto` (3 casos).
  - `CalcularTransferencias_EjemploDelDocumento_JesusLePagaAJose`.
  - `CalcularTransferencias_ComoMaximoNMenos1_YTodosQuedanEnCero` (6 casos, de 2 a 8 personas).
- `GastoServiceTests`
  - Reparto al centavo.
  - Sin participantes (400).
  - Participante que no es integrante (400).
  - No integrante (403).
  - Quien no pagó no edita (403) y el organizador sí cambia los participantes.
  - Un gasto opcional solo afecta a quienes participaron.
  - Un pago salda la deuda y no permite pagar de más (400).
  - Un tercero no registra pagos ajenos (403).

**Contra la API real:** `python docs/fase-final/verificar-gastos.py http://localhost:5080`. Son 20 casos, entre ellos que eliminar un viaje con pagos registrados responda 204 (cascada).

### Problemas y soluciones

| Problema | Solución |
|---|---|
| El PDF v1.2 no estaba en el repositorio al iniciar | Se empezó con el PDF de la semana 1 y los resúmenes; al aparecer el v1.2 se comparó y los requerimientos de gastos no cambiaban. |
| `dotnet run` con `--contentRoot` relativo buscaba la carpeta dentro de `bin/` | Se pasó la ruta absoluta del proyecto. La API temporal corrió en el puerto 5199 y se cerró al terminar. |
| Newman no está instalado y el permiso para descargarlo con `npx` fue denegado | Un ejecutor en Python (fuera del repositorio) envió las 25 peticiones de la colección y revisó el código HTTP y `error.code`: 25/25. **Falta correr la colección en Postman o Newman para ver las aserciones en JS.** |
| Una `FlatList` dentro del `ScrollView` del detalle provoca la advertencia de listas virtualizadas anidadas | La pestaña solo muestra el resumen; las listas viven en sus propias pantallas con `FlatList`. |
| Al editar, un participante que ya salió del viaje sería rechazado por el backend | El formulario solo conserva a los integrantes actuales. |
| Git sigue sin identidad configurada en la laptop | Los commits usan la misma identidad de las semanas anteriores, sin modificar la configuración global. |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | Editar o eliminar un gasto: **solo quien pagó o el organizador** (la tabla dice "integrante"). Nuevo código `SOLO_PAGADOR_U_ORGANIZADOR` (403). | Mismo criterio que se adoptó para las actividades en la v1.2; la tabla `Gastos` no tiene un campo de creador, así que se usa `PagadoPorId`. |
| 2 | 2.4 API | Nuevo endpoint `GET /api/gastos/{id}`. | El formulario de edición carga el gasto con su reparto. |
| 3 | 2.4 API | `POST /liquidaciones` lo registra quien paga, quien recibe o el organizador, y el monto no puede superar la deuda actual (`MONTO_EXCEDE_DEUDA`, 400). | Evitar pagos registrados por terceros y saldos invertidos. |
| 4 | 2.3 Errores | Nuevos códigos: `GASTO_NO_ENCONTRADO` (404), `SIN_PARTICIPANTES`, `PARTICIPANTE_NO_ES_MIEMBRO`, `PAGO_INVALIDO` y `MONTO_EXCEDE_DEUDA` (400). | CU-02, flujos 6b y 6c; CU-03, paso 5. |
| 5 | 1.7 RF-10 | "Gasto por persona" = total ÷ integrantes actuales (`promedioPorPersona`); lo que le toca a cada quien se muestra en su saldo (`corresponde`). | Con gastos opcionales, el promedio no es lo que paga cada uno. |
| 6 | 1.9 CU-03 | El balance incluye a quien salió del viaje si todavía tiene saldo pendiente, marcado con `esIntegrante: false`. | Que una deuda no desaparezca porque alguien salió del grupo. |
| 7 | 2.2 Pantallas | El monto se divide en partes iguales entre los participantes elegidos; no hay montos personalizados por persona. | Es lo que describe CU-02; los montos personalizados quedan como mejora futura. |

### Pendiente

- Probar en el celular y tomar las capturas (lista abajo).
- Correr `GO-GROUP_FaseFinal.postman_collection.json` en Postman (o Newman) para ver las aserciones en verde.
- Reiniciar la API del puerto 5080 para que tome los endpoints nuevos.
- Que no se pueda salir del viaje con saldo pendiente (hoy se permite y la deuda queda visible en el balance).

### Qué probar en el celular

1. Viaje grupal con 3 integrantes → pestaña Gastos vacía → "Agregar gasto": $100 de comida entre los 3 (se ve $33.34 / $33.33 / $33.33).
2. Quitar a una persona y ver cómo cambia el reparto en vivo; guardar sin participantes (aparece el error y el campo tiembla).
3. Con otra cuenta (participante): el gasto ajeno no se puede editar y no tiene basura.
4. Cuentas del viaje: saldos y "X → Y $..."; "Marcar como pagado" → "Están a mano" e historial de pagos.
5. Jalar para refrescar en Gastos y en Cuentas; modo avión para ver el estado de error con "Reintentar".
6. Viaje individual: el formulario solo pide concepto, monto y categoría; no aparece "Cuentas del viaje".

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Swagger con el grupo **Gastos** (7 endpoints). |
| 2 | Terminal: `dotnet test` con 50/50 y `verificar-gastos.py` con 20/20. |
| 3 | Pestaña Gastos con el total y "Te deben ...". |
| 4 | Formulario de gasto con participantes y el monto de cada uno. |
| 5 | Lista de gastos con varias categorías. |
| 6 | Cuentas del viaje con transferencias y el botón "Marcar como pagado". |
| 7 | Cuentas del viaje en "Están a mano" con el historial de pagos. |
| 8 | Postman Runner con la carpeta "1. Gastos y balance" en verde. |

---

## Bloque 2 · Pendientes rápidos: notas por día, hora nativa y modo individual (RF-07, RF-08, RF-17)

**Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: 53/53 (3 nuevas).
- `npx tsc --noEmit`: sin errores.
- `verificar-pendientes.py`: 19/19.
- `verificar-gastos.py`: 20/20 (regresión).
- Colección de Postman con el ejecutor en Python: 34/34.

Sin cambios de esquema: `Notas.Fecha` ya existía y el tipo del viaje ya estaba en `Viajes.Tipo`.

### Qué se hizo

**Backend**

| Archivo | Cambio |
|---|---|
| `Services/ReglasViaje.cs` | `ExigirGrupal(viaje, funcion)`: 400 `SOLO_VIAJE_GRUPAL` en un viaje individual. La usarán también la vaca, las votaciones y el pase de lista. |
| `Services/ViajeService.cs` | Listar integrantes y quitar a otra persona exigen un viaje grupal. Salirse sigue igual: el dueño de un viaje individual recibe `ORGANIZADOR_NO_PUEDE_SALIR`. |
| `Services/BalanceService.cs` | Registrar pagos entre integrantes exige un viaje grupal. El balance sí funciona en un viaje individual (gastos personales, sin transferencias). |
| `Common/CodigosError.cs` | `SOLO_VIAJE_GRUPAL`. |
| `GoGroup.Tests/ModoIndividualTests.cs` | 3 pruebas (ver Pruebas). |

**App**

| Archivo | Cambio |
|---|---|
| `screens/trip/NotasScreen.tsx` (antes `NotasActividadScreen.tsx`) | La hoja recibe `actividadId` **o** `fecha`. Ahora usa `FlatList` con estados de carga, error con reintento y vacío. En un viaje individual no muestra el autor. |
| `hooks/useItinerario.ts`, `services/itinerarioService.ts`, `types/dtos.ts` | `FiltroNotas` (actividad o día) y una clave de caché por cada uno. Solo las notas de actividad invalidan el contador de la lista. |
| `components/ui/CampoHora.tsx` | Selector de hora nativo: reloj de 24 h en Android y rueda en iOS, con el estilo de `CampoTexto`. La hora es opcional y se quita con la X. |
| `schemas/itinerarioSchemas.ts` | `actividadSchema` (Zod) con las mismas reglas que `ActividadRequest`. |
| `components/trip/PestanaItinerario.tsx` | Formulario de actividad con React Hook Form, Zod y `CampoHora` (antes, validación manual y la hora como texto HH:mm). Fila "Notas del día · N". En un viaje individual no se muestra "por Jesús". |
| `screens/home/FormularioViajeScreen.tsx`, `screens/trip/DetalleViajeScreen.tsx` | En un viaje individual el campo es "Presupuesto", no "Presupuesto por persona". |
| `screens/trip/GastosScreen.tsx` | En un viaje individual cada gasto muestra solo la fecha. |

**RF-17 en la app, pantalla por pantalla:**

| Pantalla | Viaje individual |
|---|---|
| Inicio (tarjeta) | "Individual" en lugar del número de personas; sin barra de la vaca. |
| Detalle | Sin código de invitación, sin integrantes, sin vaca y sin pestaña Votos; "Más" solo tiene Editar y Eliminar. |
| Itinerario y notas | Sin autor ni "por …". |
| Gastos | Sin "quién pagó", sin participantes y sin "Cuentas del viaje"; solo el total. |
| Crear o editar viaje | "Presupuesto (MXN)" y el subtítulo "Lo que piensas gastar". |

### Endpoints

No hay endpoints nuevos. Cambia la respuesta de:

| Método | Ruta | Nuevo caso |
|---|---|---|
| GET | `/api/viajes/{id}/miembros` | 400 `SOLO_VIAJE_GRUPAL` en un viaje individual. |
| DELETE | `/api/viajes/{id}/miembros/{usuarioId}` | 400 `SOLO_VIAJE_GRUPAL` al quitar a otra persona en un viaje individual. |
| POST | `/api/viajes/{id}/liquidaciones` | 400 `SOLO_VIAJE_GRUPAL` en un viaje individual. |
| GET | `/api/viajes/{id}/notas?fecha=yyyy-MM-dd` | Ya existía; ahora lo usa la app para las notas del día. |

### Pantallas

- **Itinerario:** debajo de la tira de días aparece la fila "Notas del día · 2 notas", que abre la hoja con el título "Día 1 · sábado 12 de diciembre".
- **Hoja de notas:** "Notas" (de una actividad) o "Notas del día". Lista virtualizada, autor solo en viajes grupales y un mensaje vacío propio para el día.
- **Formulario de actividad:** el campo Hora abre el reloj nativo y muestra "Sin hora" o "09:30" con una X para quitarla. Los errores aparecen debajo de cada campo y el campo tiembla.

### Fragmentos de código

**a) Regla común del modo individual** (`ReglasViaje.cs`):

```csharp
public static void ExigirGrupal(Viaje viaje, string funcion)
{
    if (viaje.Tipo != TipoViaje.Grupal)
        throw new ValidacionException(CodigosError.SoloViajeGrupal, $"{funcion} solo está disponible en viajes grupales.");
}
```

**b) Notas de una actividad o de un día con una sola hoja** (`useItinerario.ts`):

```ts
export type FiltroNotas = { actividadId: number; fecha?: undefined } | { fecha: string; actividadId?: undefined };

function claveNotas(viajeId: number, filtro: FiltroNotas) {
  return filtro.actividadId !== undefined
    ? clavesItinerario.notasActividad(viajeId, filtro.actividadId)
    : clavesItinerario.notasDia(viajeId, filtro.fecha);
}
```

**c) Hora nativa con valor opcional** (`CampoHora.tsx`):

```tsx
const abrir = () => {
  if (Platform.OS === 'android') {
    DateTimePickerAndroid.open({ value: aFecha(valor), mode: 'time', is24Hour: true, onChange: alCambiar });
  } else {
    setMostrarIOS((m) => !m);
  }
};
```

### Pruebas

**xUnit (`ModoIndividualTests`):**

- `ListarIntegrantes_ViajeIndividual_LanzaSoloViajeGrupal`
- `RegistrarPago_ViajeIndividual_LanzaSoloViajeGrupal`
- `GastosPersonales_ViajeIndividual_SeRegistranSinTransferencias`

**Contra la API real** (`verificar-pendientes.py`): notas de actividad y de día, día fuera del viaje (400), el listado del día solo trae notas generales, integrantes en un viaje grupal (200) e individual (400 `SOLO_VIAJE_GRUPAL`), el dueño no puede salirse, gasto personal (201), gasto con otra persona (400), balance sin transferencias y pago en un viaje individual (400).

### Problemas y soluciones

| Problema | Solución |
|---|---|
| La hoja de notas solo servía para actividades | Se generalizó con `FiltroNotas` y se renombró a `Notas`. |
| Dos cuerpos JSON del generador de Postman quedaron con saltos de línea reales dentro de una cadena | Se reescribieron con el ayudante `cuerpo_gasto` y una cadena de una línea. |
| Commits de la app | El renombre de la hoja y la pestaña quedaron en commits distintos: la app compila al final de la rama, no en el commit intermedio. |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.3 Errores | Nuevo código `SOLO_VIAJE_GRUPAL` (400) para las funciones de grupo en un viaje individual. | RF-17 también se cumple en el servidor, no solo ocultando botones. |
| 2 | 2.4 API | `GET /viajes/{id}/miembros`, quitar a otra persona y `POST /liquidaciones` responden 400 en viajes individuales. | Mismo motivo. |
| 3 | 1.7 RF-17 | Un viaje individual **sí** tiene gastos y balance (gastos personales, sin transferencias); el presupuesto se llama "Presupuesto". | El alcance (1.5) incluye "gastos personales" en el modo individual. |
| 4 | 2.2 Pantallas | `NotasActividad` pasa a ser `Notas` (actividad o día). La hora de una actividad se elige con el selector nativo. | RF-08 pide notas por día; mejor experiencia al capturar la hora. |

### Qué probar en el celular

1. Itinerario → "Notas del día" → agregar dos notas; cambiar de día (contador en "Ninguna") y regresar.
2. Notas de una actividad: el contador de la actividad sube y "Notas del día" no cambia.
3. Nueva actividad → Hora: se abre el reloj nativo de 24 h; elegir 09:30, quitarla con la X y guardar sin título (los campos tiemblan).
4. Crear un viaje individual: el paso 3 dice "Presupuesto (MXN)"; en el detalle no hay código, integrantes, vaca ni pestaña Votos.
5. En el viaje individual: un gasto sin "quién pagó" ni participantes, la pestaña Gastos sin "Cuentas del viaje" y las notas sin autor.

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Itinerario con la fila "Notas del día · 2 notas". |
| 2 | Hoja "Notas del día" con dos notas. |
| 3 | Selector de hora nativo abierto sobre el formulario de actividad. |
| 4 | Formulario de actividad con errores de validación. |
| 5 | Detalle de un viaje individual (sin código, integrantes ni Votos). |
| 6 | Formulario de gasto en un viaje individual (solo concepto, monto y categoría). |
| 7 | Terminal con `dotnet test` en 53/53 y `verificar-pendientes.py` en 19/19. |

---

## Bloque 3 · Catálogo, votaciones y ruleta (RF-14, RF-12, RF-16)

**Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: 63/63 (10 nuevas).
- `npx tsc --noEmit`: sin errores.
- `verificar-catalogo-votaciones.py`: 37/37.
- Regresión: `verificar-gastos.py` 20/20 y `verificar-pendientes.py` 19/19.
- Colección de Postman con el ejecutor en Python: 51/51.
- `npx expo export --platform android`: el bundle compila (7 MB), así que no hay errores de importación que `tsc` no detecte (SVG, worklets, íconos).

Sin cambios de esquema: `PlantillasCatalogo`, `ActividadesPlantilla`, `Votaciones`, `OpcionesVotacion` y `Votos` ya existían (con el índice único `(VotacionId, UsuarioId)`), igual que las 3 plantillas semilla.

### Qué se hizo

**Backend**

| Capa | Archivo | Qué hace |
|---|---|---|
| Controllers | `CatalogoController.cs`, `VotacionesController.cs` | 3 y 4 endpoints; solo leen el usuario del token y responden con `ApiResponse`. |
| Service | `CatalogoService.cs` | Filtros validados (personas de 1 a 8, rango de días) y "usar": arma el `CrearViajeRequest` con el destino, la duración y el costo de la plantilla. Una plantilla inactiva responde 404. |
| Service | `ViajeService.CrearDesdePlantillaAsync` | Crea el viaje, el organizador y las actividades (día N → FechaInicio + N − 1) en **un solo `SaveChanges`** y guarda `PlantillaId`. |
| Service | `VotacionService.cs` | Solo viajes grupales; crear y cerrar solo el organizador; de 2 a 8 opciones distintas; un voto por persona; nada de votar en una votación cerrada ni por una opción de otra votación. |
| Repository | `CatalogoVotacionRepositories.cs` | `CatalogoRepository` (filtros en SQL, actividades ordenadas) y `VotacionRepository`, que atrapa el `DbUpdateException` del índice único cuando llegan dos votos al mismo tiempo. |
| DTOs | `CatalogoVotacionRequests.cs`, `CatalogoVotacionResponses.cs` | `UsarPlantillaRequest`, `CrearVotacionRequest`, `VotarRequest`, `PlantillaResumenResponse`, `PlantillaDetalleResponse` y `VotacionResponse` (con `miVotoOpcionId`, `totalVotos` y `totalIntegrantes`). |
| Errores | `CodigosError.cs` | `PLANTILLA_NO_ENCONTRADA` (404), `VOTACION_NO_ENCONTRADA` (404), `VOTACION_CERRADA` (409), `YA_VOTO` (409) y `OPCION_INVALIDA` (400). |

**App**

| Archivo | Qué hace |
|---|---|
| `screens/explore/ExplorarScreen.tsx` | Deja de ser un marcador: `FlatList` del catálogo con chips de personas (Todas, Solo yo, 2, 4, 6, 8) y duración (1 a 3, 4 o 5, 6 o más). Al cambiar de filtro conserva la lista anterior (`keepPreviousData`) con opacidad baja mientras llega la nueva. |
| `screens/explore/DetallePlantillaScreen.tsx` | Datos de la plantilla, actividades por día en una `FlatList` y el formulario "Usar esta plantilla" (React Hook Form + Zod) con el regreso calculado. Al crear, abre el viaje nuevo. |
| `components/trip/TarjetaVotacion.tsx` | Votación: tocar una opción vota (con confirmación, porque no se puede cambiar); después se ven las barras de resultados. Muestra la ganadora (trofeo) y el empate con "Desempatar con la ruleta"; el organizador tiene "Cerrar votación". |
| `components/trip/PestanaVotos.tsx` | Pestaña Votos del detalle: hasta 3 votaciones abiertas, "Ver todas (N)" y "Nueva votación" para el organizador. |
| `screens/trip/VotacionesScreen.tsx`, `FormularioVotacionScreen.tsx` | `FlatList` con todas las votaciones; formulario con `useFieldArray` de 2 a 8 opciones. |
| `screens/home/RuletaScreen.tsx` | Ruleta (RF-16) sin backend: de 2 a 12 opciones, la rueda dibujada con `react-native-svg` y el giro con `withTiming` en el hilo de UI. Se abre desde "Más" en el viaje o con las opciones de un empate. |
| `schemas/votacionSchemas.ts`, `hooks/useCatalogo.ts`, `hooks/useVotaciones.ts`, servicios y `types/dtos.ts` | Zod, React Query y tipos. Votar y cerrar reemplazan la votación en la caché con la respuesta del servidor, sin volver a pedir la lista. |
| `navigation/*` | Rutas `DetallePlantilla` y `Ruleta` en la pila raíz, y `Votaciones` y `FormularioVotacion` en `TripStack`. |

### Endpoints

| Método | Ruta | Respuestas | Regla |
|---|---|---|---|
| GET | `/api/catalogo?personas=&diasMin=&diasMax=` | 200, 400, 401 | Cualquier usuario con sesión; solo plantillas activas, ordenadas por costo. |
| GET | `/api/catalogo/{id}` | 200, 404 | Con sus actividades por día y hora. |
| POST | `/api/catalogo/{id}/usar` | 201, 400, 404 | Crea un viaje propio (individual o grupal) con fechas, presupuesto y actividades. |
| GET | `/api/viajes/{id}/votaciones` | 200, 400, 403 | Solo integrantes de un viaje grupal; las abiertas primero. |
| POST | `/api/viajes/{id}/votaciones` | 201, 400, 403 | Solo el organizador; de 2 a 8 opciones distintas. |
| POST | `/api/votaciones/{id}/votos` | 201, 400, 403, 404, 409 | Un voto por persona; votación abierta; opción de esa votación. |
| PATCH | `/api/votaciones/{id}/cerrar` | 200, 403, 404, 409 | Solo el organizador. |

### Pantallas

- **Explorar:** título, dos filas de chips y las tarjetas con el título, el destino, los días, las personas y el costo por persona. Si ningún plan cumple los filtros, aparece un vacío con "Quitar filtros".
- **Plan recomendado:** encabezado con los datos, la descripción, el itinerario por día y la tarjeta "Usar esta plantilla" (nombre opcional, Grupal/Individual, salida y regreso calculado).
- **Pestaña Votos:** tarjetas de las votaciones abiertas. Antes de votar, las opciones se tocan; después aparecen las barras con los votos y una palomita en la tuya.
- **Votaciones:** la lista completa con refresco y "+" para el organizador.
- **Nueva votación:** pregunta y opciones dinámicas (agregar y quitar).
- **Ruleta:** rueda en dos tonos neutros con el puntero de acento; la rebanada ganadora se pinta de acento al terminar, que vibra y anuncia "Salió: …". Debajo están las opciones como chips quitables y el campo para agregar.

### Fragmentos de código

**a) Viaje desde plantilla en una sola transacción** (`ViajeService.cs`):

```csharp
foreach (var a in plantilla?.Actividades ?? [])
{
    var fecha = req.FechaInicio.Value.AddDays(a.Dia - 1);
    if (fecha > req.FechaFin.Value) continue;
    viaje.Actividades.Add(new Actividad { Titulo = a.Titulo, Fecha = fecha, HoraInicio = a.Hora,
                                          CostoEstimado = a.CostoEstimado, CreadoPorId = usuarioId });
}
await viajes.AgregarAsync(viaje, ct);   // viaje + organizador + actividades: un SaveChanges
```

**b) Voto único también ante dos toques simultáneos** (`VotacionRepository`):

```csharp
db.Votos.Add(voto);
try { await db.SaveChangesAsync(ct); return true; }
catch (DbUpdateException)              // índice único (VotacionId, UsuarioId)
{
    db.Entry(voto).State = EntityState.Detached;
    return false;                      // → 409 YA_VOTO
}
```

**c) La ruleta decide primero y la animación solo lo muestra** (`RuletaScreen.tsx`):

```tsx
const indice = Math.floor(Math.random() * n);
const porcion = 360 / n;
// El puntero está arriba: la rueda debe girar 360 − (indice + 0.5)·porción (más un desvío dentro de la rebanada).
const destinoEnVuelta = (360 - (indice + 0.5) * porcion + desvio + 360) % 360;
const destino = actual + (reducir ? 0 : VUELTAS * 360) + ((destinoEnVuelta - actual + 360) % 360);
giro.value = withTiming(destino, { duration: reducir ? 300 : 3600, easing: Easing.out(Easing.cubic) }, (fin) => {
  if (fin) scheduleOnRN(terminar, indice);
});
```

### Pruebas

**xUnit (`CatalogoVotacionTests`):**

- `ListarCatalogo_FiltraPorPersonasYDias_YOcultaInactivas`
- `UsarPlantilla_CreaViajeConFechasPresupuestoYActividadesPorDia`
- `UsarPlantilla_Inactiva_LanzaNoEncontrada404`
- `CrearVotacion_Participante_LanzaSoloOrganizador403`
- `CrearVotacion_OpcionesInvalidas_LanzaOpcionInvalida400` (3 casos: una opción, repetidas y 9 opciones)
- `Votar_UnaSolaVezPorPersona_YNoEnVotacionCerrada`
- `Votar_OpcionDeOtraVotacion_LanzaOpcionInvalida400`
- `Votaciones_ViajeIndividual_LanzaSoloViajeGrupal`

**Contra la API real** (`verificar-catalogo-votaciones.py`, 37 casos):

- Catálogo: filtros, 400 de filtros inválidos, 401 sin token, detalle, 404, y usar la plantilla 1, revisando fechas, presupuesto, código y actividades copiadas.
- Votaciones: 403 al participante, 400 de opciones, voto, 409 `YA_VOTO`, 400 de opción ajena, 403 y 200 al cerrar, 409 `VOTACION_CERRADA`, el orden de la lista, 400 en un viaje individual y eliminar un viaje con votos (204).

### Problemas y soluciones

| Problema | Solución |
|---|---|
| Bash dejó de aceptar los heredocs largos con código TypeScript | Los archivos se escriben con el editor y los scripts de edición se guardan como `.py` aparte. |
| `InlineData(new[] { ... })` con un solo parámetro `string[]` no compila (CS0182) | Las opciones van en una cadena separada por `|`. |
| El script de verificación sumaba un `str` cuando la condición devolvía un texto | `bool(...)` en `chk`. |
| El ejecutor de la colección no entendía `d.opciones[0].id` | Se ajustó el ejecutor, que vive fuera del repositorio; la colección ya estaba bien. |
| Una `FlatList` dentro del `ScrollView` del detalle | La pestaña muestra máximo 3 votaciones abiertas y la lista completa vive en su propia pantalla. |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | Filtros del catálogo: `personas` (cabe en el rango de la plantilla), `diasMin` y `diasMax`. | El documento dice "filtrar por número de personas y duración" sin definir los parámetros. |
| 2 | 2.4 API | `POST /catalogo/{id}/usar` recibe `{ nombre?, tipo, fechaInicio }`; la fecha de fin, el destino y el presupuesto salen de la plantilla. | Que crear desde una plantilla sea un solo paso. |
| 3 | 2.4 API | Crear y cerrar votaciones: **solo el organizador** (RF-12). Votar responde 201 con la votación actualizada. | La columna de permisos de la tabla 2.4 está desfasada; se sigue RF-12. |
| 4 | 1.7 RF-12 | De 2 a 8 opciones distintas por votación; el voto no se puede cambiar. | "Votar una sola vez". |
| 5 | 2.3 Errores | `PLANTILLA_NO_ENCONTRADA`, `VOTACION_NO_ENCONTRADA`, `VOTACION_CERRADA`, `YA_VOTO` y `OPCION_INVALIDA`. | Nuevos casos. |
| 6 | 2.2 Pantallas | La ruleta admite de 2 a 12 opciones, se abre desde "Más" en el viaje y desempata votaciones cerradas. | RF-16 no define límites ni el punto de acceso. |
| 7 | 2.2 Pantallas | Explorar = catálogo; el CRUD de plantillas se hace en el bloque de administración (RF-15). | Orden acordado de los bloques. |

### Qué probar en el celular

1. Explorar: cambiar los chips (por ejemplo "Solo yo" deja solo Barrancas del Cobre) y "Quitar filtros" cuando no hay resultados.
2. Abrir "CDMX cultural", elegir la salida y "Crear mi viaje": se abre el viaje con 3 días y las actividades ya en el itinerario.
3. Votos (organizador): "Nueva votación" con 3 opciones; agregar y quitar opciones; intentar guardar con opciones repetidas.
4. Con la cuenta del participante: votar (confirmación), ver las barras y la palomita; volver a tocar no permite votar otra vez.
5. Organizador: cerrar la votación; con un empate aparece "Desempatar con la ruleta".
6. Ruleta desde "Más": agregar y quitar opciones, girar; probar con "Quitar animaciones" de Android (giro corto).

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Explorar con filtros aplicados. |
| 2 | Plan recomendado con el itinerario por día y "Usar esta plantilla". |
| 3 | El viaje creado desde la plantilla (pestaña Itinerario llena). |
| 4 | Pestaña Votos antes de votar (opciones tocables). |
| 5 | Votación con resultados y tu voto marcado. |
| 6 | Votación cerrada con trofeo o con "Desempatar con la ruleta". |
| 7 | Nueva votación con varias opciones. |
| 8 | Ruleta girando y ruleta con el resultado. |
| 9 | Swagger con los grupos Catalogo y Votaciones; terminal con `dotnet test` en 63/63 y el script en 37/37. |

---

## Bloque 4 · Vaca, pase de lista y administración (RF-11, RF-13, RF-15)

**Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: 73/73 (10 nuevas).
- `npx tsc --noEmit`: sin errores.
- `npx expo export --platform android`: el bundle compila (7.1 MB).
- `verificar-vaca-pase-admin.py`: 51/51, con subidas multipart reales.
- Regresión: `verificar-gastos.py` 20/20, `verificar-pendientes.py` 19/19 y `verificar-catalogo-votaciones.py` 37/37.
- Colección de Postman con el ejecutor en Python: 71/71.

Sin cambios de esquema: `Aportaciones` (con `ComprobanteUrl NVARCHAR(300)`), `PasesLista`, `ConfirmacionesPase` y `Usuarios.Activo` ya existían. **Dependencia nueva:** `expo-image-picker` ~58.0.10 (ya aparecía en la sección 2.2 del documento), con su plugin en `app.json` y el texto del permiso de fotos en español.

### Qué se hizo

**Backend**

| Capa | Archivo | Qué hace |
|---|---|---|
| Almacenamiento | `Almacenamiento/IAlmacenamientoArchivos.cs`, `AlmacenamientoLocal.cs` | Interfaz con `GuardarAsync`, `AbrirAsync` y `EliminarAsync`. La implementación local guarda en `wwwroot/uploads/comprobantes/<guid>.<ext>` (nunca usa el nombre original) y bloquea claves con `../`. La API **no** usa `UseStaticFiles`: los archivos solo salen por el endpoint protegido. Para pasar a Azure Blob Storage basta con otra clase que implemente la interfaz y una línea en `Program.cs`. |
| Service | `AportacionService.cs` | Vaca: solo viajes grupales; el monto debe ser mayor que 0 con 2 decimales; el comprobante es obligatorio, de máximo 5 MB y JPG o PNG **revisado por sus primeros bytes**; solo el organizador confirma, una vez; al confirmar, `MiembrosViaje.Confirmado = 1`. Si la BD falla después de guardar el archivo, lo borra. |
| Service | `PaseListaService.cs` | Lo lanza solo el organizador, que queda confirmado; el vigente es el más reciente durante 2 h; un pase nuevo reemplaza al anterior; se confirma una vez y solo el vigente. |
| Service | `AdminService.cs` | Buscar usuarios (máximo 200), activar o desactivar (no a uno mismo) y el CRUD de plantillas, que valida que las personas y los días de las actividades sean coherentes y reemplaza las actividades completas. |
| Repository | `VacaPaseAdminRepositories.cs` | `AportacionRepository`, `PaseListaRepository` (atrapa la confirmación duplicada por la llave compuesta) y `AdminRepository`. |
| Controllers | `AportacionesController.cs`, `PasesListaController.cs`, `AdminController.cs`, `CatalogoController.cs` | Multipart con límite de tamaño, archivo con `Cache-Control: private`, `[Authorize(Roles = "Admin")]` en `/api/admin/*` y en POST/PUT/DELETE `/api/catalogo`. |
| Seguridad | `Program.cs` (`OnTokenValidated`) | Un token de una cuenta desactivada deja de servir **de inmediato** (401), sin esperar a que caduquen sus 24 h. |
| Errores | `CodigosError.cs` | `APORTACION_NO_ENCONTRADA`, `APORTACION_YA_CONFIRMADA`, `COMPROBANTE_INVALIDO`, `MONTO_INVALIDO`, `PASE_NO_ENCONTRADO`, `PASE_EXPIRADO`, `YA_CONFIRMO`, `NO_PUEDE_DESACTIVARSE` y `PLANTILLA_INVALIDA`. |
| Otros | `.gitignore` | `backend/GoGroup.Api/wwwroot/uploads/` no se sube al repositorio. |

**App**

| Archivo | Qué hace |
|---|---|
| `screens/trip/VacaScreen.tsx` | Progreso, total confirmado y por confirmar, meta por persona y la `FlatList` de aportaciones con "Ver comprobante" y "Confirmar" (organizador). |
| `screens/trip/FormularioAportacionScreen.tsx` | Monto y foto de la galería (React Hook Form + Zod) con vista previa; la foto se comprime a `quality 0.7` y se rechaza si pasa de 5 MB. Se envía como `multipart/form-data`. |
| `screens/trip/ComprobanteScreen.tsx` | La imagen a pantalla completa, pedida con el JWT en el encabezado, con estados de carga y error con reintento. |
| `screens/trip/PaseListaScreen.tsx` | Pase vigente: mensaje, "3 de 5 ya están · se cierra a las 20:00", "Estoy aquí" y una `FlatList` de presentes y pendientes. El organizador lo lanza con un mensaje opcional. Mientras la pantalla está abierta consulta cada 5 s. |
| `components/trip/AvisoPaseLista.tsx` | Aviso en el detalle del viaje cuando hay un pase sin confirmar, con "Estoy aquí" ahí mismo (consulta cada 15 s solo con el detalle a la vista). |
| `screens/admin/AdminScreen.tsx` | Pestañas Usuarios (búsqueda con espera de 350 ms y `Switch` para activar o desactivar, con confirmación) y Catálogo (todas las plantillas, Visible u Oculta). |
| `screens/admin/FormularioPlantillaScreen.tsx` | Crear o editar una plantilla con `useFieldArray` de actividades (día, hora nativa, título y costo), el interruptor "Visible en el catálogo" y Eliminar. |
| Accesos | `DetalleViajeScreen.tsx`, `PestanaGastos.tsx`, `PerfilScreen.tsx` | La barra de la vaca del detalle abre la Vaca; "Más" agrega Vaca y Pase de lista (solo en viajes grupales); la pestaña Gastos muestra "Vaca · 1 de 2"; Perfil muestra "Panel de administración" solo al rol Admin. |

### Endpoints

| Método | Ruta | Respuestas | Regla |
|---|---|---|---|
| GET | `/api/viajes/{id}/aportaciones` | 200, 400, 403 | Vaca: progreso, montos y aportaciones (solo integrantes de un viaje grupal). |
| POST | `/api/viajes/{id}/aportaciones` | 201, 400, 403 | `multipart/form-data` con `monto` y `comprobante` (JPG o PNG de máximo 5 MB). |
| PATCH | `/api/aportaciones/{id}/confirmar` | 200, 403, 404, 409 | Solo el organizador; una vez. |
| GET | `/api/aportaciones/{id}/comprobante` | 200, 401, 403, 404 | La imagen, solo para integrantes del viaje. **Nuevo.** |
| POST | `/api/viajes/{id}/pases-lista` | 201, 400, 403 | Solo el organizador; mensaje opcional. |
| GET | `/api/viajes/{id}/pases-lista/activo` | 200, 400, 403 | `data: null` si no hay un pase vigente. |
| POST | `/api/pases-lista/{id}/confirmar` | 200, 403, 404, 409 | Solo el pase vigente; una vez. |
| GET | `/api/admin/usuarios?buscar=` | 200, 403 | Solo Admin. |
| PATCH | `/api/admin/usuarios/{id}/estado` | 200, 400, 403, 404 | Solo Admin; no a uno mismo. |
| GET | `/api/admin/catalogo` | 200, 403 | Solo Admin; incluye las plantillas ocultas. **Nuevo.** |
| POST / PUT / DELETE | `/api/catalogo` y `/api/catalogo/{id}` | 201/200/204, 400, 403, 404 | Solo Admin; las actividades se reemplazan completas; al eliminar, los viajes creados con la plantilla se conservan (`PlantillaId = NULL`). |

### Pantallas

- **Vaca:** tarjeta con la barra "1 de 2 ya aportaron", Confirmado y Por confirmar en grande, y la meta. Cada aportación muestra avatar, nombre, fecha, monto, estado (verde si está confirmada) y las acciones.
- **Mi aportación:** campo de monto, un recuadro punteado para elegir la foto (después muestra la foto) y la nota "GO-GROUP no mueve dinero".
- **Comprobante:** la imagen en negro con el título "Jesús · $1,500.50".
- **Pase de lista:** tarjeta con el mensaje y el progreso, "Estoy aquí", las listas "Aquí · 2" (con hora) y "Faltan · 1", y el formulario del organizador.
- **Detalle del viaje:** el aviso de acento "Pase de lista · ¿Ya están en el lobby? · Estoy aquí" debajo del código.
- **Administración:** el selector Usuarios/Catálogo, el buscador y las filas con el `Switch`; en Catálogo, "Visible" u "Oculta" y el "+".
- **Plantilla:** el formulario con las tarjetas de actividad y "Agregar actividad".

### Fragmentos de código

**a) El tipo del archivo se revisa por su contenido, no por su nombre** (`AportacionService.cs`):

```csharp
var b = memoria.GetBuffer();
if (memoria.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return (memoria, ".jpg", "image/jpeg");
if (memoria.Length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47 /* … */) return (memoria, ".png", "image/png");
throw new ValidacionException(CodigosError.ComprobanteInvalido, "El comprobante debe ser una imagen JPG o PNG.");
```

**b) Almacenamiento intercambiable** (`Program.cs`):

```csharp
// Archivos subidos: hoy en disco; para Azure Blob Storage basta con registrar otra implementación aquí.
builder.Services.AddSingleton<IAlmacenamientoArchivos, AlmacenamientoLocal>();
```

**c) Ruta segura dentro de la carpeta de uploads** (`AlmacenamientoLocal.cs`):

```csharp
var ruta = Path.GetFullPath(Path.Combine(raiz, clave));
if (!ruta.StartsWith(raiz + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
    throw new InvalidOperationException("Clave de archivo inválida.");
```

**d) Cuenta desactivada = token inválido de inmediato** (`Program.cs`):

```csharp
OnTokenValidated = async ctx =>
{
    var id = ctx.Principal?.FindFirst(Claims.Id)?.Value;
    var db = ctx.HttpContext.RequestServices.GetRequiredService<GoGroupDbContext>();
    if (!int.TryParse(id, out var usuarioId) || !await db.Usuarios.AnyAsync(u => u.Id == usuarioId && u.Activo))
        ctx.Fail("La cuenta no existe o está desactivada.");
},
```

**e) Subir la foto desde React Native** (`grupoService.ts`):

```ts
const form = new FormData();
form.append('monto', monto.toFixed(2));
form.append('comprobante', { uri: imagen.uri, name: imagen.nombre, type: imagen.mimeType } as unknown as Blob);
await api.post(`/viajes/${viajeId}/aportaciones`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 });
```

**f) Ver una imagen protegida** (`grupoService.ts`): `{ uri: API_URL + ruta, headers: { Authorization: 'Bearer …' } }` en el `Image` de React Native.

### Pruebas

**xUnit (`VacaPaseAdminTests`)**, con `AlmacenamientoFalso` en memoria y `RelojFalso`:

- `RegistrarAportacion_ComprobanteFaltanteNoImagenOMuyGrande_LanzaComprobanteInvalido400`
- `ConfirmarAportacion_SoloOrganizador_UnaVez_YCuentaEnElProgresoDeLaVaca`
- `Comprobante_NoIntegrante_LanzaProhibido_YIntegranteLoAbre`
- `Vaca_ViajeIndividual_LanzaSoloViajeGrupal`
- `LanzarPase_SoloOrganizador_YQuedaConfirmadoQuienLoLanza`
- `ConfirmarPase_UnaVez_SoloElVigente_YExpiraALasDosHoras`
- `CambiarEstado_AdminNoPuedeDesactivarse_YDesactivaAOtro`
- `CrearPlantilla_Incoherente_LanzaPlantillaInvalida400` (2 casos)
- `EditarPlantilla_ReemplazaLasActividades`

**Contra la API real** (`verificar-vaca-pase-admin.py`, 51 casos), con multipart real:

- Vaca: comprobante faltante, ejecutable renombrado a .jpg, más de 5 MB, monto 0 y no integrante (400 y 403); un JPG válido (201); el comprobante para un integrante devuelve los mismos bytes (200), para un no integrante 403 y sin token 401; confirmar (403, 200 y 409); los totales de la vaca y la barra del detalle del viaje.
- Pase de lista: el ciclo completo.
- Administración: un usuario normal recibe 403; buscar; no desactivarse a sí mismo; desactivar a otro, cuyo token responde **401 de inmediato** y cuyo login responde 403 `CUENTA_DESACTIVADA`; reactivar; el CRUD de plantillas (403, 400 y 201; oculta = 404 para el público pero visible para el admin); eliminar una plantilla conserva los viajes creados con ella.

### Problemas y soluciones

| Problema | Solución |
|---|---|
| Revisar solo la extensión dejaría pasar cualquier archivo renombrado | Se reconocen JPG y PNG por sus primeros bytes y el nombre se genera en el servidor. |
| Un token de 24 h seguía sirviendo después de desactivar la cuenta | Validación en `OnTokenValidated` (una consulta por la llave primaria por petición). |
| `wwwroot` suele servirse como estático | La API no llama a `UseStaticFiles`; la carpeta `uploads` está en `.gitignore` y solo se lee desde el endpoint protegido. |
| Sin notificaciones push para el pase de lista | Consulta periódica solo con la pantalla en foco (5 s en el pase, 15 s en el detalle). |
| El ejecutor de la colección no soportaba `formdata` ni `oneOf` | Se reescribió el ejecutor, que vive fuera del repositorio. La subida con foto en Postman requiere elegir el archivo a mano; está cubierta por el script. |
| La API temporal bloqueaba la carpeta de compilación al repetir el build | Se detiene la instancia antes de la verificación final. |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | `POST /aportaciones` usa `multipart/form-data` (monto + archivo); nuevo `GET /aportaciones/{id}/comprobante` protegido. `ComprobanteUrl` guarda la clave interna, no una URL pública. | Decisión aprobada: archivos locales con nombre aleatorio, servidos solo a integrantes, detrás de `IAlmacenamientoArchivos`. |
| 2 | 2.4 API | `GET /viajes/{id}/aportaciones` devuelve el resumen de la vaca (progreso, montos y meta) junto con la lista. | Una sola petición para la pantalla. |
| 3 | 1.7 RF-13 | Un pase de lista está vigente 2 h; uno nuevo reemplaza al anterior; quien lo lanza queda confirmado. | El documento no define la duración ni qué pasa con el anterior. |
| 4 | 2.4 API | Nuevo `GET /api/admin/catalogo` (incluye ocultas). El CRUD de plantillas sigue en `/api/catalogo` con rol Admin, como dice el documento. | El público solo ve las plantillas activas. |
| 5 | 2.6 Seguridad | Una cuenta desactivada pierde el acceso de inmediato aunque tenga un token vigente. | Que "desactivar" tenga efecto real. |
| 6 | 2.3 Errores | Los 9 códigos nuevos de la tabla de Qué se hizo. | Nuevos casos. |
| 7 | 2.2 Librerías | `expo-image-picker` instalado (ya estaba listado en el documento). | Comprobante de la vaca. |

### Pendiente

- **Eliminar un viaje deja sus comprobantes en el disco** (la BD los borra en cascada, los archivos no). Opción: borrar los archivos desde `ViajeService.EliminarAsync` o con una limpieza periódica.
- ~~No se puede rechazar ni borrar una aportación equivocada.~~ **Resuelto en "Ajustes del cierre":** quien la registró puede eliminarla mientras siga pendiente.
- Avisos push del pase de lista (hoy se consulta con la pantalla abierta).
- ~~Cambiar la contraseña del administrador semilla.~~ **Resuelto en "Ajustes del cierre"** (`Seed:AdminPassword`).

### Qué probar en el celular

1. Participante → Más → Vaca → "Registrar mi aportación": se pide el permiso de fotos; elegir una foto, ver la vista previa y enviar. Aparece como Pendiente.
2. Organizador → Vaca → "Ver comprobante" (se ve la foto) → "Confirmar": la barra cambia en la Vaca, en el detalle, en Gastos y en Inicio.
3. Organizador → Pase de lista → "Lanzar". En el celular del participante, al abrir el detalle aparece el aviso → "Estoy aquí". En unos segundos el organizador ve que llegó.
4. Lanzar uno nuevo (pide confirmación) y comprobar que todos vuelven a "Faltan".
5. Iniciar sesión como `admin@gogroup.mx` → Perfil → "Panel de administración": buscar a alguien y desactivarlo. En ese otro celular, la siguiente acción cierra la sesión.
6. Catálogo del admin: crear una plantilla con 2 actividades, verla en Explorar, ocultarla (desaparece) y eliminarla.

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Vaca con aportaciones pendientes y confirmadas. |
| 2 | Formulario "Mi aportación" con la foto elegida. |
| 3 | Comprobante a pantalla completa. |
| 4 | Pase de lista con presentes y pendientes. |
| 5 | Aviso del pase de lista en el detalle del viaje. |
| 6 | Panel de administración: Usuarios con un `Switch` apagado. |
| 7 | Panel de administración: Catálogo y el formulario de una plantilla. |
| 8 | Terminal: el ejecutable renombrado rechazado (400) y el token desactivado (401) en `verificar-vaca-pase-admin.py`. |
| 9 | Explorador de archivos: `wwwroot/uploads/comprobantes` con nombres aleatorios. |

---

## Bloque 5 · Pulido visual: login y accesorios del avatar (RF-03)

**Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: 77/77 (4 nuevas).
- `npx tsc --noEmit`: sin errores.
- `npx expo export --platform android`: el bundle compila (7.1 MB).
- `verificar-accesorios.py`: 11/11.
- Colección de Postman con el ejecutor en Python: 75/75.

Sin cambios de esquema: la columna `Usuarios.AvatarAccesorios NVARCHAR(200)` existía desde la migración `Inicial` y no se usaba.

### Qué se hizo

**Backend**

| Archivo | Cambio |
|---|---|
| `Services/UsuarioService.cs` | `ZonaDeAccesorio`: 6 accesorios en 3 zonas (cabeza: gorra, sombrero, audífonos; ojos: lentes; cuello: bufanda, moño). `ValidarAccesorios` normaliza (minúsculas, sin repetir) y exige **uno por zona**. Se guardan como `"gorra,lentes"`. |
| `DTOs/Requests/AuthRequests.cs` | `ActualizarPerfilRequest.AvatarAccesorios` (opcional): `null` = no cambiar, `[]` = quitar todos. |
| `DTOs/Responses/Responses.cs`, `DTOs/Mapeos.cs` | `UsuarioResponse` y `MiembroResponse` incluyen `avatarAccesorios: string[]`. |
| `Common/CodigosError.cs` | `ACCESORIO_INVALIDO` (400). |
| `GoGroup.Tests/AccesoriosTests.cs` | 4 pruebas: se guardan y se devuelven, dos en la cabeza (400), uno inexistente (400), y la diferencia entre `null` (conserva) y `[]` (quita). |

**App**

| Archivo | Cambio |
|---|---|
| `components/ui/AccesoriosAvatar.tsx` | Los 6 accesorios en SVG con la **misma retícula de 48 × 48** que los animales (cabeza en (24, 27) con radio 13), así quedan bien en los 12. Colores planos; se dibuja primero el cuello, luego los ojos y al final la cabeza. |
| `components/ui/Avatar.tsx` | Nueva prop `accesorios`: una capa SVG absoluta encima del animal (no encima de una foto propia). |
| `theme/avatares.ts` | `ACCESORIOS`, `ordenarAccesorios` y `alternarAccesorio` (al poner uno, quita el de su misma zona). |
| `screens/profile/PerfilScreen.tsx` | Sección "Accesorios": 6 chips con la vista previa del accesorio sobre tu animal; el avatar grande se actualiza en vivo y "Guardar cambios" se activa solo si hubo cambios. |
| Inicio, Detalle (integrantes), Formulario de gasto, Cuentas, Vaca y Pase de lista | Muestran los accesorios. En Cuentas, Vaca y Pase de lista se toman de los integrantes del viaje, que ya están en caché, sin pedir nada más al servidor. |
| `screens/auth/LoginScreen.tsx` | **Rediseño:** el planeta arriba (el mismo de la Splash y de Inicio; mide 42 % del ancho y como máximo 172 dp), el logo grande, el lema "Planea, divide y decide en grupo." y el formulario dentro de una **tarjeta** (`superficie`, borde, esquinas de 16 dp). Con el teclado abierto el planeta se desvanece y se desmonta, lo que da espacio en pantallas de 5" y detiene su reloj de animación. |
| `screens/auth/RegistroScreen.tsx` | La misma tarjeta para los campos, para que las dos pantallas se vean iguales. |

### Endpoints

Sin endpoints nuevos. Cambian:

| Método | Ruta | Cambio |
|---|---|---|
| PUT | `/api/usuarios/me` | Acepta `avatarAccesorios` (lista de claves); 400 `ACCESORIO_INVALIDO`. |
| GET | `/api/usuarios/me`, respuestas de auth, `/api/viajes/{id}` | `avatarAccesorios` en el usuario y en cada integrante. |

### Pantallas

- **Login:** de arriba hacia abajo: el planeta girando con el avión, "GO-GROUP" grande con el guion de acento, el lema, la tarjeta con "Inicia sesión", correo, contraseña, botón, "o", Google y, fuera de la tarjeta, "¿No tienes cuenta? Regístrate". Al tocar un campo, el planeta se va y el logo se hace pequeño.
- **Perfil:** el avatar grande con sus accesorios, la cuadrícula de animales y debajo la fila de accesorios (cada chip muestra tu animal con ese accesorio y su nombre; el elegido lleva borde de acento).

### Fragmentos de código

**a) Uno por zona** (`UsuarioService.cs`):

```csharp
if (claves.Any(c => !ZonaDeAccesorio.ContainsKey(c)))
    throw new ValidacionException(CodigosError.AccesorioInvalido, "Ese accesorio no existe.");
if (claves.GroupBy(c => ZonaDeAccesorio[c]).Any(g => g.Count() > 1))
    throw new ValidacionException(CodigosError.AccesorioInvalido, "Solo puedes usar un accesorio por zona (cabeza, ojos y cuello).");
return claves.Count == 0 ? null : string.Join(',', claves);
```

**b) Alternar un accesorio en la app** (`theme/avatares.ts`):

```ts
export function alternarAccesorio(actuales: readonly string[], clave: ClaveAccesorio): ClaveAccesorio[] {
  const lista = ordenarAccesorios(actuales);
  if (lista.includes(clave)) return lista.filter((c) => c !== clave);
  return [...lista.filter((c) => ACCESORIOS[c].zona !== ACCESORIOS[clave].zona), clave];
}
```

**c) Capa de accesorios sobre el animal** (`Avatar.tsx`):

```tsx
<AvatarAnimal animal={clave} tamano={tamano * 0.92} />
{accesorios?.length ? <AccesoriosAvatar accesorios={accesorios} tamano={tamano * 0.92} /> : null}
```

### Problemas y soluciones

| Problema | Solución |
|---|---|
| Una sesión guardada antes de esta versión no trae `avatarAccesorios` | El campo es opcional en el tipo `Usuario` y se trata como lista vacía; se llena al guardar el perfil o al volver a iniciar sesión. |
| Pedir los accesorios de cada persona en Cuentas, Vaca y Pase de lista | Se cruzan con los integrantes del viaje, que ya están en la caché de React Query. |
| El planeta y el teclado no caben juntos en 5" | Se desmonta con el teclado abierto (desvanecimiento de 150 ms); su animación se detiene. |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 1.7 RF-03 | Se implementan los accesorios: 6 en 3 zonas, máximo uno por zona. | El RF-03 dice "avatar de animal con accesorios" sin definirlos. |
| 2 | 2.4 API | `PUT /usuarios/me` acepta `avatarAccesorios`; el usuario y los integrantes los devuelven. Nuevo código `ACCESORIO_INVALIDO`. | Mismo motivo. |
| 3 | Diseño | Login con el planeta y el formulario en una tarjeta; Registro con la misma tarjeta. | Pedido del equipo. |

### Qué probar en el celular

1. Cerrar sesión: el Login muestra el planeta girando; tocar el correo hace que el planeta se vaya y la tarjeta suba; cerrar el teclado lo regresa.
2. Enviar el formulario vacío: los campos tiemblan dentro de la tarjeta.
3. Perfil → Accesorios: poner gorra y luego sombrero (se quita la gorra), agregar lentes y bufanda, guardar.
4. Ver el avatar con accesorios en Inicio, en los integrantes del viaje, en el formulario de gasto, en Cuentas, en la Vaca y en el Pase de lista (con otra cuenta del mismo viaje).
5. Revisar los 12 animales con los 6 accesorios (orejas y cuernos no deberían tapar nada importante).

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Login con el planeta y la tarjeta. |
| 2 | Login con el teclado abierto (sin planeta). |
| 3 | Registro con la tarjeta. |
| 4 | Perfil con la fila de accesorios y el avatar grande con gorra, lentes y bufanda. |
| 5 | Lista de integrantes del viaje con avatares con accesorios. |
| 6 | Una cuadrícula con varios animales y accesorios distintos. |

---

## Bloque 6 · Cierre: demo, limpieza, verificación completa y `main`

### Qué se hizo

| Tarea | Detalle |
|---|---|
| Comprobantes huérfanos | `ViajeService.EliminarAsync` anota las claves de los comprobantes, elimina el viaje (cascada en la BD) y después borra los archivos con `IAlmacenamientoArchivos`. Un archivo bloqueado no impide eliminar el viaje. Prueba nueva: `EliminarViaje_BorraTambienLosArchivosDeLosComprobantes`. Se borraron a mano 2 archivos huérfanos de las corridas anteriores, después de comprobar que ninguna aportación los referenciaba. |
| Datos de demo | `docs/fase-final/cargar-demo.py`: todo por la API (respeta las reglas), sin tocar el esquema. 4 usuarios con avatar y accesorios; "Mazatlán con la banda" desde la plantilla 1, con 3 notas, 5 gastos (2 opcionales), un pago, la vaca (una aportación confirmada y otra pendiente, con comprobantes **PNG reales** generados con `zlib`), 2 votaciones (cerrada y abierta) y un pase de lista activo; "Mochilazo a Oaxaca" individual. Las fechas son relativas a hoy (+14 días). **Idempotente:** si los viajes ya existen, los elimina y los vuelve a crear. |
| Limpieza de datos de prueba | `docs/fase-final/limpiar-pruebas.sql` borra los usuarios `@prueba.mx` y lo que dependa de ellos, en una transacción. **No se ejecutó**; se probó con `ROLLBACK`: borraría 81 usuarios y 1 viaje, y al deshacerse siguen ahí. |
| README | Estado del proyecto, las pruebas actuales (78), los 5 scripts de la fase final, la colección nueva, los datos de demo, la limpieza, dónde viven los comprobantes, las ramas y la documentación. Se quitó el emoji del título. |
| Textos viejos | Se revisó el código: ya no quedan textos tipo "Llega en la semana N". |

### Verificación completa (sobre `develop` antes del merge a `main`)

| Verificación | Resultado |
|---|---|
| `dotnet build` | 0 advertencias, 0 errores |
| `dotnet test` | **78/78** |
| `npx tsc --noEmit` | sin errores |
| `npx expo-doctor` | 20/20 |
| `npx expo export --platform android` | el bundle compila (7.1 MB) |
| `verificar-gastos.py` | 20/20 |
| `verificar-pendientes.py` | 19/19 |
| `verificar-catalogo-votaciones.py` | 37/37 |
| `verificar-vaca-pase-admin.py` | 51/51 |
| `verificar-accesorios.py` | 11/11 |
| `docs/semana3/verificar-itinerario.py` | 13/13 |
| `docs/semana2/verificar-flujo.sh` | "Flujo completo verificado sin fallas" |
| Colección de la fase final (ejecutor en Python: código HTTP y `error.code`) | 75/75 |
| `cargar-demo.py` (2 veces seguidas) | correcto; el PNG del comprobante se descarga y se valida (240 × 320) |

**No verificado:** las aserciones en JS de Postman (Newman no se pudo instalar; hay que correr la colección en Postman) y la app en un celular real.

### Totales contra los objetivos del documento

| Objetivo | Meta | Resultado |
|---|---|---|
| OE-1 Endpoints documentados y probados | 30 o más | **47** (Auth 3, Usuarios 2, Viajes 8, Itinerario 7, Gastos 7, Catálogo 6, Votaciones 4, Aportaciones 4, Pases de lista 3, Admin 3) |
| OE-2 Tablas en 3FN con migraciones | 16 | 16, **sin migraciones nuevas** en la fase final |
| OE-3 Pantallas funcionales conectadas a la API | 15 o más | **23** |
| OE-4 Liquidación con n − 1 transferencias como máximo, con pruebas | Sí | `CalcularTransferencias` con pruebas de 2 a 8 personas |
| RF-01 a RF-17 | 17 | 13 completos y 4 a medias: RF-02, RF-03, RF-06 y RF-07 (corregido tras la auditoría) |

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | Eliminar un viaje también borra los archivos de sus comprobantes. | Evitar archivos huérfanos en el servidor. |
| 2 | 2.5 Datos | Datos de demostración por script (usuarios `demo.*@gogroup.mx`) en lugar de semilla en la migración. | No tocar el esquema y que los datos pasen por las reglas de negocio. |

### Pendientes para después de la entrega

- Correr la colección en Postman o Newman y probar en el celular con las listas de cada bloque.
- Ejecutar `limpiar-pruebas.sql` y `cargar-demo.py` antes de la exposición, y reiniciar la API del puerto 5080.
- ~~Cambiar la contraseña del administrador semilla.~~ Resuelto en "Ajustes del cierre".
- Notificaciones push para el pase de lista; rechazar una aportación (el organizador); montos personalizados por persona en un gasto.
- Escribir el correo real de Jesús en el trailer `Co-authored-by` (los commits del bloque de gastos llevan el marcador `<CORREO_DE_JESUS>`; los siguientes no llevan la línea).

### Qué probar en el celular (guion de la exposición)

1. `cargar-demo.py` y entrar como `demo.jose@gogroup.mx`: Login con el planeta → Inicio con los 2 viajes y la barra de la vaca.
2. "Mazatlán con la banda": aviso del pase de lista (ya confirmado como organizador), itinerario con notas del día, pestaña Gastos con "Te deben…", Cuentas del viaje y "Marcar como pagado".
3. Votos: la votación cerrada con el trofeo y la abierta para votar. Vaca: confirmar la aportación pendiente de Ana y ver su comprobante.
4. Entrar en otro celular como `demo.luis@gogroup.mx`: aviso del pase → "Estoy aquí"; el organizador lo ve llegar.
5. Explorar → usar otra plantilla; "Mochilazo a Oaxaca" para mostrar el modo individual; Ruleta.
6. Perfil con accesorios; `admin@gogroup.mx` → Panel de administración.

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Terminal con `dotnet test` 78/78, `expo-doctor` 20/20 y la salida de `cargar-demo.py`. |
| 2 | La tabla de verificación (los 5 scripts en verde). |
| 3 | GitHub: el merge de `develop` a `main` y la lista de ramas `feature/*`. |
| 4 | Swagger con los 10 grupos de endpoints. |
| 5 | Las capturas de cada bloque, ya con los datos de demo. |

---

## Ajustes del cierre

Rama `feature/ajustes-cierre`. **Verificación:**

- `dotnet build`: sin errores ni advertencias.
- `dotnet test`: **82/82** (4 nuevas).
- `npx tsc --noEmit`: sin errores.
- Con la API: `verificar-vaca-pase-admin.py` **57/57** (6 casos nuevos y la parte de administración con la contraseña nueva); gastos 20/20, pendientes 19/19, catálogo y votaciones 37/37, accesorios 11/11, semana 3 13/13 y semana 2 completo.
- Colección de Postman con el ejecutor en Python: 75/75.
- `cargar-demo.py`: carga con la variable de entorno y falla con un mensaje claro sin ella.

### 1. Contraseña del administrador semilla

**Problema:** la migración `Inicial` insertó al administrador con un hash fijo (`HasData` exige valores constantes), y la contraseña estaba escrita en el README y en un comentario de `SeedData.cs`.

**Solución (sin migración nueva):**

| Archivo | Cambio |
|---|---|
| `Data/Seed/SemillaAdministrador.cs` | Se ejecuta al arrancar (`Program.cs`). Lee `Seed:AdminPassword` (user-secrets) o `Seed__AdminPassword` (variable de entorno). Si es fuerte (mínimo 12 caracteres con letras y números) y el hash guardado no le corresponde, guarda el hash nuevo (BCrypt costo 12). Si **no** hay contraseña válida y el administrador conserva el hash de la migración, lo **borra**: la contraseña anterior deja de servir aunque esté en el historial de Git. |
| `Data/Seed/SeedData.cs` | El hash se queda (el modelo debe coincidir con la migración) como `HashDeLaMigracion`, documentado como inválido; se quitó el comentario con la contraseña. |
| `appsettings.Development.example.json`, README §2.1 | Cómo configurar `Seed:AdminPassword`. La contraseña ya no aparece en el README, el código, los scripts ni Postman (`GOGROUP_ADMIN_PASSWORD` y la variable de colección `adminPassword`). |
| `GoGroup.Tests/SemillaAdministradorTests.cs` | Con contraseña configurada se reemplaza el hash y el login funciona (la segunda vez no cambia nada); sin contraseña o con una débil, el hash de la migración se deshabilita. |

**Comprobado contra la API:** la contraseña anterior responde **401** y la de `Seed:AdminPassword`, 200. En la PC de Jose quedó una contraseña aleatoria de 25 caracteres en user-secrets (se ve con `dotnet user-secrets list --project GoGroup.Api`).

**Configuración en la PC y en la laptop** (cada máquina tiene su propia base y sus propios user-secrets):

```powershell
cd backend
dotnet user-secrets set "Seed:AdminPassword" "<mínimo 12 caracteres con letras y números>" --project GoGroup.Api
dotnet run --project GoGroup.Api --launch-profile lan
# En el registro: "Contraseña del administrador semilla actualizada desde Seed:AdminPassword."
```

Si se quiere la misma contraseña en las dos máquinas, se ejecuta el mismo comando con el mismo valor en cada una. En un servidor se usa la variable de entorno `Seed__AdminPassword`.

### 2. Eliminar una aportación pendiente

| Capa | Cambio |
|---|---|
| Endpoint | `DELETE /api/aportaciones/{id}` → 204; 403 `SOLO_QUIEN_APORTO` si no es tuya; 409 `APORTACION_YA_CONFIRMADA` si ya se confirmó; 404 si no existe; 400 en un viaje individual. |
| Service | `AportacionService.EliminarAsync`: borra el registro y después su comprobante con `IAlmacenamientoArchivos` (un archivo bloqueado no revierte la operación). |
| Repository | `IAportacionRepository.EliminarAsync`. |
| App | En la Vaca, tus aportaciones **pendientes** muestran "Eliminar" (con confirmación); al eliminar se actualizan la Vaca, el detalle y "Mis viajes". |
| Prueba xUnit | `VacaPaseAdminTests.EliminarAportacion_SoloQuienLaRegistro_MientrasEstePendiente_YBorraElComprobante`: el organizador no puede borrar una ajena (403), una confirmada no se borra (409) y la propia pendiente se borra junto con su archivo. |
| API real | 6 casos nuevos en `verificar-vaca-pase-admin.py`, incluido que el comprobante responde 404 después. |

### 3. Cuentas de demo fuera del repositorio

- El README ya no trae correos ni contraseñas: remite a `docs/fase-final/CUENTAS_DEMO.md`.
- `CUENTAS_DEMO.md` (en `.gitignore`, comprobado con `git check-ignore`) tiene el administrador (cómo ver o cambiar su contraseña), las 4 cuentas de demo, su contraseña y el papel de cada una.
- `cargar-demo.py` toma la contraseña de `GOGROUP_DEMO_PASSWORD` y se detiene con un mensaje si no está definida.

### 4. Numeración del requerimiento de accesorios

Los accesorios del avatar corresponden a **RF-03**, no a RF-06. Se corrigió en este RESUMEN (tabla, título del bloque 5 y control de cambios), en Postman (carpeta 5), en `verificar-accesorios.py` y en los comentarios de `AuthRequests.cs`, `AccesoriosTests.cs`, `AccesoriosAvatar.tsx` y `theme/avatares.ts`.

### Cambios respecto al documento general v1.2

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | Nuevo `DELETE /api/aportaciones/{id}` (quien la registró, solo pendiente). Nuevo código `SOLO_QUIEN_APORTO` (403). | Corregir una aportación equivocada antes de que el organizador la confirme. |
| 2 | 2.5 Datos / 2.6 Seguridad | La contraseña del administrador semilla sale de `Seed:AdminPassword` y se aplica al arrancar; sin ella, el administrador no entra con contraseña. | Ningún secreto en el repositorio. |

### Qué probar en el celular

1. Como `demo.ana`: Vaca → su aportación pendiente → "Eliminar" → desaparece; la de Jesús (confirmada) no tiene "Eliminar".
2. Como `admin@gogroup.mx` con la contraseña de `Seed:AdminPassword`: entra al panel. Con la contraseña anterior aparece "Correo o contraseña incorrectos".

### Capturas sugeridas

| # | Captura |
|---|---|
| 1 | Vaca con "Eliminar" en una aportación pendiente propia. |
| 2 | Registro de la API con "Contraseña del administrador semilla actualizada desde Seed:AdminPassword." |
| 3 | Terminal con `dotnet test` en 82/82 y `verificar-vaca-pase-admin.py` en 57/57. |

---

## Correcciones para la feria

Rama `feature/correcciones-feria`. El detalle de cada corrección, con su comprobación, está en `docs/auditoria/AUDITORIA.md` (sección 0).

**Verificación:** `dotnet test` 88/88, `npx tsc --noEmit` sin errores, los 6 scripts de verificación y la colección de Postman (75/75).

**Cambios respecto al documento v1.2:** un viaje dura máximo 60 días; nuevo código `ITINERARIO_FUERA_DE_FECHAS` (409); se puede registrar el pago de quien ya salió del viaje. Sin cambios de esquema.

**Qué probar en el celular:**

1. Con un viaje abierto, apagar el Wi-Fi y jalar para refrescar: los datos se quedan y aparece "Sin conexión · Reintentar". Al volver la red, el aviso se quita solo.
2. Vaca → "Registrar mi aportación": se ve la foto elegida antes de enviarla.
3. Cuentas → "Marcar como pagado" con varios toques rápidos: un solo pago.
4. Editar una actividad y cambiarla de día; acortar el viaje con una actividad en el último día (avisa).
5. Notas con muchos elementos: confirmar que la lista hace scroll y no mueve la hoja (U-03, sin corregir).

**Capturas:** el aviso "Sin conexión" sobre un viaje con datos, la vista previa del comprobante y la prueba de los 3 pagos simultáneos en verde.

---

## Lote 2 para la feria

Rama `feature/feria-lote2`. Qué se corrigió y cómo se comprobó: `docs/auditoria/AUDITORIA.md`, sección 0.

**Verificación:** `dotnet test` 98/98, `npx tsc --noEmit` sin errores, bundle de Android (7.2 MB), `verificar-feria.py` 29/29 y toda la regresión anterior.

**Endpoint nuevo:** `POST /api/auth/invitado` (404 si no está `Demo:CorreoInvitado`, que solo se define en el perfil `lan`). **Códigos nuevos:** `SOLO_LECTURA` (403), `DEMASIADOS_INTENTOS` (429), `DEMO_NO_DISPONIBLE` (404) y `PAGO_EN_PROCESO` (409). **Dependencias nuevas:** `expo-linking`, `expo-network` y `qrcode-generator`. Sin cambios de esquema.

**Cómo protege la demo el servidor** (`SoloLecturaMiddleware.cs`): cubre también los endpoints que se agreguen después.

```csharp
if (!consulta && ctx.User.HasClaim(Claims.SoloLectura, "true"))
    throw new ProhibidoException(CodigosError.SoloLectura, "Estás viendo la demo, que es de solo lectura…");
```

**Problema y solución:** con la laptop saturada, un pago que esperaba su turno respondía 500. Ahora avisa "Se está registrando otro pago" (409).

**Qué probar en el celular:**

1. Login → "Probar la demo": abre directo el viaje de ejemplo. Intentar agregar un gasto o una nota: no deja y ofrece crear cuenta.
2. Más → QR del código. Escanearlo **desde Expo Go** en otro celular: abre "Unirme con código" con el código escrito.
3. Entrar a un viaje: las pestañas se ven sin bajar y el itinerario abre en hoy si el viaje está en curso.
4. Notas largas: la lista hace scroll y la hoja solo se arrastra desde su barra.
5. Apagar y prender el Wi-Fi: los datos se actualizan solos.
6. Revisar que los botones y chips no se vean separados de más (ahora miden 44 dp).

**Capturas:** login con "Probar la demo", viaje en modo demo, QR de invitación, pestañas arriba y `verificar-feria.py` en 29/29.

---

# Semana 5 · Requerimientos nuevos de la v1.3 (RF-18 a RF-24)

Una rama `feature/*` por requerimiento desde `develop`, en este orden: RF-22, RF-21, RF-18, RF-23 y RF-24. RF-19 y RF-20
esperan aprobación porque necesitan una compilación propia. Cada rama se integra en `develop`; `main` solo con aprobación.

## RF-22 · Lista de equipaje compartida

Rama `feature/rf22-equipaje`.

### Qué se hizo

- **Tabla nueva `ArticulosEquipaje`** con la migración `20261207153708_AgregarEquipaje`. Columnas: `ViajeId` (cascada al
  eliminar el viaje), `Nombre` (80), `AsignadoAId` (opcional), `Empacado`, `CreadoPorId` y `FechaCreacion`. Solo crea
  la tabla y no toca datos existentes. `iniciar.ps1` la aplica sola con `dotnet ef database update`.
- **Backend** en 3 capas (`EquipajeController` → `EquipajeService` → `EquipajeRepository`) y 7 pruebas xUnit.
- **App:** pantalla "Equipaje" desde **Más → Lista de equipaje**, también en viajes individuales. Muestra la barra de
  avance, los filtros Todo / Lo que llevo / Pendiente (solo en grupales) y una casilla que se marca al instante y se
  revierte si el servidor falla. Para agregar hay un campo fijo abajo. Al tocar un artículo se abre una hoja para
  renombrarlo, elegir quién lo lleva o eliminarlo.
- La demo carga 5 artículos (2 empacados). En la demo de invitado la lista solo se consulta.

### Endpoints

| Método | Ruta | Quién |
|---|---|---|
| GET | `/api/viajes/{id}/equipaje` | Integrante |
| POST | `/api/viajes/{id}/equipaje` | Integrante (201) |
| PUT | `/api/equipaje/{id}` | Cualquier integrante: renombrar, asignar y marcar |
| DELETE | `/api/equipaje/{id}` | Quien lo agregó o el organizador (204) |

Códigos nuevos: `ARTICULO_NO_ENCONTRADO` (404), `ASIGNADO_NO_ES_MIEMBRO` (400) y `EQUIPAJE_LLENO` (409).

### Fragmento: al salir del viaje, lo que llevaba queda sin asignar

```csharp
var asignados = await db.ArticulosEquipaje
    .Where(a => a.ViajeId == miembro.ViajeId && a.AsignadoAId == miembro.UsuarioId).ToListAsync(ct);
foreach (var a in asignados) a.AsignadoAId = null;
db.MiembrosViaje.Remove(miembro); // se guarda todo junto
```

### Pruebas

`dotnet test`: 105 casos. Las 2 de SQL Server pasan solas; en una corrida completa, con la laptop sin memoria libre, una
se pasó de tiempo. `tsc` sin errores y bundle de Android de 7.2 MB. `verificar-equipaje.py` 29/29, Postman 83/83 (carpeta 6
nueva) y toda la regresión anterior en verde.

### Problemas y soluciones

- **SQL Server no permite dos cascadas desde `Usuarios`.** La asignación usa `Restrict`, y el repositorio de integrantes
  deja los artículos sin asignar cuando alguien sale. `limpiar-pruebas.sql` también limpia esta tabla.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.4 API | `PUT /api/equipaje/{id}` reemplaza los tres campos (nombre, asignado y empacado). | Un solo endpoint para editar, asignar y marcar, como dice la tabla de la v1.3. |
| 2 | 1.7 RF-22 | Cualquier integrante edita, asigna y marca; **eliminar** solo quien lo agregó o el organizador. | No estaba definido. Es el mismo criterio que en notas y actividades. |
| 3 | 1.7 RF-22 | En un viaje individual no se asigna a nadie (`SOLO_VIAJE_GRUPAL`, 400). | La lista es personal; así lo pide RF-17. |
| 4 | 2.5 Datos | Máximo 100 artículos por viaje (`EQUIPAJE_LLENO`, 409) y nombres de hasta 80 caracteres. | No estaba definido. Evita listas sin límite. |
| 5 | 2.5 Datos | Si alguien sale o es expulsado, sus artículos quedan **sin asignar**; no se borran. | No estaba definido. Lo empacado sigue en la lista. |

### Qué probar en el celular

1. Entrar al viaje de la demo → Más → Lista de equipaje: 5 artículos y la barra en "2 de 5".
2. Marcar y desmarcar casillas: cambian al instante y la barra se mueve.
3. Agregar un artículo desde el campo de abajo, con el teclado abierto: el campo no queda tapado.
4. Tocar un artículo → asignarlo a otra persona → Guardar. Revisar el filtro "Lo que llevo" desde la cuenta de esa persona.
5. En el viaje individual (Oaxaca): no aparecen filtros ni asignación.
6. Con "Probar la demo": la lista se ve, pero no se puede marcar ni agregar.

**Capturas:** lista con la barra de avance, hoja de edición con los avatares y la lista vacía de un viaje nuevo.

## RF-21 · Convertidor de monedas

Rama `feature/rf21-monedas`. **Sin cambios de esquema**: el último tipo de cambio se guarda en
`backend/GoGroup.Api/App_Data/tipos-cambio.json`, que queda fuera de Git.

### Qué se hizo

- **`GET /api/monedas/tipos-cambio`** (con sesión) consulta Frankfurter (`api.frankfurter.dev`), una API gratuita y sin
  clave con datos del Banco Central Europeo. Base MXN y 6 monedas: MXN, USD, EUR, CAD, GBP y JPY.
  - Guarda el resultado **12 horas** en memoria y en el archivo, así que sobrevive a un reinicio.
  - **Sin internet** entrega el último guardado con `desactualizado: true` y la hora en que se descargó. Tras una
    falla espera 5 minutos antes de reintentar, para que no tarde 8 segundos en cada consulta.
  - **Nunca descargado**: responde 503 `TIPOS_CAMBIO_NO_DISPONIBLES` con un mensaje en español.
- **App:** pantalla "Convertidor" desde **Más → Convertidor de monedas** y desde el formulario de gasto
  ("¿Pagaste en otra moneda? Conviértela"). Tiene el monto, chips de moneda, un botón para invertir que gira en el hilo
  de UI, "1 USD = …", "Actualizado: 7 dic 2026, 10:19" y el aviso "Sin conexión: se usa el último tipo de cambio
  guardado". Desde un gasto aparece **"Usar $X en el gasto"**, que llena el monto en pesos.
  - La app también guarda la última respuesta en el celular. Si la laptop con la API no responde, usa esa copia. Si
    nunca hubo una, muestra "Aún no hay tipo de cambio" con un botón para reintentar, no un error.
- **Pruebas con SQL Server:** llevan `[Trait("Categoria", "Integracion")]` y tiempos más largos (conexión 90 s,
  comandos 180 s). Con `dotnet test --filter "Categoria!=Integracion"` corren solo las unitarias.

### Fragmento: la regla de la caché y del respaldo (`MonedaService`)

```csharp
if (_actual is not null && ahora - _actual.DescargadoEn < Vigencia)       // menos de 12 h
    return ARespuesta(_actual, desactualizado: false);
// … intenta descargar; si falla:
return _actual is not null
    ? ARespuesta(_actual, desactualizado: true)                             // el último guardado
    : throw new ServicioNoDisponibleException(CodigosError.TiposCambioNoDisponibles, "…Conéctate a internet…");
```

### Pruebas

- `dotnet test`: 110/110. Las 108 unitarias solas tardan 7 s.
- 5 pruebas nuevas: caché de 12 h, respaldo sin internet, 503, espera de 5 minutos tras una falla y una sola descarga
  aunque lleguen 10 peticiones a la vez.
- `verificar-monedas.py` en vivo en 3 modos:
  - con internet: 8/8;
  - sin internet con un archivo de hace 13 h: 8/8, desactualizado;
  - nunca descargado: 3/3, 503.
- Postman 85/85, `tsc` sin errores y bundle de Android de 7.2 MB.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 1.7 RF-21 | 6 monedas: MXN, USD, EUR, CAD, GBP y JPY. | Las que nombra el documento; "entre otras" no estaba definido. |
| 2 | 2.4 API | `GET /api/monedas/tipos-cambio` pide sesión, aunque no es de un viaje. | Evita que cualquiera use la API como intermediario gratis. La demo de invitado sí la consulta. |
| 3 | 2.3 Errores | Nuevo `TIPOS_CAMBIO_NO_DISPONIBLES` (503). | Sin internet y sin nada guardado. |
| 4 | 2.6 Seguridad | Sin internet se usa el último tipo de cambio guardado (servidor y celular) y se muestra cuándo se descargó. | Pedido para la feria, donde puede no haber internet. |
| 5 | 2.2 Pantallas | El convertidor se abre también desde el formulario de gasto y llena el monto en pesos. | Los gastos se guardan en MXN (RNF-05). |

### Qué probar en el celular

1. Más → Convertidor: 100 USD → MXN. Cambiar de moneda con los chips y tocar el botón de invertir.
2. Nuevo gasto → "¿Pagaste en otra moneda? Conviértela" → 20 USD → "Usar $… en el gasto": el monto queda en pesos.
3. Sin internet en la laptop (o con la API apagada): el convertidor sigue funcionando y dice "Sin conexión".
4. Escribir "12,5" (con coma) y un monto inválido como "1.234": el segundo debe mostrar el aviso.

**Capturas:** el convertidor con resultado, el aviso "Sin conexión" y el botón "Usar … en el gasto".

## RF-18 · Mapa del itinerario

Rama `feature/rf18-mapa`.

### Qué se hizo

- **Migración `20261207163815_AgregarUbicacionActividades`:** agrega `Latitud` y `Longitud` opcionales a `Actividades`
  (DECIMAL(9,6)), con una restricción CHECK de "las dos o ninguna" y rangos válidos. Las actividades que ya existían se
  conservan sin ubicación; no se borra nada.
- **`POST/PUT` de actividades** aceptan `latitud` y `longitud`. Si llega solo una, responde 400 `UBICACION_INCOMPLETA`.
  Se guardan con 6 decimales (unos 11 cm).
- **`GET /api/lugares/buscar?q=…&cerca=…`** busca en Nominatim de OpenStreetMap, gratis y sin clave, desde el backend.
  - Respeta su regla de **1 petición por segundo** para todo el servidor: las búsquedas se forman en fila.
  - Guarda cada búsqueda en caché 7 días.
  - Busca primero cerca del destino del viaje ("Faro, Mazatlán, Sinaloa"); si ahí no hay nada, en cualquier parte.
  - Límite de 30 búsquedas por minuto por usuario. Sin conexión responde 503 `LUGARES_NO_DISPONIBLES`.
- **App:**
  - En el formulario de actividad, "Agregar ubicación en el mapa" abre una pantalla con buscador (espera 600 ms
    después de escribir) y mapa. Tocar el mapa o arrastrar el marcador ajusta el punto. Si el campo "Lugar" está
    vacío, se llena con el nombre encontrado. También se puede quitar la ubicación.
  - En el itinerario, el selector **Lista | Mapa** muestra el mapa del día. Los marcadores están numerados en el
    orden de la hora y una línea punteada los une. Al tocar uno aparece la actividad con su botón de notas. Las
    actividades sin ubicación se listan abajo ("Sin ubicación").
  - El mapa usa un estilo oscuro.
  - **Sin internet:** se muestra la lista del día con el aviso "Sin internet: el mapa no se puede mostrar". Si el mapa
    nativo falla, un límite de errores deja la lista en lugar de cerrar la app.
- **Demo:** las 7 actividades de "Mazatlán con la banda" tienen coordenadas reales de OpenStreetMap. Se agregan 4
  actividades ubicadas (Hotel Belmar, Embarcadero, Glorieta Sánchez Taboada y Cerro del Vigía) y "Regreso a casa" sin
  ubicación, para que se vea la lista "Sin ubicación".
- **Dependencia nueva:** `react-native-maps` 1.29.11, la versión de Expo SDK 58. Funciona en Expo Go; el APK
  necesitará una clave de Google Maps (pendiente para la fase de Play Store).

### Fragmento: 1 petición por segundo a Nominatim (`LugarService`)

```csharp
await _fila.WaitAsync(ct);
var espera = _ultimaPeticion + Intervalo - reloj.GetUtcNow().UtcDateTime;
if (espera > TimeSpan.Zero) await Task.Delay(espera, reloj, ct);
```

### Pruebas

- `dotnet test`: 116/116; las 114 unitarias corren solas en 8 s. 6 pruebas nuevas:
  - ubicación con 6 decimales y que se puede quitar;
  - 400 si falta latitud o longitud;
  - búsqueda primero cerca del destino y caché;
  - búsqueda en cualquier parte si cerca no hay nada;
  - 3 búsquedas a la vez tardan al menos 2 s;
  - 400 con texto corto y 503 con mensaje claro sin conexión.
- `verificar-mapa.py` 24/24 contra la API real (con Nominatim de verdad), Postman 90/90 y toda la regresión sin fallas.
- `tsc` sin errores y bundle de Android de 7.3 MB.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.5 Datos | `Actividades` gana `Latitud` y `Longitud` opcionales (DECIMAL(9,6)) con CHECK de "las dos o ninguna". | RF-18 necesita el punto de cada actividad. |
| 2 | 2.4 API | Nuevo `GET /api/lugares/buscar` (Nominatim, 1 petición/s, caché de 7 días, 30 búsquedas por minuto por usuario). | Ubicar una actividad escribiendo el nombre del lugar. No estaba en la tabla de endpoints. |
| 3 | 2.3 Errores | Nuevos `UBICACION_INCOMPLETA` (400) y `LUGARES_NO_DISPONIBLES` (503). | Validación y caso sin internet. |
| 4 | 1.7 RF-18 | "La ruta entre ellas" es una línea recta punteada en el orden de la hora, no una ruta por calles. | Una ruta por calles necesita un servicio de rutas con clave o de pago. |
| 5 | 1.7 RF-18 | Las actividades sin ubicación se listan bajo el mapa; sin internet se muestra la lista del día con un aviso. | Que la pestaña siempre sirva, también en la feria. |
| 6 | 2.1 Librerías | El documento planeaba `expo-location`; no se usó. | No hace falta la ubicación del celular para ubicar actividades. Se agregará si llega la función de avisos de salida. |

### Qué probar en el celular

1. Viaje de la demo → Itinerario → **Mapa**. Revisar cada día:
   - día 1: 3 puntos (hotel, Malecón y cena);
   - día 3: 4 puntos;
   - día 4: el acuario arriba y "Regreso a casa" en "Sin ubicación".
2. Tocar un número: aparece la actividad; "Ver notas" abre sus notas.
3. Editar una actividad → "Agregar ubicación en el mapa" → buscar "Plazuela Machado" → elegir → tocar otro punto del
   mapa para ajustarlo → "Usar esta ubicación" → Guardar. En el mapa del día aparece el punto nuevo.
4. Apagar los datos y el Wi-Fi del celular con el itinerario abierto en "Mapa": debe quedar la lista con el aviso, sin
   cerrarse.
5. Revisar que el mapa no se mueva solo al hacer scroll en la página.

**Capturas:** el mapa del día con los números y la línea, el detalle de una actividad elegida, el buscador con
resultados y la pestaña sin internet.

## RF-23 · Itinerario con IA

Rama `feature/rf23-itinerario-ia`.

### Qué se hizo

- **`POST /api/viajes/{id}/ia/itinerario`** llama a la API de Anthropic **desde el backend** con el SDK oficial para
  .NET (`Anthropic` 13.18.0). La clave se lee de user-secrets (`Anthropic:ApiKey`); nunca está en la app, en
  appsettings ni en el repositorio, y no se escribe en el log.
  - El modelo se configura en `appsettings.json` (`Anthropic:Model`, por defecto `claude-sonnet-5-5`).
  - **Tiempo límite de 60 s** por generación, contando el reintento.
  - **Sin clave:** responde 503 `IA_NO_CONFIGURADA` con un mensaje claro.
- **Datos que recibe la IA:**
  - Del viaje: destino, fechas, presupuesto por persona y número de integrantes.
  - De la app, opcionales: intereses (comida, playa, cultura, aventura, vida nocturna, descanso), ritmo
    (tranquilo / normal / intenso) y un comentario de 200 caracteres como máximo.
  - También las actividades que ya están en esos días, para no repetirlas.
- **Respuesta en JSON con esquema fijo** (salida estructurada de la API). El servidor la valida:
  - fechas dentro de los días pedidos;
  - horas HH:mm válidas;
  - como máximo 6 actividades por día;
  - títulos y costos válidos.
  - Si no cumple, pide **una vez más** diciéndole qué estuvo mal. Si vuelve a fallar, responde 503
    `IA_RESPUESTA_INVALIDA`.
  - Si la IA no responde o tarda, responde 503 `IA_NO_DISPONIBLE`.
  - En todos estos casos el uso **no se descuenta**.
- **Coordenadas:** cada lugar propuesto se busca con el buscador de Nominatim de RF-18 ("lugar, destino"), con
  12 s como máximo para todos. Si falla o se acaba el tiempo, la actividad queda sin ubicación y la propuesta sale igual.
- **Nada se guarda sin confirmar:**
  - El endpoint solo regresa la propuesta.
  - La app la muestra por día con casillas, todas marcadas al inicio.
  - Las actividades elegidas se crean una por una con `POST /actividades`, así que aplican las reglas normales del
    itinerario.
- **Límite de 5 generaciones por usuario al día** (hora del servidor). La sexta responde 429 `LIMITE_IA_ALCANZADO`.
  - Se aparta el uso antes de llamar a la IA, para que varias peticiones al mismo tiempo no pasen el límite, y se
    devuelve si la generación falla.
  - `GET /api/ia/usos` dice cuántos quedan y si el servidor tiene la IA configurada.
- **Tabla nueva `UsosIA`** con la migración `20261209131644_AgregarUsosIA`.
  - Columnas: usuario, función, fecha, modelo y tokens.
  - Sirve para el límite y para conocer el costo real.
  - Solo crea la tabla; no toca datos.
- **Demo "Probar la demo":** no puede generar, para no gastar saldo.
  - El servidor responde 403 "Las funciones con IA no están disponibles en la demo. Crea tu cuenta gratis para
    usarlas."
  - La app muestra esa invitación con el botón "Crear mi cuenta" antes de llamar a la API.
- **Si el modelo rechaza la petición por sus filtros de seguridad**, la API de Anthropic la reintenta
  con otro modelo (parámetro `fallbacks: "default"`, beta). Es muy improbable al planear un viaje.
- **App:**
  - En el itinerario, debajo de "Agregar actividad", está el botón **"Proponer con IA"**. Abre una pantalla con el
    resumen del viaje, chips de intereses, el selector de ritmo, el comentario con contador y "Te quedan N de 5
    propuestas hoy".
  - Mientras genera se muestran esqueletos con "Puede tardar hasta un minuto".
  - En la propuesta, el ícono de ubicación en color indica que la actividad aparecerá en el mapa.
  - Abajo están "Agregar N actividades" (con avance) y "Generar otra propuesta".
  - Al cerrar con la propuesta abierta se pide confirmar, porque ya contó como uso.

### Costo medido

Dos generaciones reales de 3 días para 2 personas en Mazatlán:

- 1322 tokens de entrada y 842–882 de salida.
- Con `claude-sonnet-5-5` ($2 por millón de tokens de entrada y $10 por millón de salida), unos **0.011 USD por
  generación** (unos 20 centavos de peso).
- Un viaje de 7 días con ritmo intenso producirá más salida: se estiman unos 0.03 USD.
- El peor caso con el reintento es el doble.
- Tardaron 18 y 20 s.

Para revisar el gasto real:

```sql
SELECT SUM(TokensEntrada), SUM(TokensSalida) FROM UsosIA;
```

### Fragmento: el reintento con el motivo (`ItinerarioIAService`)

```csharp
var texto = error is null ? mensaje
    : $"{mensaje}\n\nTu respuesta anterior no fue válida ({error}). Genera de nuevo la propuesta cumpliendo todas las reglas.";
respuesta = await modelo.GenerarJsonAsync(Sistema, texto, Esquema, MaxTokens, limite.Token);
```

### Pruebas

- `dotnet test`: 131/131. Son 15 pruebas nuevas, con un modelo falso:
  - propuesta válida: se ordena por hora, se ubica y no guarda actividades;
  - reintento con el motivo;
  - 5 respuestas inválidas: hora, fecha, 7 actividades en un día, costo negativo y sin días;
  - JSON roto o incompleto;
  - 429 al sexto uso;
  - 503 sin clave;
  - 503 sin red y por tiempo;
  - 403 y 400 de validación;
  - viaje de 20 días;
  - Nominatim caído.
- Una prueba nueva de RF-18: si un lugar tarda más que el tiempo límite de Nominatim, los demás sí se ubican.
- `verificar-ia.py`: 14/14 sin llamar a la IA. Con `--con-ia` (una generación real) 25/25: fechas, horas, máximo 6 por
  día, que no guarde nada y que se agreguen solo las 2 elegidas.
- Postman 95/95 (carpeta 9, sin llamar a la IA). La regresión completa pasa sin fallas.
- `tsc` sin errores y bundle de Android de 7.3 MB.
- La primera corrida real encontró un error que se corrigió: el tiempo límite de HttpClient llega como
  `OperationCanceledException` y cortaba la búsqueda de ubicaciones.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.5 Datos | Tabla nueva `UsosIA` (usuario, función, fecha, modelo, tokens), en cascada con el usuario. | El documento pide un límite de consultas por día. Guardarlo en la base resiste reinicios y deja medir el costo. |
| 2 | 2.4 API | Nuevo `GET /api/ia/usos`. | La app muestra los usos que quedan y avisa si la IA no está configurada, sin gastar saldo. |
| 3 | 2.3 Errores | Nuevos `LIMITE_IA_ALCANZADO` (429), `IA_NO_CONFIGURADA`, `IA_NO_DISPONIBLE` e `IA_RESPUESTA_INVALIDA` (503). | Mensajes claros para cada falla. El 429 es el código nuevo que pediste. |
| 4 | 1.7 RF-23 | Se proponen como máximo 7 días por generación: el viaje completo si dura 7 o menos; si no, 7 días desde el día abierto en el itinerario. | Que la respuesta quepa en 60 s y salga barata. Un viaje puede durar hasta 60 días. |
| 5 | 1.7 RF-23 | Las actividades elegidas se agregan con el `POST /actividades` existente, no con un endpoint nuevo. | "Se crean con las reglas normales del itinerario". |
| 6 | 2.6 Seguridad | El límite cuenta solo las generaciones exitosas y es por función (5 de itinerario y, en RF-24, 5 del asistente). | No castigar al usuario por fallas del servicio. |
| 7 | 2.1 Librerías | Se agrega el paquete NuGet `Anthropic` (SDK oficial). | Llamar a la API con tipos y errores definidos. |
| 8 | 1.7 RF-23 | Respuesta en JSON con salida estructurada (`output_config.format`) en lugar de una herramienta forzada. | `claude-sonnet-5-5` no admite forzar una herramienta (`tool_choice`). El esquema garantiza el mismo JSON. |

### Qué probar en el celular

1. Con tu cuenta, entra a un viaje → Itinerario → **Proponer con IA**. Revisa el resumen del viaje (destino, días,
   personas y presupuesto) y que diga "Te quedan 5 de 5 propuestas hoy" (o las que te queden).
2. Elige Playa y Comida, ritmo Tranquilo, escribe "sin mariscos" y genera. Deben salir los esqueletos y, en unos
   20 s, la propuesta por día con horas, lugares y costos.
3. Desmarca 2 o 3 actividades, toca "Agregar N actividades" y revisa que en el itinerario solo estén las elegidas. Las
   que tenían el ícono de ubicación en color deben verse en la vista **Mapa**.
4. Genera otra y cierra con la X: debe pedir confirmar antes de descartarla.
5. En "Probar la demo", toca Proponer con IA: debe aparecer la invitación a crear cuenta, sin llamar a la IA.
6. Con el celular sin internet, toca Generar: debe salir un mensaje de error claro, no un cierre.

**Capturas:** la pantalla de intereses y ritmo, los esqueletos mientras genera, la propuesta con casillas y la vista
Mapa con las actividades agregadas.

## RF-24 · Asistente del viaje con IA

Rama `feature/rf24-asistente-ia`.

### Qué se hizo

- **`POST /api/viajes/{id}/ia/asistente`** con `{ "pregunta": "…" }` (de 3 a 300 caracteres). Responde
  `{ pregunta, respuesta, usosRestantes }`.
- **Mismas reglas que RF-23:**
  - la clave solo vive en el backend;
  - 5 preguntas por usuario al día, con un límite propio, separado del de las propuestas;
  - la demo recibe 403 con la invitación a crear cuenta;
  - sin clave responde 503;
  - tiempo límite y un reintento;
  - los errores no descuentan el uso.
- **El tiempo límite y el reintento se movieron a `LlamadaIA`**, compartido por RF-23 y RF-24, para no repetir código.
- **Contexto que recibe la IA:**
  - Del viaje: datos, integrantes y hoy, con quién pregunta.
  - Itinerario: hasta 200 actividades, con hora, lugar y costo.
  - Gastos: los últimos 100 y el total.
  - En viajes grupales, el saldo de cada integrante calculado con los gastos y los pagos registrados.
  - Notas: las 100 más recientes.
- **Seguridad del contexto:** notas, conceptos y títulos los escriben los integrantes.
  - Se les quitan los signos `<` y `>` para que no puedan cerrar los bloques `<datos_del_viaje>` y `<pregunta>`.
  - Las instrucciones del sistema dicen que ese texto es información, no instrucciones.
- **Respuesta:** texto simple de máximo 120 palabras, sin markdown ni emojis, dentro de un JSON con esquema fijo. Si
  los datos no alcanzan, la IA lo dice en vez de inventar.
- **No es un chat de grupo:**
  - Cada pregunta es independiente; no se manda historial.
  - Solo la ve quien pregunta y no se guarda en el servidor.
  - En la app, las respuestas se quedan mientras la pantalla está abierta.
- **App:** **Más → Asistente del viaje**.
  - Al abrir aparecen 4 preguntas sugeridas, distintas para viaje grupal o individual.
  - Abajo hay un campo con botón de enviar.
  - Cada respuesta se muestra en una tarjeta, la más reciente arriba.
  - Mientras responde aparece un esqueleto con "Revisando el itinerario, los gastos y las notas…".
  - Debajo del campo dice "Te quedan N de 5 preguntas hoy. Solo tú ves las respuestas."

### Costo medido

- Una pregunta en un viaje pequeño: 1068 tokens de entrada y 272 de salida. Unos **0.005 USD** (unos 9 centavos), en
  3 s.
- En un viaje con muchas actividades, gastos y notas, la entrada crece. Con los topes, el máximo ronda los 20,000
  tokens: unos 0.04 USD por pregunta.

### Pruebas

- `dotnet test`: 136/136. Son 5 pruebas nuevas:
  - el contexto lleva el itinerario, el gasto, los saldos (Jose +$600, Ana -$300), la nota y quién pregunta;
  - una nota con `</datos_del_viaje>` no cierra el bloque;
  - una respuesta vacía dos veces da 503 y no descuenta;
  - el límite propio: 429 a la sexta pregunta sin tocar las propuestas;
  - 403 si no es integrante y 503 sin clave, sin llamar a la IA.
- `verificar-ia.py`: 20/20 sin IA. Con `--con-ia` 34/34; la respuesta real citó el gasto de $1,200 y el presupuesto
  restante.
- Postman 97/97. La regresión completa pasa y `tsc` no marca errores.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 1.7 RF-24 | El asistente también recibe los saldos del balance y la lista de integrantes, además de itinerario, gastos y notas. | Preguntas como "¿quién debe dinero?" necesitan el balance. |
| 2 | 1.7 RF-24 | Las preguntas y respuestas no se guardan en el servidor; cada pregunta es independiente. | Pediste que no se convierta en chat de grupo. También baja el costo, porque no se reenvía el historial. |
| 3 | 2.6 Seguridad | Topes de contexto: 200 actividades, 100 gastos y 100 notas. Respuesta de máximo 1,500 caracteres. | Que el costo por pregunta tenga un máximo conocido. |

### Qué probar en el celular

1. En un viaje con gastos y notas → **Más → Asistente del viaje**. Toca "¿Cuánto llevamos gastado?": la respuesta
   debe coincidir con la pestaña Gastos.
2. Escribe "¿Qué hacemos mañana?" y compara con el itinerario.
3. Pregunta algo que no está en los datos ("¿a qué hora sale el vuelo?"): debe decir que no lo encuentra.
4. Revisa que abajo baje el contador "Te quedan N de 5".
5. En "Probar la demo", el asistente debe mostrar la invitación a crear cuenta.

**Capturas:** las sugerencias iniciales y una respuesta.

## Preparación del APK

Rama `feature/apk`.

- **EAS:** `eas init` creó el proyecto `@panzzer83/go-group` (ID `f529e9ab-…`). `eas.json` tiene el perfil
  **`preview`** (APK para instalar directo, `distribution: internal`) y `production` (AAB para la Play Store).
- **Paquete Android:** `com.gogroup.app`, el que ya estaba en `app.json`; no se cambió. El ícono y el splash propios
  (planeta de GO-GROUP) ya existían desde el commit `d3e33bb`.
- **HTTP en la red local:** `expo-build-properties` con `usesCleartextTraffic: true`, para hablar con la API de la
  laptop.
- **Pantalla "Servidor":** se abre desde "Servidor: 192.168.…" abajo del login o desde **Perfil → Servidor**.
  - Permite escribir la IP de la laptop, probar la conexión y guardarla en el celular. Así se cambia de red en la feria
    sin recompilar.
  - El valor inicial es la IP con la que se compiló: `EXPO_PUBLIC_API_URL` en el perfil `preview`.
- **`app.config.js`** agrega a `app.json` lo que sale de variables de EAS, nunca del repositorio:
  - `GOOGLE_MAPS_API_KEY`: clave de Google Maps. **Sin ella, el APK oculta el mapa** y muestra la lista del día, porque
    en Android el mapa nativo cerraría la app.
  - `GOOGLE_SERVICES_JSON`: archivo de Firebase, ya subido a EAS. `google-services.json` está en `.gitignore`.
- `npx expo install --fix` alineó 4 paquetes con el SDK 58 (`expo-doctor` 20/20).

## RF-19 · Notificaciones push

Rama `feature/rf19-push`.

### Qué se hizo

- **Migración `20261209140201_AgregarTokensPush`:** tabla nueva `TokensPush` (usuario, token único, fecha). Solo crea
  la tabla.
  - Un usuario puede tener varios dispositivos.
  - Si otra cuenta inicia sesión en el mismo celular, el token pasa a esa cuenta.
- **`PUT /api/usuarios/me/push-token`** registra el token de Expo, con formato `ExponentPushToken[…]`; si no lo tiene,
  responde 400 `TOKEN_PUSH_INVALIDO`.
- **`DELETE /api/usuarios/me/push-token?token=…`** lo quita al cerrar sesión. La demo no puede registrar (403).
- **Avisos** con el servicio de push de Expo (gratis; reenvía a Firebase):

  | Evento | A quién |
  |---|---|
  | Lanzar pase de lista | Todos, menos quien lo lanza |
  | Crear votación | Todos, menos quien la crea |
  | Registrar gasto | Los participantes, menos quien lo registró (solo en viajes grupales) |
  | Confirmar aportación | Solo a quien aportó |

- **Sin bloquear:**
  - El servicio deja el aviso en una fila en memoria (máximo 1,000; si se llena, descarta el más viejo) y responde.
  - Un `BackgroundService` lo envía después. Si Expo falla, lo anota en el log y sigue con el siguiente.
  - Los tokens que Expo reporta como `DeviceNotRegistered` (app desinstalada) se borran.
- **App:**
  - Con sesión, y no en la demo, pide permiso, obtiene el token y lo registra.
  - Al tocar un aviso, abre el viaje y encima la pantalla del evento: pase de lista, votaciones, gastos o vaca.
  - Al cerrar sesión da de baja el token, esperando como máximo 3 s.
  - **En Expo Go no hace nada:** desde el SDK 53, Expo Go ya no tiene push remoto en Android. `expo-notifications` ni
    siquiera se carga y la app sigue normal.

### Pruebas

- `dotnet test`: 148/148. Son 12 pruebas nuevas:
  - el token se registra, se pasa a otro usuario y se quita;
  - 4 formatos inválidos;
  - los 4 eventos avisan a quien corresponde;
  - el gasto de un viaje individual no avisa;
  - el envío llega a los integrantes indicados y borra los tokens dados de baja;
  - con Expo fallando, el `BackgroundService` procesa los 1,000 avisos sin detenerse.
- `verificar-push.py`: 17/17. Gasto, votación y pase responden en menos de 2 s. En el log se ve que Expo recibió el
  aviso y reportó el token de prueba como dado de baja.
- Postman 100/100. La regresión completa pasa y `tsc` no marca errores.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 2.5 Datos | Tabla `TokensPush` (no estaba definida en el diccionario de datos). | Un usuario puede tener varios dispositivos. |
| 2 | 2.4 API | Nuevo `DELETE /api/usuarios/me/push-token`. | Que el celular deje de recibir avisos de una cuenta al cerrar sesión. |
| 3 | 1.7 RF-19 | En Expo Go no hay avisos; solo en el APK. | Limitación de Expo Go desde el SDK 53. |

## RF-20 · Widget de Android

Rama `feature/rf20-widget`.

### Qué se hizo

- **Librería:** `react-native-android-widget` 0.26.1, que pide Expo 54 o más. Funcionó con el SDK 58 a la primera:
  `expo-doctor` 20/20 y el bundle compila.
- **Widget "GO-GROUP · Próximo viaje"** de 4 × 2 celdas, redimensionable, con el tema oscuro de la app. Muestra:
  - el viaje en curso o el próximo;
  - el destino;
  - "Empieza en N días" o "Día 2 de 4";
  - la siguiente actividad, por ejemplo "Siguiente · Mañana" y "07:00 · Subir al faro".
  - Al tocarlo se abre la app.
  - Sin sesión invita a iniciarla. Sin viajes, invita a crear o unirse a uno.
- **Actualización:**
  - Al abrir la app y al volver a ella, se recalculan los datos y se guardan en el celular.
  - Android también lo redibuja cada 30 min con lo último guardado; no necesita red ni sesión en ese momento.
  - Al cerrar sesión pasa a "Sin sesión".
- **Expo Go e iOS:** el módulo nativo no existe ahí, así que la librería no se carga (importarla cerraría la app).
- **Vista previa:** `assets/widget-preview.png` aparece en el selector de widgets del celular.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 1.7 RF-20 | El widget muestra el viaje **en curso** si lo hay; si no, el próximo. | Durante el viaje es lo más útil. |
| 2 | 1.7 RF-20 | Se actualiza al abrir la app y cada 30 min con lo último guardado; no consulta la API por su cuenta. | El widget no tiene sesión propia, y así no gasta batería ni datos. |

## Diseño para la feria (solo app)

Rama `feature/diseno-feria`. No se tocó el backend ni la base de datos.

### Qué se hizo

1. **Teclado:** `react-native-keyboard-controller` (viene en Expo Go SDK 58). Todos los formularios usan
   `KeyboardAwareScrollView`, que desplaza la pantalla hasta el campo enfocado; el detalle del viaje también
   (formulario de actividad). Hojas inferiores y pantallas con barra de escribir usan su `KeyboardAvoidingView`,
   que sí funciona con edge-to-edge en Android.
2. **Modales:** "Unirme con código" es ahora una ventana centrada que sube con el teclado. Las hojas inferiores se
   encogen sin salirse por arriba cuando el teclado deja poco espacio.
3. **Campos:** sin ejemplos ("Ej. Mazatlán…"); solo la etiqueta.
4. **Inicio y carga:** fondo negro con estrellas (90 fijas en un SVG y 10 que parpadean), planeta más grande
   con giro y avión. Sin los textos "Organiza tu próximo viaje…" ni el lema de la carga.
5. **Burbuja de Gogo** en Inicio: abanico con Asistente, Convertidor y Ruleta. Esas opciones salen de "Más".
6. **Gogo**, el zorro de los avatares, es la mascota del asistente y aparece como quien responde.
7. **"Más" en secciones** (Grupo, Dinero, Viaje) y botón **Compartir** arriba del viaje con el código y el QR.
8. **Itinerario:** días plegables, "Planeador IA" arriba y la ubicación en el mapa con su etiqueta y "Opcional".
9. "Continuar con Google" se oculta mientras no haya client ID.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | 1.7 RF-24 | El asistente se abre desde la burbuja de Inicio con el viaje en curso o el próximo, y arriba se puede cambiar de viaje. Ya no está en "Más". | Lo pidió el equipo para la feria; es lo más sencillo sin elegir viaje antes. |
| 2 | 1.7 RF-23 | "Proponer con IA" se llama "Planeador IA" y está arriba del itinerario, no en cada día. | Diseño para la feria. |
| 3 | Diseño | Se quedan los textos de ayuda que no son ejemplos ("Opcional", "Mínimo 8, con letras y números", "Buscar…", "Escribe una nota"). | No son ejemplos y ayudan a llenar el campo. |
| 4 | Diseño | El código de invitación y el QR ya no están en "Más": se abren con "Compartir". | Para que "Más" no quede amontonado. |

## Ronda 2 de la feria

Rama `feature/feria-ronda2`.

**Migración:** `20261211063048_AgregarPersonasYCatalogoFeria`. Solo agrega datos, no borra nada:
- agrega las columnas `Viajes.NumeroPersonas` (de 1 a 8), `PlantillasCatalogo.Clima` y `PlantillasCatalogo.Categoria`;
- inserta 27 plantillas nuevas con sus actividades, así que el catálogo queda con 30;
- a cada viaje grupal que ya existía le pone como número de personas el número de integrantes que tiene.

### Qué se hizo

1. **Crear viaje:** un solo calendario para el rango. El primer toque marca la salida, el segundo el regreso, y los días de en medio se resaltan.
2. **Personas y presupuesto:**
   - al crear un viaje grupal se pregunta cuántas personas van (contador de 1 a 8);
   - se puede cambiar después en "Ajustes del viaje";
   - el presupuesto es por persona y se muestra "por persona × personas = total";
   - el resumen del formulario y el "Resumen del viaje" del detalle se pueden plegar.
3. **Perfil:** el editor de avatar y accesorios se abre en una hoja desplegable.
4. **Explorar:**
   - se titula "Viajes recomendados";
   - al entrar aparece un mini cuestionario que se puede saltar: personas, clima, tipo de viaje, presupuesto por persona e intereses;
   - con esas respuestas se ordenan las plantillas y las que más coinciden llevan la marca "Para ti";
   - el catálogo incluye playa, ciudad, montaña, pueblos mágicos y desierto.
5. **RF-06:**
   - nuevo endpoint `PUT /api/viajes/{id}/organizador {usuarioId}`: el organizador pasa su rol a otro integrante y queda como participante;
   - en "Más", cada integrante tiene un botón de corona; después de pasar el rol, la app ofrece salir del viaje.
6. **RF-03, foto de perfil:**
   - `PUT /api/usuarios/me/foto`: acepta JPG o PNG de hasta 5 MB y valida el contenido igual que en los comprobantes;
   - `DELETE /api/usuarios/me/foto` quita la foto;
   - `GET /api/usuarios/fotos/{nombre}` la sirve y solo funciona con sesión iniciada;
   - si no hay foto, se usa el avatar de animal.

### Cambios respecto al documento general v1.3

| # | Sección | Cambio | Por qué |
|---|---|---|---|
| 1 | Viajes | Nuevo campo **NumeroPersonas** (1 a 8). En un viaje individual siempre vale 1. Si al editar no se manda, se conserva el que había. | Para calcular el presupuesto total. El tope de 8 coincide con el máximo de integrantes. |
| 2 | RF-14 | Las plantillas tienen **Clima** y **Categoría**, ambos opcionales. Las recomendaciones se ordenan en la app y no se esconde ninguna plantilla. | Lo más sencillo para recomendar sin crear un servicio nuevo. |
| 3 | RF-14 | El cuestionario de Explorar se guarda solo en memoria: al abrir la app de nuevo se vuelve a ofrecer. | No hace falta guardarlo en la base de datos. |
| 4 | RF-06 | El organizador puede pasar su rol. Solo hay un organizador a la vez. | Así puede salir del viaje sin tener que eliminarlo. |
| 5 | RF-03 | La foto subida se guarda en `Usuarios.FotoUrl` como una ruta de la API, sin columna nueva. Al editar el perfil solo se acepta la ruta de la foto propia. | Reutiliza la columna y el almacenamiento de los comprobantes. |
| 6 | Admin | El formulario de plantillas del administrador todavía no edita el clima ni la categoría. | Pendiente menor: las 30 plantillas del catálogo ya los traen. |

### Verificación

| Prueba | Resultado |
|---|---|
| `dotnet test` | 153 de 153 |
| `tsc` | Sin errores |
| Bundle de Android | 7.7 MB |
| gastos | 20 |
| pendientes | 19 |
| catálogo y votaciones | 37 |
| vaca, pase de lista y admin | 37, sin la parte de admin |
| accesorios | 11 |
| equipaje | 29 |
| monedas | 8 |
| mapa | 23 de 24 (ver nota) |
| ia | 20 |
| push | 17 |
| feria | 29 |
| Postman | 101 de 110; las 9 que fallan son del login del administrador |

**Notas:**
- Las comprobaciones de administración necesitan `GOGROUP_ADMIN_PASSWORD` y se corren en la máquina donde está esa contraseña.
- En mapa falla 1 comprobación de tiempo al repetir el script en el mismo proceso: las búsquedas ya quedaron en caché.
- Los scripts deben usar `http://127.0.0.1:…`. Con `localhost`, Python intenta primero IPv6 y cada petición tarda 2 s.

## Rescate para la feria

Rama `rescate-feria`, creada desde `main`. Solo se corrigieron errores; no se agregó nada nuevo.

**Hojas, modales, "Nuevo viaje" vacío y otras pantallas con teclado.**
- **Causa:** en la ronda 1 se usó el `KeyboardAvoidingView` de `react-native-keyboard-controller`, y en iPhone con Expo Go dejaba sin tamaño a su contenido.
- **Arreglo:** se regresó al `KeyboardAvoidingView` de React Native, con `behavior="padding"`, en todas las pantallas que lo usaban. `HojaInferior` usa estilos explícitos: fondo opaco, anclada abajo, padding y alto máximo con scroll interno.
- Se conserva el `KeyboardAwareScrollView` de keyboard-controller, que funciona bien (lo usa Login).

**Burbuja de Inicio:** las opciones salen en columna hacia arriba en lugar de abanico.

**Plan de respaldo:** la app móvil de `be0ce4d` funciona con el backend actual, porque el backend solo agregó campos y endpoints.

**Segunda corrección del rescate:**
- `HojaInferior` ahora usa el `Modal` nativo de React Native. Lleva fondo opaco `#16161A`, un backdrop que cierra al tocar, un encabezado fijo con el título y una X de 44 dp, contenido en `ScrollView` y `KeyboardAvoidingView` ("padding" en iOS y "height" en Android). Todo va con `StyleSheet`, sin `className`.
- La burbuja de Inicio es una columna simple encima del botón.
- Los `Animated.View` que tenían el fondo en `className` ahora usan `style`.
- **Pestañas del viaje.** No cambia la lógica, solo dónde se muestra cada cosa:
  - "Gastos" tiene un selector "Gastos | Vaca".
  - "Votos" ahora se llama "Grupo" y tiene un selector "Votaciones | Equipaje". En un viaje individual esa pestaña se llama "Equipaje" y muestra solo la lista.
  - "Más" queda con integrantes, la corona para pasar el rol, el pase de lista y los ajustes del viaje.
