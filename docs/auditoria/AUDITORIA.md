# GO-GROUP · Auditoría previa a la feria y a Play Store

**Fecha:** 4 de diciembre de 2026 · **Versión revisada:** `develop` en `dac701c` · **No se modificó código.**

## 0. Estado de las correcciones (4 de diciembre de 2026)

Rama `feature/correcciones-feria`. En las tablas, cada hallazgo lleva su marca: **[CORREGIDO]**, **[PARCIAL]**, **[BLOQUEANTE]** o **[PLAY STORE]** (se atiende después de la feria). El resto del documento describe el estado **antes** de corregir; los números de línea también.

| Hallazgo | Qué se hizo | Comprobación |
|---|---|---|
| R-01 | `AUTO_CLOSE` apagado y SQL Server limitado a 1 GB; `iniciar.ps1` lo aplica en cada computadora | Consultado en SQL Server |
| E-01 | Los pagos de un viaje se atienden uno por uno (bloqueo en SQL Server). En la app, un segundo toque se ignora y los demás botones se bloquean durante el envío | 3 pagos a la vez: antes 3 registrados, ahora 1 |
| E-02 | La deuda de quien salió **se puede saldar**; la marca la otra persona o el organizador. También se puede corregir el gasto | En vivo y con xUnit |
| E-04 | Si el viaje se mueve completo, su itinerario se mueve con él. Si al acortarlo algo queda fuera, se avisa (409). Ahora se puede cambiar de día una actividad | En vivo y con xUnit |
| E-06 | Máximo 60 días por viaje | En vivo y con xUnit |
| E-08, E-11 | Los datos se quedan en pantalla con el aviso "Sin conexión · Reintentar", que reintenta solo cada 8 s. Se distinguen viaje eliminado (404), sin acceso (403) y falla de red | `tsc`; **falta probarlo en un celular** |
| T-01 | Ícono, ícono adaptable, monocromo y splash con el planeta (`mobile/assets/fuente/`) | Vista previa de los recortes |
| U-01, U-02 | Vista previa del comprobante y ancho de los botones | `tsc`; **falta verlo en un celular** |

**Lote 2** (rama `feature/feria-lote2`):

| Hallazgo | Qué se hizo | Comprobación |
|---|---|---|
| U-01, U-02, U-03, U-09 | Foto del comprobante visible, botones a lo ancho, la hoja solo se arrastra desde su barra y el error de archivo grande está en español | U-09 en vivo; **lo demás, falta verlo en un celular** |
| U-04, U-05 | Pestañas arriba; datos, código e integrantes en "Más". El itinerario abre en el día de hoy | **Falta verlo en un celular** |
| U-06, U-07 | Todos los textos llegan a 4.5:1 y todo lo que se presiona mide al menos 44 dp | Contraste calculado; áreas, **falta verlas** |
| E-05 | La vaca cuenta a quien tiene una aportación confirmada, aunque haya salido y regresado | En vivo y con xUnit |
| E-07 | 400 por valores no válidos y 409 por correo repetido, en lugar de 500 | En vivo y con SQL Server |
| E-09, E-11 | Se actualiza al volver a la app y al recuperar la red; un viaje eliminado sale de "Mis viajes" al momento | `tsc`; **falta verlo en un celular** |
| S-02 | Por minuto: 10 intentos de login, 10 registros, 10 códigos y 10 subidas. Después responde 429 | En vivo |
| S-05 | Al expulsar a alguien cambia el código | En vivo y con xUnit |
| S-08 | `npm audit fix`: se fue la vulnerabilidad crítica | `npm audit` |
| F-05 | QR que abre la app con el código escrito | Decodificado con un lector; **falta escanearlo** |
| Mejora 10 | "Probar la demo": sesión de solo lectura que el servidor hace cumplir | En vivo: 8 intentos de cambio, 8 rechazados |

**Críticos que se dejan para Play Store** (ninguno afecta la feria, porque la demo corre en la laptop con Expo Go):

| Hallazgo | Por qué espera |
|---|---|
| **S-01** Correo ajeno con Google | **BLOQUEANTE: Google no se activa hasta corregirlo.** Hoy está apagado porque no hay client IDs |
| T-02 EAS | Solo se necesita para generar el APK o AAB |
| T-03 Backend en la nube | En la feria la API corre en la laptop |
| T-04 Política de privacidad y T-05 Eliminar cuenta | Son requisitos de la tienda |

