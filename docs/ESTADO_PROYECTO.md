# Estado del Proyecto y Registro Maestro de Mejoras — Carpeta Académica

**Última actualización:** 14/12/2026 · **Rama de desarrollo:** `desarrollo-7b2` · **Rama pública:** `main` (`77fbc5e`)  
**Apps Script:** `v51` (desplegada y confirmada por el propietario; `CARPETA_PERF_TRACE = 0`)  
**Service Worker:** `v3.15` publicado en `main` (`77fbc5e`) y en `desarrollo-7b2`

## Registro Maestro de Mejoras y Pendientes

| ID | Mejora | Módulo | Prioridad | Estado | Evidencia / Commit |
|---|---|---|---|---|---|
| **M-01** | Evaluaciones Trimestrales (captura grupal, 3 mensajes, cierre, publicación, Portal Familiar v1) | Evaluaciones | Alta | **CERRADA OFICIALMENTE** | `bfd2d44`..`b667f4e`, `8aca77e` |
| **M-02** | Portal Familiar (cuenta técnica `FAM-TECH-001`, diseño adaptativo, caché RAM) | Portal Familiar | Alta | **CERRADA OFICIALMENTE** | `1de8a45`..`db44c9a`, `8aca77e` |
| **M-03** | Retiro de integración experimental de Supabase | Núcleo | Alta | **CERRADA OFICIALMENTE** | `88f3565`, `8f8e179` |
| **M-04** | Telemetría opt-in y memoria temporal por ejecución (`v48`) | Backend / Núcleo | Alta | **CERRADA OFICIALMENTE** | `82b521e`..`3c573a9` |
| **M-05** | Optimización de Evaluaciones Trimestrales (`v49`: `rawFilter`, `compact`, `includeHistory`, caché RAM) | Evaluaciones | Alta | **CERRADA OFICIALMENTE** | `91091f8`, `8aca77e` |
| **M-06** | Deduplicación de solicitudes en Directorio y Accesos (`E-03`) + SW `v3.5` | Directorio | Alta | **CERRADA OFICIALMENTE** | `ab8a8c0`, `5ae6412`, `fad81f7` |
| **M-07** | Indexación en memoria `directoryGetAdminData_` (`E-02A`) | Directorio | Baja | **APLAZADA** | Diagnóstico 9.2.E.5 (`~0.41 ms` para 35 alumnos) |
| **M-08** | Inclusión de `getDirectoryAdminData` en `__DB_REQ_CTX__` (`E-02B`) | Directorio | N/A | **DESCARTADA** | Diagnóstico 9.2.E.2 (sin lecturas repetidas) |
| **M-09** | Optimización de carga en Evaluaciones (`getTrimesterAttendanceGrid`, `Promise.allSettled`, TTL `180 s`, debounce `150 ms`) | Evaluaciones | Crítica | **IMPLEMENTADA LOCALMENTE** | `3935c48`, `c7cc2c8`, `a297961` |
| **M-10** | Optimización de Asistencia Mensual (`v50`: `AttendanceMonthly.gs` + `AttendanceLegacy.gs`) | Asistencia Mensual | Crítica | **LISTA PARA PUBLICACIÓN** | `scratch/v50_entregables/` (validada 9.2.F.4B) |
| **M-11** | Centro de Rendimiento y Mantenimiento (`perf-center.js`, menú Administración, SW `v3.9`) | Administración | Alta | **IMPLEMENTADA LOCALMENTE** | `b919258`, `a297961`, `348cbe9` |
| **M-12** | Pruebas funcionales `T01`–`T20` en producción y validación física `v3.9` | Evaluaciones / Admin | Alta | **EN VALIDACIÓN** | Pendiente de validación física en `https://127.0.0.1:5500/` |
| **M-13** | Optimización de Portal Familiar (`E-01` / `grades.gs`) | Portal Familiar | Media | **EN DESARROLLO** (suspendida temporalmente) | Diagnóstico 9.2.E.1 / 9.2.E.2 |
| **M-14** | Retiro de `InstalacionNumeroLista4a.gs` e `Index.html`/`Scripts.html`/`styles.html` (`9.2.G`) | Backend | Baja | **PROPUESTA** | `docs/INVENTARIO_TECNICO.md` |
| **M-15** | Número oficial de lista, búsqueda por número, cierre de actividades y entregas posteriores | Académico / Listas | Media | **PROPUESTA** | Seguimiento histórico |
| **M-16** | Disponibilidad futura multi-escuela | Arquitectura | Estratégica | **PROPUESTA** (sin iniciar) | Objetivo estratégico |
| **M-17** | **9.2.K — Gestión Multiciclo Escolar, Transición Anual y Archivo Histórico** (panel, asistente 5 pasos, respaldo JSON+manifiesto, archivo solo lectura, `v52` candidata, SW `v3.16`) | Arquitectura / Administración | Alta | **IMPLEMENTADA LOCALMENTE** | `js/vistas/ciclos-escolares.js`, `scratch/v52_entregables/` (14/12/2026) |
| **M-18** | **9.2.N — Optimización visual adaptable y aprovechamiento del espacio** (auditoría visual, CSS reutilizable, compactación escritorio, tableta, móvil, corrección visual de Gestión de ciclos escolares, modos de densidad) | Interfaz / Transversal | Alta | **PROPUESTA** (pendiente de inicio; política documental incorporada 15/12/2026) | `GEMINI.md` §09, `docs/PROTOCOLOS.md` (`REG-002`–`REG-009`) |

