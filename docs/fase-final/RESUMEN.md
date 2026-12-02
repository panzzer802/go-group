# GO-GROUP · Resumen de la fase final

Cada bloque se trabaja en su rama `feature/<bloque>` desde `develop`, se integra sin squash y se sube al terminar.
Referencia: `docs/Documentacion_General_GO-GROUP_v1.2.pdf` (RF-09 a RF-17 pendientes al iniciar la fase).

| Bloque | Requerimientos | Rama | Estado |
|---|---|---|---|
| 1. Gastos y balance | RF-09, RF-10 (CU-02, CU-03, OE-4) | `feature/gastos` | Completo |
| 2. Vaca | RF-11 | `feature/vaca` | Pendiente |
| 3. Votaciones | RF-12 | `feature/votaciones` | Pendiente |
| 4. Pase de lista y ruleta | RF-13, RF-16 | `feature/pase-lista-ruleta` | Pendiente |
| 5. Catálogo y administración | RF-14, RF-15 | `feature/catalogo-admin` | Pendiente |
| 6. Modo individual y cierre | RF-17 | `feature/modo-individual` | Pendiente |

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