## 1. Resumen ejecutivo

1. La base es sólida: 3 capas, 48 endpoints con permisos por viaje y 82 casos xUnit. No encontré forma de leer ni modificar datos de un viaje ajeno.
2. **No está lista para Play Store:** el ícono y la splash son las plantillas de Expo, y faltan EAS, API en la nube, política de privacidad y eliminación de cuenta.
3. **Para la feria sí sirve**, si antes se corrigen los puntos de "Feria" del top 10; varios son de una hora o menos.
4. **Dinero:** tres toques simultáneos registraron tres veces el mismo pago. Quien debía $300 quedó con $600 a favor.
5. **Dinero:** si alguien sale del viaje con deuda, esa deuda ya no se puede saldar ni corregir.
6. **Seguridad:** el registro no verifica el correo. Se puede apartar el correo de otra persona y conservar el acceso cuando ella entre con Google. Tampoco hay límite de intentos de login.
7. **Red inestable:** si falla una actualización, varias pantallas ocultan los datos que ya tenían. El detalle del viaje dice "No puedes ver este viaje".
8. **Laptop de la feria:** la base tiene `AUTO_CLOSE` activo y quedaban 0.8 GB de RAM libres. La API llegó a responder 500 durante minutos.
9. De los 17 requerimientos, 13 están completos y 4 a medias (RF-02, RF-03, RF-06 y RF-07). El RESUMEN de la fase final dice "17 implementados" y debe corregirse.
10. La app **nunca se ha probado en un celular** con las funciones de la fase final. Es el mayor riesgo pendiente.

## 2. Cómo se revisó

| Marca | Significado |
|---|---|
| **P** | Probado: lo reproduje contra la API y SQL Server reales, o con la librería real |
| **L** | Por lectura del código o la configuración |
| **D** | Por lectura; falta confirmarlo en un celular |

También revisé `npm audit`, `npm outdated` y los paquetes NuGet (sin vulnerabilidades), y calculé el contraste de colores.

**Límites.** No hubo celular, lector de pantalla, build de Android ni prueba de carga. Los requisitos de Google Play los cito de memoria: confírmalos en Play Console.

**Efecto de las pruebas en tu equipo.** Entre las 02:18 y las 02:27, aproximadamente, SQL Server se quedó sin memoria. Coincidió con mis pruebas y con tu sesión de `iniciar.cmd`, así que es probable que hayas visto errores en la app. Ya se recuperó. Borré los viajes de prueba, pero quedan 132 usuarios `@prueba.mx`; `limpiar-pruebas.sql` los quita.

## 3. Requerimientos RF-01 a RF-17

| RF | Tema | Estado | Qué falta o no coincide |
|---|---|---|---|
| 01 | Registro y sesión | Completo | Sin recuperar contraseña (F-03) |
| 02 | Google | **A medias** | Hay código, pero sin client IDs el botón sale deshabilitado. Nunca se probó de punta a punta |
| 03 | Perfil | **A medias** | No se puede subir una foto propia (F-01). El documento también menciona bigotes |
| 04 | Viajes (CRUD) | Completo | Acortar fechas esconde actividades (E-04) |
| 05 | Código, máximo 8 | Completo | Sin QR, que pide CU-01 (F-05) |
| 06 | Integrantes | **A medias** | No se puede dar el rol de organizador a otra persona (F-02). Un expulsado puede volver (S-05) |
| 07 | Itinerario | **A medias** | Hay tira de días, no la vista de calendario del alcance (F-04) |
| 08 | Notas | Completo | Posible problema de scroll (U-03) |
| 09 | Gastos | Completo | Ver E-02 y E-03 |
| 10 | Balance y pagos | Completo, con errores | Ver E-01 y E-02 |
| 11 | Vaca | Completo, con errores | Ver E-05 y U-01 |
| 12 | Votaciones | Completo | |
| 13 | Pase de lista | Completo | Sin notificaciones push (fuera del alcance) |
| 14 | Catálogo | Completo | |
| 15 | Administración | Completo | |
| 16 | Ruleta | Completo | Falta verla en un celular |
| 17 | Modo individual | Completo | |