### Seguimiento complementario al 15/12/2026

M-17 conserva la referencia histórica a v3.16. La copia auditada informa SW local v3.22, Apps Script vigente v51 y candidata v52. No se verificó el despliegue.

- **9.2.K**. Pendientes de comprobación el guardado entre dispositivos, modalidades de escuela, importaciones y aceptación del asistente. Reproducir REG-002 a REG-009.
- **9.2.L**. **PRUEBA INTEGRAL ZIP + FALLO + REINTENTO + RESTAURACIÓN (`PASS`)**. `RESULTADO_92L_ZIP_FALLO` confirmó `2026-2027` en `Recuperación pendiente` y `2027-2028` inactivo; `RESULTADO_92L_ZIP_REINTENTO_RESTAURACION` devolvió `ok: true`, conservando un único ZIP original en Drive, restaurando `35` hojas académicas/asistencia y `7` de pagos, y dejando `2027-2028` como único ciclo activo en el libro de prueba. Cierre anual real mantenido **bloqueado** en producción; antes de habilitarlo desde el sitio falta completar la Etapa 10 (auditoría integral final) y validar el calendario real `2027–2028`.
- **9.2.M**. **VALIDADA EN ENTORNO AISLADO (8/8 CASOS PASS)**. Prueba aislada ejecutada con el manejador real `multicicloGetFamilyCycles_` en Apps Script y datos ficticios (`Prueba_92M_Aislada.gs`): familia autorizada, sin vínculo, vínculo revocado con cuenta activa, otra escuela, cuenta inactiva (bloqueo esperado), ciclo vigente, ciclo inexistente y cuenta técnica. `KLMN_HISTORY` permanece deshabilitado en producción; su activación queda como decisión aparte.
- **9.2.N**. **PUBLICADO EN GITHUB PAGES (`71de52d`) Y VALIDADO EN ANDROID**. Rediseño del Portal Familiar publicado en `main` (`71de52d`, `sw.js v3.28`) y validado físicamente en Android desde la URL pública (`https://polledonievesm.github.io/carpeta-academica-4a/?familia=acceso`). Pendientes de rendimiento: medición interna de Apps Script en entorno separado y precarga de semanas.

### Plan de Etapa 10 · Auditoría integral final (pendiente de ejecución)

