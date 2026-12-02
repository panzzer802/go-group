# GO-GROUP · Resumen de la fase final

Cada bloque se trabaja en su rama `feature/<bloque>` desde `develop`, se integra sin squash y se sube al terminar.
Referencia: `docs/Documentacion_General_GO-GROUP_v1.2.pdf` (RF-09 a RF-17 pendientes al iniciar la fase).

| Bloque | Requerimientos | Rama | Estado |
|---|---|---|---|
| 1. Gastos y balance | RF-09, RF-10 (CU-02, CU-03, OE-4) | `feature/gastos` | Completo |
| 2. Pendientes rápidos | Notas por día (RF-08), hora nativa (RF-07) y modo individual (RF-17) | `feature/pendientes-rapidos` | Completo |
| 3. Catálogo, votaciones y ruleta | RF-14, RF-12, RF-16 | — | Pendiente |
| 4. Vaca, pase de lista y administración | RF-11, RF-13, RF-15 | — | Pendiente |
| 5. Pulido visual | Login con el planeta, accesorios del avatar | — | Pendiente |
| 6. Cierre | Datos de demo, limpieza, verificación y merge a `main` | — | Pendiente |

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