## 4. Hallazgos

Esfuerzo: **S** = hasta medio día · **M** = 1 a 3 días · **L** = más de 3 días.
Rutas: `api/` = `backend/GoGroup.Api/` · `app/` = `mobile/src/`.

### 4.1 Funcionalidad

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| F-01 | Perfil | **[PLAY STORE]** **L** No se puede subir una foto propia. Quien entra con Google recibe su foto de Google y ya no puede usar animal ni accesorios, porque la app siempre reenvía esa foto | `app/screens/profile/PerfilScreen.tsx:63`, `app/components/ui/Avatar.tsx:36` | Alta | M | Subir foto con `IAlmacenamientoArchivos` y agregar "Usar avatar" para quitarla |
| F-02 | Integrantes | **[PLAY STORE]** **L** El documento permite varios organizadores, pero no hay forma de otorgar el rol. El organizador tampoco puede salir: solo eliminar el viaje para todos | `api/Services/ViajeService.cs:160-190` | Media | M | Endpoint y botón "Hacer organizador"; permitir salir si queda otro |
| F-03 | Cuenta | **[PLAY STORE]** **L** No hay "Olvidé mi contraseña" ni cambio de contraseña. Quien la olvida pierde su cuenta | `api/Controllers/AuthController.cs:22-40` | Alta | M | Código por correo con vencimiento; requiere un servicio de correo |
| F-04 | Itinerario | **[PLAY STORE]** **L** Falta la vista de calendario | `app/components/trip/PestanaItinerario.tsx:22` | Baja | M | Vista mensual simple o ajustar el documento |
| F-05 | Invitación | **[CORREGIDO, falta verlo en un celular]** **L** Falta el QR del código de invitación | `app/screens/trip/DetalleViajeScreen.tsx:240` | Baja | S | Dibujar el QR con `react-native-svg` |

### 4.2 Errores y casos límite

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| E-01 | Pagos | **[CORREGIDO]** **P** Doble toque o dos celulares a la vez: 3 pagos iguales de $300 se aceptaron (201 × 3) y el saldo pasó de −300 a +600. El tope de la deuda solo funciona si los pagos llegan uno por uno | `api/Services/BalanceService.cs:67` | **Crítica** | S | Transacción `SERIALIZABLE` como en "unirse", y poder eliminar un pago registrado por error |
| E-02 | Pagos | **[CORREGIDO]** **P** Un integrante salió debiendo $300: la deuda sigue en el balance, pero marcarla como pagada responde 400. Corregir el concepto de ese gasto también falla | `api/Services/BalanceService.cs:61`, `api/Services/GastoService.cs:103` | **Crítica** | M | Aceptar a exintegrantes con saldo; avisar o impedir salir con deudas |
| E-03 | Duplicados | **[PARCIAL: solo en la app]** **P** Tres envíos simultáneos crearon 3 gastos iguales. El botón se deshabilita hasta el siguiente render, así que la ventana es corta pero existe | `app/components/ui/BotonAnimado.tsx:50` | Media | M | Bloqueo inmediato en el botón y clave de idempotencia en la API |
| E-04 | Fechas | **[CORREGIDO]** **P** Al acortar un viaje, las actividades fuera del rango se conservan pero ya no se ven en la app | `api/Services/ViajeService.cs:99` | Alta | S | Responder 409 con la lista, o moverlas con confirmación |
| E-05 | Vaca | **[CORREGIDO]** **P** Quien ya aportó, sale y regresa deja de contar: pasó de "1 de 3" a "0 de 3", aunque su dinero sigue confirmado | `api/Services/ViajeService.cs:174` | Media | S | Calcular el avance desde las aportaciones confirmadas |
| E-06 | Fechas | **[CORREGIDO]** **P** Se acepta un viaje que termina en el año 9999. **D** La app intentaría dibujar casi 3 millones de días y se congelaría para todo el grupo | `api/Services/ViajeService.cs:193`, `app/components/trip/PestanaItinerario.tsx:22` | Alta | S | Duración máxima (por ejemplo, 60 días) en API y app |
| E-07 | Validación | **[CORREGIDO]** **P** Responden 500 en lugar de 400: categoría `99`, tipo de viaje `7` y plantilla con fecha 9999-12-31. Dos registros simultáneos con el mismo correo también dan 500 | `api/Program.cs:81`, `api/Services/CatalogoService.cs:40`, `api/Services/AuthService.cs:29` | Media | S | `allowIntegerValues: false`, validar el rango y traducir el índice único a 409 |
| E-08 | Sin internet | **[CORREGIDO]** **P** Cuando falla una actualización, React Query conserva los datos, pero 6 vistas revisan `isError` primero y los ocultan. En el detalle aparece un candado con "No puedes ver este viaje" | `app/screens/trip/DetalleViajeScreen.tsx:212`, `BalanceScreen.tsx:220`, `VacaScreen.tsx:196`, `PaseListaScreen.tsx:132`, `app/components/trip/PestanaGastos.tsx:49`, `PestanaVotos.tsx:28` | Alta | S | Mostrar el error solo si no hay datos; si los hay, un aviso de "Sin conexión" |
| E-09 | Datos viejos | **[CORREGIDO]** **L** No están conectados `focusManager` ni `onlineManager`: la app no se actualiza al volver a abrirla ni al recuperar la red. El comentario de `useGrupo.ts` que dice que la consulta se detiene en segundo plano es incorrecto | `app/services/queryClient.ts:6`, `app/hooks/useGrupo.ts:55` | Media | S | Conectarlos con `AppState` y NetInfo |
| E-10 | Sesión | **[PLAY STORE]** **L** El token dura 24 h y no se renueva: hay que iniciar sesión cada día y se pierde lo que se estaba escribiendo | `app/store/authStore.ts:43` | Media | M | Token de renovación con rotación |
| E-11 | Viaje eliminado | **[CORREGIDO]** **P** Quien lo estaba viendo recibe 404 con un mensaje claro, pero el viaje sigue en "Mis viajes" hasta refrescar | `app/screens/trip/DetalleViajeScreen.tsx:212` | Baja | S | Quitarlo de la caché al recibir 404 |