- **Prueba de conexión aislada (`RESULTADO_SOLO_LECTURA_10`):** **PASS** (`mismoLibroAcadYAsist: true`, `libroPagosDistinto: true`).
- **Consulta privada desde pantalla aislada (`?vista=ciclos10`, `Solo yo`):** **PASS** (`Consultar servidor` mostró `Ciclo activo: 2026-2027`); pantalla temporal retirada y `/exec?vista=ciclos10` volvió a mostrar `Conexión activa`. Prueba desde `localhost` pendiente por `Solo yo`. Cierre anual mantenido **bloqueado** en producción.
- **Prueba de cierre anual desde la interfaz (`Administración → Gestión de ciclos escolares`) en entorno aislado con datos ficticios:**
  - **Antes de confirmar:** el maestro visualiza el resumen del ciclo `2026–2027`, la verificación del respaldo completo (`35` hojas académicas/asistencia + `7` pagos) y el cuadro de confirmación donde debe escribir exactamente `CERRAR 2026-2027`.
  - **Al completar el cierre:** `2026–2027` pasa a estado `Archivado` (solo lectura, con su respaldo único en Drive y manifiesto en `CiclosEscolares`) y `2027–2028` queda como único ciclo `Activo`.
- **Actualización 28/12/2026 (Gestión de ciclos escolares · `js/vistas/ciclos-escolares.js`):**
  - **Implementado:** Cierre de ciclo con confirmación y exigencia de respuesta `ok: true` del servidor antes de archivar (`closeCycle`, sin cambios falsos en la interfaz ante error); inicio de nuevo ciclo mediante el asistente de 5 pasos con persistencia en servidor (`startNewCycle` → `confirmStartNewCycle`); calendario escolar opcional (`Calendario pendiente` + `Agregar después` en `checks()` y `sourceCard()`); lista de alumnos opcional (`Inscribir después` / parcial); y consulta de archivo histórico en solo lectura (`viewArchive*`).
  - **Verificado:** `node --check js/vistas/ciclos-escolares.js` (`exit 0`), bloqueo en producción (`isIsolatedTestEnv() === false`), y aprobación del asistente con `calendarPending: true` y `studentMode: 'later'`.
  - **Pendiente de publicación:** Integración controlada en GitHub Pages (`main`) y verificación end-to-end con sesión autenticada en Apps Script cuando el propietario autorice publicar.
  - **Validación futura:** Prueba con el calendario oficial `2027–2028` cuando esté disponible (ya no es requisito bloqueante para finalizar el módulo).
  - **Recuperación ante interrupción:** si ocurre un fallo tras guardar `ARC_2026-2027`, el ciclo permanece en `Recuperación pendiente` con `2027–2028` inactivo, y el reintento reutiliza el mismo respaldo por ID sin duplicar archivos ni filas.
  - **Requisito previo al cierre real:** validar el calendario oficial `2027–2028` antes de desbloquear el cierre anual en producción.

### Fase 1 de 5 · Cierre escolar y respaldo integral (28/12/2026)
- **Implementado en `scratch/apps_script_vigente/Multiciclo.gs` (`SHA-256: ADBFA93770C2F6969E18904C993ECD98386107BC019F25BF3B3A541F512E2C8F`):**
  - Cierre independiente (`multicicloCloseCycle_`) con confirmación escrita `CERRAR <ciclo>`, respaldo ZIP integral obligatorio (`descargarRespaldoEscolar92L_()`), manifiesto compacto en `ARC_<ciclo>`, bloqueo de ciclo archivado y soporte para permanecer sin ciclo activo.
  - Protección de entorno aislado (`mcAssertTransitionEnabled_`) verificando `MULTICICLO_ALLOW_TRANSITION`, proyecto, libro académico y libro de pagos.
- **Pruebas locales (simuladas en Node `vm`):** `beforeCloseOk: true`, `afterCloseOk: true` (`2026-2027` archivado sin activar el siguiente ciclo).
- **Pendiente de verificación real en Google Sheets:** Sustituir `Multiciclo.gs` desde `Entrega_Definitiva_Ciclos.zip` en `«Proyecto sin título»` y actualizar `AttendanceLegacy.gs` (`doGet(e)` + `case 'activateSchoolCycle'`). Producción permanece bloqueada.

