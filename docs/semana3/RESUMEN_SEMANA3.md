# GO-GROUP · Resumen de la Semana 3

**Alcance:** Itinerario (RF-07) y Notas (RF-08).
**Rama:** `feature/semana3`, integrada en `develop`.
**Verificación final:** `dotnet build` sin errores ni advertencias, `dotnet test` con 32/32 pruebas correctas (4 nuevas) y `npx tsc --noEmit` sin errores. Además, `docs/semana3/verificar-itinerario.py` corrió contra la API real: 13/13 casos correctos.

---

## 1. Qué se hizo por capa

### Backend (ASP.NET Core · .NET 10 · 3 capas)

No hubo migración: las tablas `Actividades` y `Notas` ya existían desde la migración `Inicial` (semana 1), con sus restricciones CHECK y la cascada `ClientCascade` de actividad a notas.

| Capa | Archivo | Qué hace |
|---|---|---|
| Controller | `Controllers/ItinerarioController.cs` | 7 endpoints; solo lee el usuario del token y responde con `ApiResponse`. |
| Service | `Services/ItinerarioService.cs` + `Services/Interfaces/IItinerarioService.cs` | Reglas: solo integrantes (403), fecha dentro del viaje (400) y editar o eliminar solo el creador o el organizador (403). |
| Repository | `Repositories/ItinerarioRepository.cs` + `Repositories/Interfaces/IItinerarioRepository.cs` | Única capa que toca EF Core: consultas con `Include`, orden por fecha y hora, altas, bajas y guardado. |
| DTOs | `DTOs/Requests/ItinerarioRequests.cs`, `DTOs/Responses/ItinerarioResponses.cs` | `ActividadRequest`, `NotaRequest` (con DataAnnotations), `ActividadResponse` y `NotaResponse`. |
| Errores | `Common/CodigosError.cs` | Códigos nuevos: `ACTIVIDAD_NO_ENCONTRADA`, `NOTA_NO_ENCONTRADA`, `FECHA_FUERA_DEL_VIAJE` y `SOLO_CREADOR_U_ORGANIZADOR`. |
| DI | `Program.cs` | Registro de `IItinerarioRepository` e `IItinerarioService`. |
| Pruebas | `GoGroup.Tests/ItinerarioServiceTests.cs` | 4 pruebas xUnit (ver §5). |

### App móvil (Expo · React Native · TypeScript)

| Archivo | Qué hace |
|---|---|
| `types/dtos.ts` | Tipos `Actividad`, `ActividadPeticion`, `Nota` y `NotaPeticion`. |
| `services/itinerarioService.ts` | Llamadas HTTP a los 7 endpoints. |
| `hooks/useItinerario.ts` | Queries y mutations de TanStack Query; invalidan la lista al crear, editar o eliminar. |
| `components/trip/PestanaItinerario.tsx` | Pestaña Itinerario: tira de días, lista del día y formulario para crear o editar. |
| `screens/trip/NotasActividadScreen.tsx` | Hoja inferior (`HojaInferior`) con las notas de una actividad: ver, agregar y eliminar. |
| `navigation/TripStack.tsx`, `navigation/tipos.ts` | Nueva pantalla `NotasActividad` como `transparentModal`. |
| `screens/trip/DetalleViajeScreen.tsx` | La pestaña Itinerario ahora usa `PestanaItinerario` en lugar del estado vacío "Llega en la semana 3". |

---

## 2. Endpoints

Todos requieren JWT y responden `{ success, data, error }`.

| Método | Ruta | Respuestas | Regla |
|---|---|---|---|
| GET | `/api/viajes/{id}/actividades?fecha=yyyy-MM-dd` | 200, 403, 404 | Solo integrantes; `fecha` opcional. |
| POST | `/api/viajes/{id}/actividades` | 201, 400, 403 | Solo integrantes; la fecha debe estar entre el inicio y el fin del viaje. |
| PUT | `/api/actividades/{id}` | 200, 400, 403, 404 | Solo quien la creó o el organizador; la fecha sigue dentro del viaje. |
| DELETE | `/api/actividades/{id}` | 204, 403, 404 | Solo quien la creó o el organizador; borra también sus notas. |
| GET | `/api/viajes/{id}/notas?actividadId=&fecha=` | 200, 403 | Solo integrantes; filtros opcionales. |
| POST | `/api/viajes/{id}/notas` | 201, 400, 403, 404 | Ligada a una actividad del mismo viaje o a un día dentro del viaje. |
| DELETE | `/api/notas/{id}` | 204, 403, 404 | Solo quien la escribió o el organizador. |

---

## 3. Pantallas

- **Detalle del viaje, pestaña Itinerario**
  - Tira horizontal de días ("Día 1 · sáb 12"), calculada con las fechas del viaje.
  - Lista de actividades del día seleccionado, ordenadas por hora: título, lugar, descripción, costo estimado, quién la creó y el número de notas.
  - Las acciones Editar y Eliminar aparecen solo para quien creó la actividad o para el organizador. Eliminar pide confirmación.
  - Con "Agregar actividad" se abre un formulario en línea (título, hora HH:mm, costo, lugar y descripción) que se valida antes de enviarse. El mismo formulario sirve para editar.
  - Estados de carga (Skeleton), de error con reintento y de lista vacía.