Sin problema: nombres con emojis, dos gastos de $99,999,999.99, contraseña de 1 MB (400), JSON roto (400) y unirse dos veces.

### 4.3 Seguridad

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| S-01 | Cuentas | **[BLOQUEANTE: Google no se activa hasta corregirlo]** **L** Alguien puede registrarse con el correo de otra persona. Cuando ella entra con Google, se usa esa misma cuenta y la contraseña del atacante sigue sirviendo | `api/Services/AuthService.cs:29`, `:98` | **Crítica** si se activa Google | S | Al vincular con Google por primera vez, borrar la contraseña no verificada; después, verificar el correo |
| S-02 | Límites | **[CORREGIDO]** **P** 15 contraseñas incorrectas seguidas sin ningún bloqueo. Tampoco hay límite en registro, códigos ni subidas | `api/Program.cs:148` | Alta | S | `AddRateLimiter` por IP y por cuenta |
| S-03 | Archivos | **[PLAY STORE]** **P** Se aceptó un "JPG" con 3 bytes correctos y texto después. Las fotos conservan su EXIF, que puede incluir ubicación. Falta `X-Content-Type-Options: nosniff` | `api/Services/AportacionService.cs:147`, `api/Controllers/AportacionesController.cs:83` | Media | M | Decodificar y volver a guardar la imagen sin metadatos; agregar el encabezado |
| S-04 | Privacidad | **[PLAY STORE]** **P** El perfil acepta cualquier URL de foto, incluso `http`. Los celulares del grupo la abren y revelan su IP | `api/Services/UsuarioService.cs:46` | Media | S | Aceptar solo fotos propias o de Google |
| S-05 | Integrantes | **[CORREGIDO]** **P** Un expulsado vuelve a entrar con el mismo código | `api/Services/ViajeService.cs:188` | Media | S | Cambiar el código al expulsar |
| S-06 | Secretos | **[PLAY STORE]** **L** Las contraseñas antiguas siguen en el historial de Git. La del administrador ya no sirve donde se arrancó la API nueva; la de las cuentas demo **sí**. El repositorio no es público | `docs/fase-final/cargar-demo.py` (historial) | Media | S | Cambiar la de demo, no cargar la demo en producción y arrancar la API nueva en la otra PC |
| S-07 | Feria | **[FERIA: usar un hotspot propio]** **L** La API de desarrollo usa HTTP, con Swagger y CORS abiertos, y el firewall la permite también en redes públicas | `iniciar.ps1:291`, `api/Program.cs:217` | Media | S | Usar un hotspot propio, no el Wi-Fi del evento |
| S-08 | Dependencias | **[PARCIAL: queda sin críticas; 3 moderadas exigen --force]** **P** `npm audit`: 1 crítica (`cross-spawn`) y 3 moderadas. Son herramientas de compilación, no van en la app | `mobile/package-lock.json` | Baja | S | `npm audit fix`, **sin** `--force` (bajaría Expo a la 52) |
| S-09 | Cuentas | **[PLAY STORE]** **L** El rol viaja en el token hasta 24 h y cerrar sesión no lo invalida en el servidor | `api/Program.cs:126` | Baja | M | Versión de sesión por usuario |