### Fase 5 · Integración final por ciclo y compuerta de calendario (29/12/2026)
- **Resultados previos confirmados en Google Sheets ficticios:** Fases 1, 2, 3, 4A y 4B aprobadas (`RESULTADO_FASE4_ESCRITURA`: `ok: true`, `tablasEscritasYReleidas: 13`, `escritoresNegocio: 5`, `pagoFicticioReleido: true`, `upsertSinDuplicados: true`, `pruebaLimpia: true`, `cierreBloqueado: true`).
- **Implementación local completada (sin publicar en `main` ni modificar producción):**
  - **Apps Script (`scratch/apps_script_vigente/Multiciclo.gs` y `AttendanceLegacy.gs`):** Se conservó íntegro el prefijo de Fase 4B (`56/56` pruebas de regresión preservadas) y se integró el enrutador dinámico por ciclo (`mcF5_WithActiveCycleScope_`, `mcF5_CreateCycleBookFacade_`, `mcF5_GetModuleStatus_`) con compuerta de calendario (`MC_F5_CALENDAR_ACTIONS_`), enrutando los 11 módulos al ámbito `C2027-2028__*` en el proyecto aislado y dejando producción (`2026-2027`) intacta. `MULTICICLO_ALLOW_TRANSITION` permanece en `disabled`.
  - **Frontend (`js/vistas/ciclos-escolares.js` y `js/core/calendar-config.js`):** Se integró la versión Fase 3 de `ciclos-escolares.js` (visor histórico `K52.ARCHIVE.2` y estado de ciclo activo sin mezclar calendario anterior) y se añadió `setActiveCycleContext` / `isCalendarPending` en `calendar-config.js` para mostrar «Calendario pendiente · Agregar después» sin copiar fechas de `2026-2027`.
- **Verificación local (Node VM — no sustituye comprobación real en Google Sheets / navegador):**
  - `node --check` en `ciclos-escolares.js`, `calendar-config.js` y `sw.js` → `exit 0`.
  - `verificar_cliente_vm.cjs` → `7/7 PASS`.
  - Suite Fase 5 en Node VM → `ok: true` (`allCalBlocked: true`, `routedAcad: C2027-2028__Alumnos`, `routedPay: C2027-2028__Eventos`, `prodSheet: Alumnos`, `closeBlocked: true`, `actBlocked: true`, `calPendingClean: true`, `prodCalOk: true`).
- **Pendiente para cerrar Fase 5 al 100%:** Instalar `1_APPS_SCRIPT/Multiciclo.gs` y `1_APPS_SCRIPT/AttendanceLegacy.gs` de `Carpeta_Academica_Fase5_Integracion.zip` en `«Proyecto sin título»`, validar el recorrido real en navegador (PC/tableta/móvil) y autorizar publicación en `main` (con `sw.js` actualizado y excluyendo `config.js`).

### Fase 5 · Corrección integral tras auditoría independiente (29/12/2026)
- **Los 9 hallazgos de la auditoría independiente quedaron corregidos y verificados:**
  1. `mcF5_ResolveActiveCycleScope_` y `mcF5_WithActiveCycleScope_` en modo **fail-closed** dentro del proyecto aislado (nunca caen al ciclo `2026-2027` ante ausencia de ciclo activo, libro distinto o estado inconsistente).
  2. Validación de **IDs exactos** de proyecto (`1L8DB0bHtn_...`), libro académico/asistencia (`1vtzf9iVneJK...`) y libro de pagos (`1QgP5ifi_lSu...`) además de sus prefijos de nombre.
  3. Fachada estricta (`mcF5_CreateCycleBookFacade_` + `mcF5_WrapCycleSheet_`) que bloquea `CiclosEscolares`, `getParent()`, `insertSheet()`, `deleteSheet()` y `getSheets()`.
  4. Compuerta de calendario pendiente completa (`MC_F5_CALENDAR_ACTIONS_`), bloqueando `saveManualGrades`, `saveGradeWeights`, `saveWeeklyReportState`, `getGradesInitialData`, `getFamilyEvaluationsPortalData`, `getFamilyAcademicData` y todas las rutas fechadas mientras `calendarPending === true`.
  5. `addStudents_` y `setStudentsActive_` en `AttendanceLegacy.gs` actualizados para leer encabezados dinámicos de 19 columnas (`DB.Alumnos`), usar IDs canónicos `ALU-...`, actualizar `activo` preservando `apellidoPaterno`, y no reconstruir pestañas `Agosto 2026` en ciclos nuevos.
  6. Sincronización automática del padrón (`mcF5_SyncCycleRoster_`) hacia `C2027-2028__Alumnos` (académico y pagos) y `ACT_2027-2028`, con `mcF5_GetState_` reflejando siempre el padrón vivo (no `initialRoster` obsoleto).
  7. `calendar-config.js`: `setActiveCycleContext(null)` establece estado «Sin ciclo escolar activo» (`noActiveCycle: true`, `calendarPending: true`) sin recuperar `2026-2027`.
  8. `calendar-config.js` y `ciclos-escolares.js` interpretan la estructura real del servidor (`calendar.terms` y `calendar.events`) y admiten la transición `calendarPending: false, operationalReady: true` al completar el calendario.
  9. Ruta autenticada `updateActiveSchoolCycle` (`mcF5_UpdateActiveAndSync_`) que aplica `mcF3_UpdateActive_` y sincroniza alumnos (`C2027-2028__Alumnos` académico y pagos) y calendario (`C2027-2028__Configuración`, `C2027-2028__Calendario`, `C2027-2028__PeriodosEvaluacion`), más `obtenerPeriodosReporte_` / `resolverPeriodo_` dinámicos.