- **Hoja de notas** (al tocar "N notas"): lista de notas con autor y hora, campo para escribir una nota nueva y botón de eliminar si eres el autor o el organizador. Se cierra arrastrando hacia abajo.

Se conservó el mismo diseño minimalista: íconos lucide (se agregó `MessageSquare`), los tokens de color del tema y ningún emoji.

---

## 4. Fragmentos de código

**a) Regla de permisos compartida por actividades y notas** (`ItinerarioService.cs`)

```csharp
private static void ExigirCreadorUOrganizador(int creadorId, int usuarioId, MiembroViaje miembro, string accion)
{
    if (creadorId != usuarioId && miembro.RolEnViaje != RolEnViaje.Organizador)
        throw new ProhibidoException(CodigosError.SoloCreadorUOrganizador,
            $"Solo quien la creó o el organizador pueden {accion}.");
}
```

**b) Validar que la fecha caiga dentro del viaje** (`ItinerarioService.cs`)

```csharp
private static void ValidarFechaEnViaje(Viaje viaje, DateOnly fecha)
{
    if (fecha < viaje.FechaInicio || fecha > viaje.FechaFin)
        throw new ValidacionException(CodigosError.FechaFueraDelViaje,
            $"La fecha debe estar entre {viaje.FechaInicio:dd/MM/yyyy} y {viaje.FechaFin:dd/MM/yyyy}.");
}
```

**c) Días del viaje para la tira** (`PestanaItinerario.tsx`)

```tsx
function diasDelViaje(inicio: string, fin: string): string[] {
  const primero = fechaDesdeApi(inicio);
  return Array.from({ length: duracionDias(inicio, fin) }, (_, i) => fechaParaApi(addDays(primero, i)));
}
```

---

## 5. Pruebas

**xUnit (`ItinerarioServiceTests.cs`):**

1. `CrearActividad_FechaFueraDelViaje_LanzaValidacion400`
2. `ListarActividades_NoIntegrante_LanzaProhibido403`
3. `EditarActividad_ParticipanteQueNoLaCreo_LanzaProhibido_YOrganizadorSiPuede`
4. `EliminarActividad_ConNotas_BorraTambienLasNotas`

**Contra la API real** (`python docs/semana3/verificar-itinerario.py http://localhost:5080`): 13 casos que cubren 201, 400 (fecha fuera, nota sin actividad ni día), 403 (no integrante, participante que edita una actividad ajena), 200, 204 y 404 después de eliminar. El script crea sus propios usuarios de prueba y al final borra el viaje que creó.

---

## 6. Problemas encontrados

- **La API que ya estaba corriendo bloqueaba `bin/`.** `dotnet build` y `dotnet test` fallaban al copiar `GoGroup.Api.exe`. Para no detenerla, se compiló con `--artifacts-path` en una carpeta aparte y la verificación de punta a punta se hizo con una segunda instancia en el puerto 5199, que se cerró al terminar. **Hay que reiniciar la API del puerto 5080 para que tome los endpoints nuevos.**
- **Finales de línea.** Dos archivos estaban guardados con CRLF y la edición los convirtió a LF, lo que inflaba el diff (+1550/−459). Se restauró el CRLF y el diff real quedó en +1099/−4.
- **`git log --since=2026-11-30`** toma la hora actual del día indicado y devolvía una lista vacía. `commits.txt` se generó con el mismo formato pero con el rango exacto de la semana (`a46557d..develop`).
- **Git no tenía identidad configurada en la laptop.** Los commits se firmaron con la misma identidad de las semanas anteriores (`panzzer802`), sin modificar la configuración global.

---

## 7. Pendiente

- Escribir el correo real de Jesús en el trailer `Co-authored-by`: los commits llevan el marcador `<CORREO_DE_JESUS>`, así que GitHub no le atribuye la coautoría.
- Probar la pestaña en el celular con Expo Go y tomar capturas y video de evidencia. No se hizo por tiempo; la app solo se validó con `tsc`.
- Notas por día (sin actividad): el backend ya las soporta (`fecha` en `POST /notas`), pero la app solo muestra notas por actividad.
- Selector de hora nativo: por ahora la hora se escribe como HH:mm en un campo de texto.
- Agregar los endpoints nuevos a la colección de Postman (`postman/`).

---

## 8. Avance contra el plan

| Semana | Plan | Estado |
|---|---|---|
| 1 | Análisis, BD y prototipos | Completo |
| 2 | Autenticación, perfil, viajes e integrantes | Completo |
| **3** | **Itinerario (RF-07) y notas (RF-08)** | **Completo en backend y app. Faltan las evidencias en dispositivo y las notas por día en la app.** |
| 4 | Gastos, balance y votaciones | Por iniciar; la app todavía muestra el estado vacío "Llega en la semana 4". |