Correcto: todos los endpoints exigen sesión salvo los de acceso; el permiso se revisa en los Services; el usuario sale del token; BCrypt costo 12; CORS y Swagger solo en desarrollo; los errores 500 no muestran detalles y no vi datos sensibles en los logs.

### 4.4 Rendimiento

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| R-01 | Base de datos | **[CORREGIDO]** **P** `AUTO_CLOSE` está activo: SQL Server cierra y reabre la base. Con 0.8 GB de RAM libres falló por falta de memoria y la API dio 500 | Configuración de la base `GoGroup` | **Crítica** para la feria | S | `ALTER DATABASE GoGroup SET AUTO_CLOSE OFF`; cerrar programas antes de exponer |
| R-02 | Conexión | **[PLAY STORE]** **L** No se reintentan los fallos pasajeros de SQL, comunes en Azure | `api/Program.cs:42` | Alta en la nube | S | `EnableRetryOnFailure`, adaptando la transacción de "unirse" |
| R-03 | Listas | **[PLAY STORE]** **L** Gastos, notas y votaciones no tienen paginación. Con 8 personas es aceptable | `api/Repositories/GastoRepository.cs:10` | Baja | M | Paginar si un viaje pasa de unos 200 gastos |
| R-04 | Consultas | **[PLAY STORE]** **L** Cada petición hace una consulta extra para revisar si la cuenta está activa | `api/Program.cs:126` | Baja | S | Caché de 1 minuto |
| R-05 | Renders | **[PLAY STORE]** **L** El formulario de gasto se redibuja completo con cada tecla | `app/screens/trip/FormularioGastoScreen.tsx` (`watch`) | Baja | S | `useWatch` en componentes pequeños |

Correcto: no encontré consultas N+1 y las llaves foráneas tienen índice. El bundle pesa 7.1 MB y la textura del planeta, 58 KB.