- **Pruebas ejecutadas (locales — pendientes de comprobación real en Google Sheets mediante `ejecutarFase5Verificacion`):**
  - Integridad de prefijo Fase 4B en `Multiciclo.gs`: `prefixIntact=True` (56/56 pruebas de Fases 1–4B preservadas).
  - `verificar_fase5.cjs` (sobre `Database.gs`, `Api.gs`, `AttendanceLegacy.gs`, `Multiciclo.gs`, `calendar-config.js` y `ciclos-escolares.js` reales): **12/12 PASS** (incluyendo ejecución completa y reversión exacta de `ejecutarFase5Verificacion()` y pruebas del despachador real `doPost`).
  - `verificar_cliente_vm.cjs` sobre `js/vistas/ciclos-escolares.js` del repositorio: **7/7 PASS**.
  - Chrome Headless CDP sobre `https://127.0.0.1:5500/` (`1920×1080`, `1366×768`, `768×1024`, `390×844`): **PASS** (`0` excepciones JS, `0` desbordamientos horizontales, `CalendarConfig` y `SchoolCycles` verificados).
- **Paquete definitivo:** `scratch/apps_script_vigente/Carpeta_Academica_Fase5_Integracion_Definitiva.zip`. Sin publicar en `main` ni modificar producción (`MULTICICLO_ALLOW_TRANSITION = disabled`, `config.js` sin cambios).

### Fase 5 · Endurecimiento atómico, inyección de fallos y conexión frontend `updateActiveSchoolCycle` (29/12/2026)
- **Correcciones aplicadas sobre el paquete `Carpeta_Academica_Fase5_Integracion_Definitiva.zip`:**
  1. **Guardado de calendario y padrón en dos fases (`mcF5_UpdateActiveAndSync_`):** Pre-valida todas las pestañas obligatorias (`Configuracion`, `Configuración`, `Calendario`, `PeriodosEvaluacion`, `Alumnos` académico y pagos), escribe y verifica por relectura todas las hojas operativas **antes** de confirmar `ACT_2027-2028`, y revierte automáticamente ante cualquier fallo parcial manteniendo cerrada la compuerta del calendario.
  2. **Fachada de rangos blindada (`mcF5_WrapCycleRange_` + `mcF5_WrapCycleSheet_`):** `range.getSheet().getParent()` y `getDataRange().getSheet().getParent()` están bloqueados tanto en académico como en pagos.
  3. **Interfaz habitual conectada a `updateActiveSchoolCycle` (`js/vistas/ciclos-escolares.js`):** Botones `Agregar calendario` / `Actualizar calendario` y `Agregar alumnos` reutilizando el asistente existente (PDF/imagen OCR o captura manual), conservando el borrador y el mismo `operationId` ante errores y sincronizando `CarpetaCalendarConfig` solo tras `ok === true`.
  4. **Limpieza quirúrgica segura en `ejecutarFase5Verificacion()`:** Sin `clearContents()` sobre hojas completas ni escritura en filas históricas (`ARC_2026-2027`, `ACT_2026-2027`), diario de recuperación `F5_VERIFY_RECOVERY_JOURNAL`, preservación de `actualizadoEn` en filas previas de pagos, eliminación de tautologías (`|| true`) y emisión de `RESULTADO_FASE5_VERIFICACION` con `ok: true` únicamente tras confirmar la limpieza.
- **Evidencia local (pendiente de ejecución real en Google Sheets vía `ejecutarFase5Verificacion`):**
  - `prefixIntact=True` (Fases 1–4B intactas).
  - `verificar_fase5.cjs` (100% `async/await`, incluye inyección de fallos de pestaña ausente y fallo a mitad de escritura con reversión y reintento idempotente, flujo interactivo real de `ciclos-escolares.js`, `forbidClearContents`, y `doPost`): **10/10 PASS**.
  - `verificar_cliente_vm.cjs` sobre `js/vistas/ciclos-escolares.js` del repositorio: **7/7 PASS**.
  - Chrome Headless CDP (`1920×1080`, `1366×768`, `768×1024`, `390×844`): **PASS** (`0` excepciones JS, `0` desbordamientos).
- **Estado:** Producción intacta (`MULTICICLO_ALLOW_TRANSITION = disabled`, `config.js` sin cambios, sin publicar en `main`).

### Fase 5 · Comprobación real en Google Apps Script y Google Sheets — PASS (29/12/2026)
- **Evidencia real en `«Proyecto sin título»` (`ejecutarFase5Verificacion`, `Multiciclo.gs` SHA-256 `3DA27E71...`, `AttendanceLegacy.gs` SHA-256 `32CBEF2C...`):**
  - `RESULTADO_FASE5_VERIFICACION`: `{"ok":true,"limpiezaQuirurgicaVerificada":true,"historicoYOrigenIntactos":true,"cicloActivo":"2027-2028","fachadaYRangosBlindados":true,"compuertaCalendarioCompleta":true,"bajaPreservaApellidoPaterno":true,"padronSincronizadoPagosYEstado":true,"calendarioDosFasesHabilitaModulos":true,"cierreBloqueado":true}`
- **Ajuste confirmado en servidor real:** `mcF5_WithActiveCycleScope_` aplica respaldo `LockService.getDocumentLock() || LockService.getScriptLock()` para proyectos independientes y `mcF5_WriteDataRowsVerified_` preserva formatos texto/fecha (`setNumberFormats`) antes de `setValues`.
- **Estado de publicación:** Todos los controles de Fase 5 están verificados en local (Node VM + Chrome Headless CDP) y en el proyecto aislado de Google Sheets (`«Proyecto sin título»`). Producción permanece intacta (`2026-2027` activo, `MULTICICLO_ALLOW_TRANSITION = disabled`, `config.js` sin cambios). Publicado en `main` (`df91645` `sw.js v3.30` y `4826f6e` `sw.js v3.31` con vista `Gestión de ciclos escolares` visible y confirmada por el propietario).