### 4.5 Experiencia de usuario y accesibilidad

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| U-01 | Vaca | **[CORREGIDO, falta verlo en un celular]** **D** La vista previa del comprobante probablemente no se ve: la altura se aplica a un contenedor y la imagen está en otro sin altura | `app/screens/trip/FormularioAportacionScreen.tsx:100`, `app/components/ui/Presionable.tsx:65` | Alta | S | Dar altura fija a la imagen |
| U-02 | Botones | **[CORREGIDO, falta verlo en un celular]** **D** Por la misma causa, "Cancelar/Guardar" de actividad y "Girar" de la ruleta no se estiran a lo ancho | `app/components/trip/PestanaItinerario.tsx:172`, `app/screens/home/RuletaScreen.tsx:173` | Media | S | Pasar las clases de tamaño al contenedor exterior |
| U-03 | Notas | **[CORREGIDO, falta verlo en un celular]** **D** Arrastrar la lista de notas puede mover la hoja en lugar de hacer scroll | `app/components/ui/HojaInferior.tsx:68` | Media | S | Activar el arrastre solo en la barra superior |
| U-04 | Navegación | **[CORREGIDO, falta verlo en un celular]** **D** En 360 dp, las pestañas del viaje quedan debajo de datos, código e integrantes: hay que bajar cada vez | `app/screens/trip/DetalleViajeScreen.tsx:415` | Alta | M | Pestañas arriba; lo demás, a "Más" |
| U-05 | Itinerario | **[CORREGIDO, falta verlo en un celular]** **L** Siempre abre en el Día 1, aunque el viaje esté en curso | `app/components/trip/PestanaItinerario.tsx:272` | Media | S | Abrir en el día de hoy |
| U-06 | Contraste | **[CORREGIDO]** **P** Botón principal 3.68:1 y texto terciario 3.80 a 4.07:1. El mínimo para texto normal es 4.5:1 | `app/theme/paleta.js:17`, `:19` | Media | S | `#2563EB` para el fondo del botón (5.17:1) y aclarar el texto terciario |
| U-07 | Táctil | **[CORREGIDO, falta verlo en un celular]** **L** "Notas", "Editar" y "Eliminar" miden unos 18 dp de alto; la X de la ruleta, unos 38 con su margen; los botones compactos, 40 | `app/components/trip/PestanaItinerario.tsx:230`, `app/screens/home/RuletaScreen.tsx:185` | Media | S | Área táctil de 44 dp o más |
| U-08 | Texto grande | **[PLAY STORE]** **L** La letra solo crece hasta 130 % | `app/components/ui/Texto.tsx:26` | Baja | M | Permitir 200 % en textos de lectura |
| U-09 | Mensajes | **[CORREGIDO]** **P** Un archivo demasiado grande muestra el error en inglés ("Failed to read the request form…") | `api/Program.cs:91` | Baja | S | Traducirlo |

### 4.6 Calidad del código

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| C-01 | Pruebas | **[PARCIAL: primera prueba con SQL Server]** **L** Las 82 pruebas usan una base en memoria, que no aplica restricciones ni transacciones: por eso no detectaron E-01 ni E-07 | `backend/GoGroup.Tests/Utilidades/Fabrica.cs` | Alta | M | Pruebas de integración con SQL Server |
| C-02 | Pruebas | **[PLAY STORE]** **L** La app no tiene pruebas automáticas y no hay integración continua | `mobile/`, `.github/` (no existe) | Media | M | Jest para esquemas y dinero; GitHub Actions |
| C-03 | Duplicación | **[PLAY STORE]** **L** El permiso de integrante está repetido en el itinerario, la regla del monto en 3 esquemas y el refresco en 7 listas | `api/Services/ItinerarioService.cs:113`, `app/schemas/*.ts` | Baja | S | Reutilizar `ReglasViaje` y crear utilidades comunes |
| C-04 | Tamaño | **[PARCIAL: 446 → 280 líneas]** **L** `DetalleViajeScreen` tiene 446 líneas | `app/screens/trip/DetalleViajeScreen.tsx` | Baja | M | Separar encabezado y "Más" |
| C-05 | Código muerto | **[PARCIAL: queda código sin uso]** **L** Sin uso: `viajesService.miembros`, `iniciales` y el ícono `SlidersHorizontal`. Queda un color fuera del tema | `app/services/viajesService.ts:22`, `app/utils/formato.ts:46`, `app/navigation/TripStack.tsx:21` | Baja | S | Eliminar |
| C-06 | Errores | **[PLAY STORE]** **L** Cualquier fallo de la BD al votar se reporta como "Ya votaste" | `api/Repositories/CatalogoVotacionRepositories.cs:61` | Baja | S | Revisar que sea el índice único |

Las dependencias están casi al día: solo hay actualizaciones menores. No subas a .NET 11, TypeScript 7 ni Tailwind 4 antes de la feria.

### 4.7 Play Store y producción