### Bloque A · Botón de cierre anual con confirmación escrita, logotipo escolar opcional y libros limpios por ciclo (29/12/2026)
- **Implementado localmente (sin publicar en `main` ni modificar producción):**
  1. **Botón «Cerrar ciclo escolar» con confirmación escrita (`js/vistas/ciclos-escolares.js`, `css/ciclos-52.css`):** Siempre visible en **Administración → Gestión de ciclos escolares**; abre un diálogo claro que explica el respaldo ZIP, el archivado en solo lectura, el cierre independiente y exige escribir exactamente `CERRAR <ciclo>` para habilitar la confirmación. Ante servidor protegido (`MULTICICLO_ALLOW_TRANSITION = disabled`), muestra un aviso honesto sin alterar el estado del ciclo vigente. Incluye flujo `Iniciar nuevo ciclo escolar` (`INICIAR <ciclo>`) con `bookPerCycle: true` cuando no hay ciclo activo.
  2. **Logotipo opcional de la escuela (`js/core/calendar-config.js`, `js/core/auth-boot.js`, `js/vistas/ciclos-escolares.js`, `js/vistas/familias.js`, `js/vistas/evaluaciones-trimestrales.js`, `js/vistas/expediente.js`, `js/vistas/calificaciones.js`, `js/vistas/academico.js`, `academic-v2.js`, `enhancements.js`, `enrollment.js`, `Multiciclo.gs`, `AttendanceLegacy.gs`):** Almacenado privado en Google Drive (`PNG/JPG/WebP ≤ 500 KB` con validación de firma binaria/magic bytes) y referenciado por ID en `Configuracion`. Visible en encabezado docente, Portal Familiar y todos los reportes PDF/impresión cuando está cargado; **en blanco sin marcos ni recuadros vacíos** cuando no existe o se retira. Gestión disponible en **Administración → Configuración** y en el **Paso 1** del asistente de ciclos.
  3. **Motor de apertura con par limpio de Google Sheets por ciclo (`scratch/apps_script_vigente/Multiciclo.gs`, `AttendanceLegacy.gs`):** `mcBookCycle_CreateCleanPair_` y `mcBookCycle_ActivateNewPair_` crean carpeta privada en Drive con dos libros limpios (`43` pestañas académicas + `CiclosEscolares` y `7` de pagos), copiando únicamente el hash SHA-256 docente (sin texto plano), `controlPagosSpreadsheetId`, configuración institucional, logotipo opcional y catálogos autorizados; cero arrastre de alumnos/asistencia/calificaciones/pagos/fechas previas; reversión atómica ante fallos intermedios; y prueba reversible `ejecutarPruebaBloqueA()`.
- **Evidencia local ejecutada (sin modificar producción):**
  - Integridad del prefijo aprobado Fases 1–4B en `Multiciclo.gs`: `PASS`.
  - Sintaxis (`node --check` en los 11 `.js` + `vm.Script` en los 2 `.gs`): `PASS`.
  - Regresión `verificar_fase5.cjs`: **10/10 PASS**.
  - Regresión `verificar_cliente_vm.cjs` sobre `js/vistas/ciclos-escolares.js` del repositorio: **7/7 PASS**.
  - Suite funcional y de inyección de fallos `verificar_bloqueA.cjs` (incluye `ejecutarPruebaBloqueA()`, magic bytes con bytes con signo, rutas `doPost` con permisos docente/familia/anónimo, creación de 50 hojas, reversión ante fallo intermedio y controlador frontend): **8/8 PASS**.
  - Chrome Headless CDP multidispositivo (`1920×1080`, `1366×768`, `768×1024`, `390×844` en `https://127.0.0.1:5500/`): **PASS DINÁMICO CON DATOS SINTÉTICOS** (`0` excepciones JS, `0` desbordamientos horizontales, botones táctiles ≥ `44 px` en tableta/móvil, 7 capturas PNG con SHA-256 únicos inspeccionadas visualmente).
- **Paquete Apps Script verificado (`scratch/apps_script_vigente/Carpeta_Academica_BloqueA.zip`):**
  - `ZIP SHA-256`: `596B895DA74CA3B69F1A6ABFE1AB1A7BE3FE2FFA7C92ED194C58A6A68EAC8364`
  - `Multiciclo.gs`: `965D906DB621BEFBCA76500671AB6E7B1326A9B1EBFC05638D22C6CE65283C97` (`ZIP_MATCH=True`)
  - `AttendanceLegacy.gs`: `E531FAE14F80EE90E458FC855F8BD35660F811CF9D82544C62C6A4E2876F7B3D` (`ZIP_MATCH=True`)
- **Publicado en `main` (GitHub Pages):** Commit `1f3745d` (`sw.js v3.32`, despliegue `#52648848841` → `completed · success`, live verificado: `sw v3.32=true`, `openCloseCycleDialog52=true`, `CarpetaSchoolLogo=true`, `config.js` de producción intacto).

### Bloque B · Primer acceso obligatorio del Portal Familiar, directorio escolar y continuidad de alumnos (29/12/2026)
- **Implementado y publicado en `main` (GitHub Pages, `sw.js v3.33`; producción intacta):**
  1. **Primer acceso obligatorio (solo la primera vez) + distinción Nuevos vs Antiguos (`scratch/apps_script_vigente/DirectoryFamily.gs`, `js/vistas/familias.js`, `enhancements.js`):**
     - `directoryFamilyLogin_` ya no borra `debeCambiarPassword` al iniciar sesión; `directoryOnboardingState_` distingue `first_access` (alumno nuevo: cambio obligatorio de contraseña temporal + llenado de directorio, correo opcional) de `confirm_data` (alumno antiguo continuando en un ciclo nuevo: conserva su contraseña actual y solo confirma o actualiza sus datos familiares) y deja pasar directo al portal una vez confirmado.
     - La cuenta técnica `FAM-TECH-001` (`revisor.tecnico`) permanece exenta y sin bloqueos.
     - `enhancements.js` (`loadFamilyProfile`) sincroniza el logotipo escolar del Portal Familiar y respeta el bloqueo obligatorio hacia `#familyOnboardingPanel`.
  2. **Opción «Sin contacto adicional», prevención de duplicados y aviso de datos pendientes (`DirectoryFamily.gs`, `js/vistas/familias.js`, `css/familias.css`):**
     - Control táctil **«No cuento con otra persona de contacto / No tengo más información»** guardado sin alterar columnas de Google Sheets (`DirectorioContactos`: `parentesco = 'SIN_CONTACTO_ADICIONAL'`, `nombres = 'Confirmado por la familia: sin contacto adicional'`).
     - Aviso previo antes de guardar ante posibles duplicados del tutor principal en contactos o campos pendientes (con botones «Regresar y completar» y «Aceptar y guardar así»).
     - El Directorio escolar del maestro (tarjeta, modal «Ver información», reporte e impresión) y la pestaña Familia muestran **«Confirmado por la familia: sin contacto adicional»** y marcan la ficha como **Completa** sin duplicados.
  3. **Credenciales solo para alumnos nuevos y continuidad en libro nuevo por ciclo (`DirectoryFamily.gs`, `AttendanceLegacy.gs`, `Multiciclo.gs`):**
     - `directoryGenerateCredentialsBatch_(studentIds, { onlyMissing: true })` crea credenciales temporales únicamente a los alumnos sin cuenta, conservando intactas las cuentas existentes.
     - `mcBookCycle_CreateCleanPair_` traslada al libro del ciclo nuevo únicamente las cuentas activas y directorios de los alumnos antiguos expresamente seleccionados en la misma escuela (con `debeCambiarPassword: false` y `datosConfirmadosEn: ''`), dejando sin cuenta a los alumnos nuevos.
- **Evidencia local verificada:**
  - Sintaxis (`node --check` en `familias.js` y `enhancements.js` + `vm.Script` en `DirectoryFamily.gs`, `Multiciclo.gs`, `AttendanceLegacy.gs`): `PASS`.
  - Regresiones completas: `verificar_fase5.cjs` (**10/10 PASS**), `verificar_bloqueA.cjs` (**8/8 PASS**, prefijo Fases 1–4B intacto y `verificar_cliente_vm.cjs` **7/7 PASS**).
  - Suite funcional Bloque B (`verificar_bloqueB.cjs`): **6/6 PASS**.
  - Chrome Headless CDP multidispositivo (`1366×768`, `768×1024`, `390×844` en `https://127.0.0.1:5500/`): **PASS DINÁMICO CON DATOS SINTÉTICOS** (`0` excepciones JS, `0` desbordamientos horizontales, botones ≥ `44 px` en móvil, 5 capturas PNG SHA-256 únicas inspeccionadas visualmente).
- **Paquete unificado Apps Script (Bloques A y B):** `scratch/apps_script_vigente/Carpeta_Academica_Bloques_A_y_B.zip` (`Multiciclo.gs`, `AttendanceLegacy.gs`, `DirectoryFamily.gs` con SHA-256 verificados tras extracción).
- **Estado de publicación:** Frontend del Bloque B publicado en `main` (`sw.js v3.33`); pendiente sustituir los 3 archivos de Apps Script en el servidor desde el ZIP unificado. Producción permanece intacta (`2026-2027` activo, `MULTICICLO_ALLOW_TRANSITION = disabled`).