| ID | Área | Descripción | Archivo y línea | Severidad | Esf. | Solución propuesta |
|---|---|---|---|---|---|---|
| T-01 | Marca | **[CORREGIDO]** **P** El ícono es la "A" de ejemplo de Expo y la splash es una cuadrícula de ejemplo | `mobile/app.json:8`, `:37` | **Crítica** | S | Diseñar ícono, ícono adaptable y splash |
| T-02 | Compilación | **[PLAY STORE]** **L** No existe `eas.json` ni `versionCode`. `.env` no se sube a Git, así que EAS podría compilar sin URL de API | `mobile/eas.json` (no existe) | **Crítica** | S | Perfiles de EAS, variables por entorno y `autoIncrement` |
| T-03 | Backend | **[PLAY STORE]** **L** La API solo vive en tu computadora. Faltan hosting con HTTPS, Azure SQL, almacenamiento en la nube, respaldos, monitoreo y `UseForwardedHeaders` | `api/Program.cs:226`, `api/Almacenamiento/AlmacenamientoLocal.cs` | **Crítica** | L | Azure App Service, Azure SQL y Blob Storage |
| T-04 | Privacidad | **[PLAY STORE]** **L** No hay política de privacidad ni formulario de seguridad de datos | No existe | **Crítica** | M | Publicarla en una URL y enlazarla desde Perfil |
| T-05 | Cuenta | **[PLAY STORE]** **L** No se puede eliminar la cuenta. Google lo exige dentro de la app y desde una página web | `api/Controllers/UsuariosController.cs:18` | **Crítica** | M | Anonimizar al usuario y conservar los saldos del grupo |
| T-06 | Contenido | **[PLAY STORE]** **L** Los usuarios ven contenido de otros (notas, nombres, fotos) y no hay forma de reportar ni bloquear | No existe | Alta | M | Botón "Reportar" y proceso de revisión |
| T-07 | Publicación | **[PLAY STORE]** **L** Las cuentas personales nuevas necesitan una prueba cerrada de unos 14 días con 12 personas | Play Console | Alta | M | Empezar a reunir participantes |
| T-08 | Permisos | **[PLAY STORE]** **L** Solo se eligen fotos, pero se pide permiso a la galería completa. El selector del sistema no lo necesita | `app/screens/trip/FormularioAportacionScreen.tsx` (`elegirFoto`) | Media | S | Quitar la solicitud y revisar los permisos del APK |
| T-09 | Paquete | **[PLAY STORE]** **L** `com.gogroup.app` no se puede cambiar después de publicar | `mobile/app.json:16` | Media | S | Confirmar que esté disponible |

## 5. Top 10: qué corregir primero

| # | Hallazgo | Para | Esf. |
|---|---|---|---|
| 1 | **Probar la app completa en un celular**, incluidos U-01, U-02 y U-03 | Feria | S |
| 2 | **R-01** Apagar `AUTO_CLOSE` y liberar memoria en la laptop | Feria | S |
| 3 | **E-01** Pagos duplicados | Feria | S |
| 4 | **E-02** Deudas de quien sale del viaje | Feria | M |
| 5 | **E-08** No ocultar datos cuando falla la red | Feria | S |
| 6 | **T-01** Ícono y splash propios | Feria y tienda | S |
| 7 | **E-04 y E-06** Fechas del viaje | Feria | S |
| 8 | **S-01 y S-02** Correo ajeno y límite de intentos | Tienda | S |
| 9 | **T-05, T-04 y F-03** Eliminar cuenta, privacidad y recuperar contraseña | Tienda | M |
| 10 | **T-03 y T-02** Backend en la nube y EAS | Tienda | L |

Los puntos 2, 3, 5, 6 y 7 son de esfuerzo S. Los de la tienda pueden esperar a después de la feria.

## 6. Mejoras opcionales para una app más sencilla

1. **Pestañas primero:** abrir el viaje directo en su contenido (U-04).
2. **"Hoy" en Inicio:** la siguiente actividad, cuánto debes y si hay pase de lista, sin entrar al viaje.
3. **Un solo lugar para el dinero:** juntar Gastos, Cuentas y Vaca en la pestaña "Dinero".
4. **Gasto en 5 segundos:** monto y concepto primero; quién pagó y entre quiénes, plegados con los valores habituales.
5. **Deshacer en lugar de confirmar:** hay 32 ventanas de alerta; varias pueden ser un aviso con "Deshacer".
6. **Invitar con un enlace o QR** que abra la app con el código escrito.
7. **Mandar el cobro por WhatsApp** desde "Jesús → Jose $350".
8. **Explicar "la vaca"** con una frase la primera vez.
9. **Botón "Agregar" siempre visible** en la pestaña activa.
10. **Entrar como invitado a un viaje de ejemplo:** útil en la feria, sin registrarse.
