# INVENTARIO TÉCNICO MAESTRO — CARPETA ACADÉMICA

**Fecha de generación:** 07/12/2026 (Etapa 9.2.A) · **Última actualización:** 13/12/2026 (Etapa 9.2.D cerrada oficialmente — `v49` desplegada y validada + GitHub Pages `8aca77e` / SW `v3.4`: T1 `9.112 → 5.0162 s`, T2 `4.938 → 4.0864 s`, caché RAM `105.2 ms` `0 RPC`; informe `docs/etapa_9_2_d_comparativo_v48_v49.md`; modificación exclusivamente documental)  
**Rama de referencia:** `desarrollo-7b2` · **Apps Script desplegado vigente:** `v49` (`CARPETA_PERF_TRACE = 0`; sustituye a `v48` del 12/12/2026) · **Respaldos:** `v47` en `scratch/v47_entregables/`, `v48` en `scratch/v48_entregables/`, `v49` en `scratch/v49_entregables/` (`Database.gs` con `rawFilter`, `EvaluacionesTrimestrales.gs` con `compact: true` e `includeHistory: false`). Las filas de la tabla 1 que dicen «Activo en v47» corresponden a la última intervención por archivo; `Database.gs`, `Api.gs`, `EvaluacionesTrimestrales`, `DirectoryFamily.gs` y `AcademicV2.gs` incorporan los cambios de `v48`, y `Database.gs` + `EvaluacionesTrimestrales` incorporan `v49`.  
**Regla de uso obligatorio (GEMINI.md §13.3):** Antes de crear cualquier función nueva, consultar este inventario para reutilizar implementaciones existentes y evitar duplicidades.  
**Regla de mantenimiento:** Regenerable de forma automatizada mediante herramienta local (`scratch/analyze_etapa92a.js` + `scratch/generate_inventory_doc.js`). **100% libre de datos personales, credenciales o tokens.**

---

## 1. Inventario Maestro de Archivos — Backend Apps Script (18 archivos analizados)

> **Ubicación de originales exportados:** almacenamiento local privado del propietario fuera del repositorio Git y bloqueado del servidor local.

| Archivo técnico | Título descriptivo | KB | Líneas | Funcs | Dependencias principales | Estado actual | Riesgo modif. | Necesidad opt. | Documentación |
|---|---|---:|---:|---:|---|---|---|---|---|
| `AcademicV2.gs` | Servicios académicos V2 (observaciones, reportes semanales, duplicados y locks) | 22.7 | 389 | 21 | Api.gs, AttendanceLegacy.gs, Database.gs, Instruments.gs, grades.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Medio | Media | Sin encabezado estándar |
| `Api.gs` | Lógica académica principal, bootstrap, alumnos, proyectos, puentes Evaluaciones y puente telemetría opt-in | 119.6 | 2467 | 53 | AcademicV2.gs, AttendanceLegacy.gs, Database.gs, EvaluacionesTrimestrales.txt, Instruments.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Alto | Alta (bootstrap/saveClassRecord) | Documentado (JSDoc) |
| `AttendanceLegacy.gs` | Enrutador HTTP doPost (con integración opt-in v47), autenticación docente y pase de lista diario legacy | 91.1 | 1985 | 69 | AcademicV2.gs, Api.gs, AttendanceMonthly.gs, DailyReport.gs, DirectoryFamily.gs, Enrollment.gs, Instruments.gs, PaymentsIntegration.gs, grades.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Alto | Alta (saveAttendance/reconstruirResumenes) | Parcial |
| `AttendanceMonthly.gs` | Pase de lista mensual, guardado por mes y reportes grupales | 56.4 | 1405 | 12 | AttendanceLegacy.gs, Database.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Alto | **Crítica** (`13.40 s` med; bucle 31×N en `attendanceMonthlyComputeDateVersion_`) | Parcial |
| `codigo.gs` | Punto de entrada doGet, menú de Google Sheets (onOpen) e info de conexión | 1.1 | 30 | 3 | AttendanceLegacy.gs | **Activo** | Bajo | Baja | Sin encabezado estándar |
| `Database.gs` | Núcleo de esquemas relacionales (38 tablas), primitivas CRUD y motor opt-in de telemetría | 74.7 | 1482 | 37 | AcademicV2.gs, AttendanceLegacy.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Crítico | **Crítica — Etapa 9.2.C** (reutilización de `readRows_` por ejecución: ahorra 4 lect. T1, 3 T2, 1 Eval/PDF fam.) | Documentado (JSDoc) |
| `DailyReport.gs` | Consultas de actividades diarias y reporte académico diario | 5.5 | 137 | 7 | Api.gs, AttendanceLegacy.gs, Database.gs | **Activo** | Medio | Media | Sin encabezado estándar |
| `DirectoryFamily.gs` | Directorio familiar, cuentas, sesiones (promoción técnica v47) y endpoints del Portal Familiar | 109.3 | 2295 | 81 | Api.gs, AttendanceLegacy.gs, Database.gs, Enrollment.gs, grades.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Crítico | Alta (directoryFindStudent/replaceObjects) | Parcial |
| `Enrollment.gs` | Módulo de inscripciones y reinscripciones en línea (cuentas, borradores, fotos Drive) | 26.5 | 365 | 34 | Api.gs, Database.gs, DirectoryFamily.gs | **Activo** | Medio | Media (26 readRows_) | Sin encabezado estándar |
| `EvaluacionesTrimestrales.txt` | Motor de Evaluaciones Trimestrales (captura, cierre, publicación, Portal Familiar y lock v47) | 317.6 | 6894 | 55 | AttendanceLegacy.gs, Database.gs, DirectoryFamily.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Crítico | **Crítica** (Línea base `v47`: T1 `8.34 s` / `12` lect. / `349 KB`; `EvalVersiones` 4×, `EvalConfig` 2×, `CuentasFamilia` 2×) | Documentado (JSDoc) |
| `grades.gs` | Calificaciones continuas, reportes semanales y seguimiento académico familiar | 40.2 | 540 | 25 | AcademicV2.gs, Api.gs, AttendanceLegacy.gs, Database.gs, Instruments.gs | **Activo** | Alto | Crítica (gradesEnsure/provisionales descartados) | Sin encabezado estándar |
| `InstalacionNumeroLista4a.gs` | Instalador administrativo único de asignación inicial de números de lista (4.º A) | 5.8 | 222 | 3 | Database.gs | **Instalador cumplido / 0 refs, 0 menús, 0 triggers / Retiro diferido a intervención independiente** | Bajo (0 refs) | Retiro prioritario por privacidad (PII) | Sin encabezado estándar |
| `Instruments.gs` | Catálogo, evaluación y cálculo de instrumentos de evaluación (cotejo/escalas) | 11.3 | 206 | 12 | Database.gs | **Activo** | Medio | Baja-Media | Sin encabezado estándar |
| `PaymentsIntegration.gs` | Integración de control de pagos escolares, abonos, cortes y movimientos | 25.3 | 484 | 23 | AcademicV2.gs, Api.gs, Database.gs | **Activo en v47 (08/12/2026, telemetría opt-in desactivada)** | Medio | Media (7 locks / 6 appendRow) | Sin encabezado estándar |
| `Index.html` | Interfaz HTML embebida histórica (pre-GitHub Pages, google.script.run) | 13.3 | 150 | 0 | Ninguna directa | **Sin uso activo confirmado / Candidato a eliminación (pendiente autorización)** | Bajo (0 refs) | N/A (retiro en 9.2.G) | N/A |
| `Scripts.html` | JavaScript cliente histórico de Index.html (pre-GitHub Pages) | 17.7 | 110 | 0 | Ninguna directa | **Sin uso activo confirmado / Candidato a eliminación (pendiente autorización)** | Bajo (0 refs) | N/A (retiro en 9.2.G) | N/A |
| `styles.html` | CSS histórico de Index.html (pre-GitHub Pages) | 10.2 | 12 | 0 | Ninguna directa | **Sin uso activo confirmado / Candidato a eliminación (pendiente autorización)** | Bajo (0 refs) | N/A (retiro en 9.2.G) | N/A |
| `appsscript.json` | Manifiesto de proyecto Google Apps Script (recuperado del editor el 07/12/2026) | 0.2 | 11 | 0 | Ninguna directa | **Activo (verificación contra snapshot v46 pendiente en panel de despliegues)** | Medio | N/A | Documentado externamente |

### Documentación externa de `appsscript.json` (JSON sin comentarios)
- **Contenido confirmado del editor (07/12/2026, sin modificar valores):**
  - `timeZone`: `"America/Cancun"` (coherente con las reglas horarias del sistema).
  - `runtimeVersion`: `"V8"` (motor JavaScript moderno de Apps Script).
  - `exceptionLogging`: `"STACKDRIVER"` (registro centralizado de excepciones en Cloud Logging).
  - `dependencies`: `{}` (sin bibliotecas externas declaradas).
  - `oauthScopes`: **ausente / no declarados explícitamente** (Apps Script infiere automáticamente los permisos OAuth según los servicios invocados; su restricción explícita por mínimo privilegio queda reservada a revisión posterior sin alterar v46).
  - `webapp.executeAs`: `"USER_DEPLOYING"` (ejecuta bajo la identidad del responsable del despliegue).
  - `webapp.access`: `"ANYONE_ANONYMOUS"` (permite recibir solicitudes HTTP desde GitHub Pages sin exigir sesión Google al usuario final).
- **Distinción Editor vs v46:** los valores anteriores corresponden al manifiesto actual del editor confirmado por el propietario; su coincidencia exacta con la instantánea inmutable `v46` requiere comprobación visual en *Implementar → Administrar implementaciones*.
- **Control de acceso obligatorio bajo `ANYONE_ANONYMOUS`:** dado que la capa HTTP acepta peticiones anónimas, toda operación privada depende estrictamente de la autenticación propia del servidor:
  - **Rutas docentes (~77 acciones en `AttendanceLegacy.gs:ejecutarAccionApi_`):** protegidas obligatoriamente por `validarSesion_(sessionToken)`.
  - **Rutas familiares de Evaluaciones (3 acciones en `ejecutarAccionEvaluacionesFamilia_`):** protegidas por `evalValidateFamilySession_(token)` (delegado en `directoryValidateFamilySession_`).
  - **Rutas familiares del directorio (`DirectoryFamily.gs:ejecutarAccionDirectorioPublica_`):** protegidas por `directoryValidateFamilySession_` (`getFamilyProfile`, `saveFamilyProfile`, `getFamilyPortalData`, `getFamilyPortalInitialData`, `getFamilyAcademicData`, `getFamilyAcademicPeriodData`, `completeFamilyOnboarding`, `saveFamilyAccountSettings`).
  - **Rutas de inscripciones autenticadas (`Enrollment.gs`):** protegidas por `enrollmentSession_` (`getEnrollmentDraft`, `checkEnrollmentCurp`, `saveEnrollmentDraft`, `uploadEnrollmentPhoto`, `getEnrollmentPhoto`, `submitEnrollment`).
  - **Únicas rutas públicas sin sesión previa:** `login`, `familyLogin`, `enrollmentLogin`, `createEnrollmentAccount`, validación de enlaces/invitaciones/resets (`validateFamilyInvitation`, `registerFamilyAccount`, `requestFamilyPasswordReset`, `validateFamilyReset`, `resetFamilyPassword`, `validateGroupInvitation`, `searchGroupStudents`, `registerGroupFamilyAccount`, `validateEnrollmentLink`) y `doGet` (solo página estática informativa *"Conexión activa"*).

---

## 2. Inventario Maestro de Archivos — Frontend SPA (GitHub Pages)

| Archivo técnico | Título descriptivo | KB | Módulos / Responsabilidad | Estado actual | Riesgo modif. | Necesidad opt. |
|---|---|---:|---|---|---|---|
| `index.html` | Documento SPA principal (docente, inscripciones y Portal Familiar) | 274.8 | Estructura HTML unificada (~3,730 nodos DOM) | **Activo** (Núcleo protegido) | Crítico | **Crítica** (carga monolítica y CDNs) |
| `config.js` | Configuración de endpoint Web App Apps Script | 0.3 | URL `/exec` | **Activo** | Alto | Baja |
| `sw.js` | Service Worker PWA y caché offline (`carpeta-academica-v3.3`, sin Supabase) | 2.9 | Interceptación GET / caché estática | **Activo** | Medio | **Alta** (Network-First + lista incompleta) |
| `js/core/state-api.js` | Estado global, seguridad de sesiones, transporte RPC y ganchos opt-in 9.2.B.1 | 57.4 | `apiRequest`, `server`, `familyServer`, `sessionGeneration` | **Activo** (Núcleo protegido) | Crítico | **Alta** (iframe POST) |
| `js/core/perf-telemetry.js` | Observabilidad y telemetría opt-in en RAM (Etapa 9.2.B.1, desactivada por defecto, carga condicional) | 28.0 | `carpetaPerf` (ring buffer, allowlists, exportación sanitizada) | **Activo opt-in (desactivado por defecto)** | Bajo | Baja (carga diferida) |
| `js/core/navigation.js` | Enrutador SPA, barra lateral y despachador `window.actions` | 33.2 | `bindUI`, `showView`, acciones globales | **Activo** (Núcleo protegido) | Crítico | Media (listener duplicado + TTL vistas) |
| `js/core/auth-boot.js` | Autenticación docente, arranque `loadApp` y cierre de sesión | 15.0 | `login`, `logout`, `loadApp` | **Activo** | Alto | Baja |
| `js/core/utils.js` | Utilidades compartidas, borradores aislados por usuario y sanitización | 32.4 | Fechas, escapeHtml, `DRAFT_KEYS` | **Activo** | Medio | Baja |
| `js/core/bancos-loader.js` | Cargador diferido de bancos pedagógicos (3.51 MB) | 1.6 | Inyección de `banco-pda/matematicas/conducta.js` | **Activo** | Bajo | **Crítica** (precarga en Portal Familiar y 4G) |
| `js/core/backup.js` | Respaldo y restauración local JSON del grupo | 3.4 | Exportación/importación grupal | **Activo** | Bajo | Baja |
| `js/core/pwa-manager.js` | Registro de Service Worker y aviso de instalación PWA | 3.0 | Ciclo de vida PWA | **Activo** | Bajo | Baja |
| `js/core/supabase-client.js` | Conector experimental a Supabase PostgreSQL | — | Retirado en desarrollo (`88f3565`) y producción (`main`: `8f8e179`) el 07/12/2026; HTTP `404` verificado en GitHub Pages | **Retirado en desarrollo y producción (proyecto externo pendiente de eliminación por el propietario)** | Bajo | Completado en código |
| `js/vistas/evaluaciones-trimestrales.js` | Módulo docente Evaluaciones Trimestrales (5 pestañas) | 795.2 | Captura, criterios, desempeño, mensajes, publicación | **Activo** | Alto | **Alta** (peso 795 KB cargado también en familias) |
| `js/vistas/familias.js` | Directorio, accesos familiares y Portal Familiar completo (5 pestañas + PDF) | 410.6 | Gestión docente familiar + Portal Familiar + `familyRuntime` | **Activo** | Alto | Media (ya optimizado 8.4.E/8.4.F; dividir carga por rol) |
| `js/vistas/registro-diario.js` | Registro diario de clases y evaluación formativa | 186.4 | Clases, actividades y evaluación por alumno | **Activo** | Alto | Media |
| `js/vistas/asistencia.js` | Pase de lista diario, mensual y reportes de asistencia | 140.9 | Asistencia diaria/mensual/ciclo | **Activo** | Alto | Media |
| `js/vistas/expediente.js` | Expediente integral del alumno | 120.1 | Consulta consolidada del alumno | **Activo** | Medio | Baja-Media |
| `js/vistas/importar-alumnos.js` | Importador masivo de padrón (PDF/OCR) | 23.4 | Consume `pdf.min.js` y `tesseract.min.js` | **Activo** | Bajo | Alta (cargar CDNs solo aquí) |
| `js/vistas/dashboard.js` | Panel principal docente | 13.1 | KPIs, accesos rápidos y proyectos activos | **Activo** | Bajo | Baja |
| `js/vistas/pagos.js` | Control de pagos escolares | 12.1 | Eventos, abonos, cortes y movimientos | **Activo** | Medio | Baja |
| `js/vistas/calificaciones.js` | Calificaciones continuas (esquema anterior) | 10.7 | Ponderaciones y concentrados | **Activo por compatibilidad** | Medio | Baja |
| `js/vistas/academico.js` | Reportes académicos individuales y diarios | 6.6 | Consultas académicas | **Activo** | Bajo | Baja |
| `registro-jornada.js` / `enhancements.js` / `enrollment.js` / `pda-observations.js` / `academic-v2.js` | Módulos complementarios en raíz (jornada, instrumentos, inscripciones, PDA, V2) | 257.6 | Lógica complementaria docente e inscripciones | **Activo** | Medio | Media (cargados siempre en Portal Familiar) |
| `nem4-catalog.js` / `planning-calendar.js` | Catálogo curricular NEM 4.º y calendario escolar | 74.4 | Catálogos locales | **Activo** | Bajo | Baja |
| `banco-pda.js` / `banco-matematicas.js` / `banco-conducta.js` | Bancos de observaciones pedagógicas (3.51 MB) | 3,514.3 | Catálogos de texto para docente | **Activo** | Bajo | **Crítica** (solo cargar bajo demanda docente) |
| `css/*.css` (10 hojas activas) | Hojas de estilo modulares del sistema | 461.7 | Base, sidebar, vistas docentes y Portal Familiar | **Activo** | Medio | Media (cargar por rol) |
| `styles.css` | Hoja legacy de `@import` (no enlazada en `index.html`, aún listada en `sw.js`) | 0.5 | Compatibilidad antigua | **Posiblemente obsoleto** | Bajo | Retirar de `sw.js` en 9.5 |
| `js/demo/family-portal-demo.js` + `family-portal-fixture.js` | Modo demostración sintético `?familia=demo` | 64.3 | Pruebas y demostración sin credenciales reales | **Uso exclusivo de desarrollo** | Bajo | No cargar en producción sin `?familia=demo` |
| `INSTALABLE_*.gs.txt` | Guías instalables históricas (solo `INSTALABLE_EvaluacionesTrimestrales.gs.txt` en Git, sin PII) | 53.8 | Referencia histórica de instalaciones previas | **Posiblemente obsoleto** | Bajo | Mantener fuera de despliegue |

---

## 3. Mapa de Dependencias entre Archivos de Apps Script

```mermaid
flowchart LR
  Codigo[codigo.gs] --> AttLeg[AttendanceLegacy.gs]
  AttLeg --> Api[Api.gs]
  AttLeg --> DirFam[DirectoryFamily.gs]
  AttLeg --> Grades[grades.gs]
  AttLeg --> AttMon[AttendanceMonthly.gs]
  AttLeg --> Daily[DailyReport.gs]
  AttLeg --> Enroll[Enrollment.gs]
  AttLeg --> Pay[PaymentsIntegration.gs]
  AttLeg --> AcadV2[AcademicV2.gs]
  AttLeg --> Inst[Instruments.gs]
  Api --> Eval[EvaluacionesTrimestrales.txt]
  Api --> DB[Database.gs]
  Eval --> DirFam
  Eval --> DB
  DirFam --> Api
  DirFam --> Grades
  DirFam --> DB
  Grades --> Api
  Grades --> AttLeg
  Grades --> AcadV2
  Grades --> DB
  Enroll --> DirFam
  Enroll --> DB
  AcadV2 --> Api
  AcadV2 --> AttLeg
  AcadV2 --> DB
  Pay --> DB
```

---

## 4. Inventario Maestro de Funciones — Apps Script (421 funciones, 0 colisiones)

> **Distinción de reutilización y duplicidades (GEMINI.md §13.3):**
> - **Duplicidades funcionales confirmadas (candidatas seguras a consolidación en 9.2.C–9.2.G):**
>   1. Apertura de libro: `Database.gs:getSpreadsheet_()` (28 usos) vs `AttendanceLegacy.gs:obtenerLibro_()` (23 usos).
>   2. Limpieza de texto: `Database.gs:normalizeText_`, `DirectoryFamily.gs:directoryText_`, `PaymentsIntegration.gs:paymentsText_`, `DailyReport.gs:normalizeDailyValue_`.
>   3. Caché de lectura por ejecución: `grades.gs:gradesRows_()` solo cubre `grades.gs`; debe elevarse a `Database.gs:readRows_()` para beneficiar a todos los módulos.
> - **Funciones similares con responsabilidades distintas (NO fusionar sin análisis de seguridad/concurrencia):**
>   1. Bloqueos: `AcademicV2.gs:withDocumentLockV2_` (`DocumentLock`) vs `DirectoryFamily.gs:directoryWithScriptLock_` y `EvaluacionesTrimestrales.txt:evalWithScriptLock_` (`ScriptLock` con mensajes/timeouts específicos).
>   2. Lectura de alumnos: `Api.gs:listStudents_` (enriquece VAK) vs `AttendanceLegacy.gs:obtenerTodosAlumnos_` (incluye bajas) vs `EvaluacionesTrimestrales.txt:evalGetAuthorizedStudentsMap_` (mapa estricto autorizado).
>   3. Sesiones/hash: `AttendanceLegacy.gs:validarSesion_` (docente) vs `DirectoryFamily.gs:directoryValidateFamilySession_` (familiar) vs `Enrollment.gs:enrollmentSession_` (inscripciones) — **mantener estrictamente separadas (Fail Secure / Isolation)**.

### Catálogo completo por archivo (generado automáticamente)

#### `AcademicV2.gs` (21 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `seedObservationBankV2_()` | L21 | private | ObservacionesBanco | appendObjects_(ObservacionesBanco) | 2 | No |
| `normalizeKeyV2_(value)` | L60 | private | — | — | 5 | No |
| `listObservationBankV2_()` | L65 | private | ObservacionesBanco | — | 2 | No |
| `saveObservationTemplateV2_(payload)` | L73 | private | ObservacionesBanco | upsertObject_(ObservacionesBanco) | 1 | No |
| `observationWeekStartV2_(dateIso)` | L97 | private | — | — | 1 | No |
| `saveObservationOccurrenceV2_(payload)` | L106 | private | ObservacionesRegistro | upsertObject_(ObservacionesRegistro), appendObjects_(ObservacionesRegistro) | 1 | No |
| `listObservationRecordsV2_(filters)` | L151 | private | ObservacionesRegistro | — | 1 | No |
| `authorizeObservationV2_(recordId, authorized)` | L160 | private | ObservacionesRegistro | upsertObject_(ObservacionesRegistro) | 1 | No |
| `parseJsonArrayV2_(value)` | L173 | private | — | — | 2 | No |
| `withDocumentLockV2_(callback)` | L179 | private | — | — | 10 | No |
| `operationResultV2_(requestKey, action)` | L191 | private | SolicitudesOperacion | — | 1 | No |
| `rememberOperationV2_(requestKey, action, entityId, re…)` | L200 | private | — | upsertObject_(SolicitudesOperacion) | 10 | No |
| `cachedOperationV2_(requestKey, action)` | L209 | private | — | — | 9 | No |
| `saveEvaluationInstrumentV2_(payload)` | L216 | private | — | — | 1 | No |
| `getGroupAttendanceCycleReportV2_(options)` | L230 | private | — | — | 2 | No |
| `getGroupAttendanceMonthReportV2_(monthKey)` | L269 | private | — | — | 1 | No |
| `publishedWeeklyReportV2_(studentId, weekStart)` | L278 | private | ReportesSemanales | — | 1 | No |
| `saveWeeklyReportStateV2_(payload)` | L290 | private | ReportesSemanales | replaceObjects_(ReportesSemanales) | 1 | No |
| `findTechnicalDuplicatesV2_()` | L322 | private | definition.sheet | — | 2 | No |
| `removeTechnicalDuplicateV2_(payload)` | L348 | private | ResultadosInstrumento, InstrumentosEvaluacion, Clases, Evaluaciones (+1) | replaceObjects_(InstrumentosEvaluacion), replaceObjects_(Clases) (+2) | 1 | No |
| `getDailyActivities_(options)` | L370 | private | Clases, Evaluaciones | — | 1 | No |

#### `Api.gs` (51 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `getBootstrapData_()` | L84 | private | Materias, Rubricas, Clases | — | 1 | Sí |
| `getBootstrapDataLite_()` | L120 | private | Materias, Rubricas | — | 1 | Sí |
| `ensureInstalled_()` | L157 | private | — | — | 17 | Sí |
| `listStudents_(skipInstallCheck)` | L184 | private | EstilosVAK, Alumnos | — | 17 | Sí |
| `enrichLegacyStudent_(student)` | L237 | private | — | — | 5 | Sí |
| `knownStudentNameParts_(fullName)` | L277 | private | — | — | 1 | Sí |
| `saveStudent_(payload)` | L300 | private | Alumnos | upsertObject_(Alumnos), appendObjects_(UsuariosTutor) | 1 | Sí |
| `deleteStudent_(studentId)` | L387 | private | — | — | 2 | Sí |
| `deleteStudentsBatch_(studentIds)` | L392 | private | Alumnos, sheetName, CuentasFamilia, RecuperacionesFamilia (+3) | replaceObjects_(Alumnos), replaceObjects_(sheetName) (+5) | 2 | No |
| `deleteLegacyStudentRows_(studentId)` | L435 | private | — | — | 0 | No |
| `deleteLegacyStudentRowsBatch_(studentIds)` | L439 | private | — | — | 2 | No |
| `listProjects_(skipInstallCheck)` | L465 | private | Proyectos | — | 2 | Sí |
| `saveProject_(payload)` | L487 | private | Proyectos | upsertObject_(Proyectos) | 1 | Sí |
| `deleteProject_(projectId)` | L519 | private | Proyectos, Clases, Evaluaciones, Proyectos | replaceObjects_(Evaluaciones), replaceObjects_(Clases) (+1) | 1 | No |
| `getProjectWorkspace_(projectId)` | L544 | private | Proyectos, Clases, Evaluaciones | — | 1 | No |
| `getClassRecord_(classId)` | L590 | private | Clases, ResultadosInstrumento, Evaluaciones | — | 1 | Sí |
| `getTodayIsoCancun_()` | L627 | private | — | — | 1 | Sí |
| `hasValue_(v)` | L636 | private | — | — | 1 | Sí |
| `buildEffectiveEvaluation_(row, old)` | L646 | private | — | — | 1 | Sí |
| `pickField(fieldName)` | L650 | public_or_service | — | — | 0 | No |
| `esFechaRealValida_(iso)` | L702 | private | — | — | 1 | Sí |
| `calcularFechaLimiteOficial_(startDateStr, ss)` | L717 | private | — | — | 1 | Sí |
| `normalizeHourValue_(val)` | L735 | private | — | — | 1 | Sí |
| `saveClassRecord_(payload)` | L767 | private | Clases, Proyectos, Evaluaciones, ResultadosInstrumento (+2) | upsertObject_(Clases), upsertObjectsBatch_(Evaluaciones) (+1) | 1 | Sí |
| `configurarEstilosVAK_()` | L1250 | private | — | — | 0 | No |
| `normalizePersonName_(value)` | L1274 | private | — | — | 6 | No |
| `findStudentForVakName_(sourceName, students)` | L1281 | private | — | — | 2 | No |
| `syncLearningStyles_()` | L1294 | private | EstilosVAK | replaceObjects_(EstilosVAK) | 2 | No |
| `replaceEvaluationRows_(objects)` | L1354 | private | — | — | 0 | No |
| `getStudentAcademicReport_(studentId, reportType, reference)` | L1368 | private | Clases, Evaluaciones, Materias | — | 1 | No |
| `countFollowUp_()` | L1442 | private | Evaluaciones | — | 3 | No |
| `fullName_(student)` | L1450 | private | — | — | 26 | No |
| `createTutorUsername_(names, surname)` | L1454 | private | UsuariosTutor | — | 1 | No |
| `createTemporaryPassword_(surname)` | L1463 | private | — | — | 1 | No |
| `slug_(text)` | L1468 | private | — | — | 1 | No |
| `hash_(text)` | L1472 | private | — | — | 6 | No |
| `clearDailyObjectsByIdsBatch_(sheetName, idsToClear, idField, …)` | L1478 | private | — | — | 1 | No |
| `deleteClassRecords_(classIds, options)` | L1529 | private | SolicitudesOperacion, SolicitudesOperacion, Clases, Evaluaciones (+7) | upsertObject_(SolicitudesOperacion), upsertObject_(SolicitudesOperacion) | 1 | Sí |
| `getDeletionStatus_(classIds)` | L1826 | private | Clases, Evaluaciones, ResultadosInstrumento, SolicitudesOperacion | — | 1 | Sí |
| `parseOfficialRosterNumber_(val)` | L1906 | private | — | — | 3 | Sí |
| `validateOfficialRosterNumber_(numeroListaVal, studentId, stude…)` | L1932 | private | — | — | 1 | Sí |
| `getTrimesterEvaluationBundle_(payload, sessionToken)` | L1991 | private | — | — | 1 | Sí |
| `syncTrimesterEvaluationBatch_(payload, sessionToken)` | L2027 | private | — | — | 1 | Sí |
| `closeStudentEvaluation_(payload, sessionToken)` | L2064 | private | — | — | 1 | Sí |
| `closeTrimesterBatch_(payload, sessionToken)` | L2100 | private | — | — | 1 | Sí |
| `reopenStudentEvaluation_(payload, sessionToken)` | L2136 | private | — | — | 1 | Sí |
| `getEvaluationHistory_(payload, sessionToken)` | L2172 | private | — | — | 1 | Sí |
| `publishTrimesterGroup_(payload, sessionToken)` | L2209 | private | — | — | 1 | Sí |
| `getFamilyEvaluationsPortalData_(payload, familySessionToken)` | L2246 | private | — | — | 1 | Sí |
| `markFamilyEvalNotificationRead_(payload, familySessionToken)` | L2281 | private | — | — | 1 | Sí |
| `getFamilyPublishedReportForPdf_(payload, familySessionToken)` | L2317 | private | — | — | 1 | Sí |

#### `AttendanceLegacy.gs` (69 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `onOpenAttendanceLegacy_()` | L130 | private | — | — | 0 | Sí |
| `doGetAttendanceLegacy_()` | L140 | private | — | — | 1 | No |
| `isFamilyEvaluationsAction_(action)` | L189 | private | — | — | 1 | Sí |
| `ejecutarAccionEvaluacionesFamilia_(action, args, familySessionToken)` | L227 | private | — | — | 1 | Sí |
| `doPost(event)` | L236 | trigger_public | — | — | 0 | No |
| `ejecutarAccionApi_(action, args, sessionToken)` | L304 | private | — | — | 1 | Sí |
| `iniciarSesion_(username, password)` | L423 | private | — | — | 1 | Sí |
| `validarSesion_(token)` | L477 | private | — | — | 2 | Sí |
| `firmarToken_(payload, passwordHash)` | L504 | private | — | — | 2 | No |
| `hashContrasena_(password)` | L511 | private | — | — | 2 | No |
| `obtenerPropiedadSegura_(name)` | L520 | private | — | — | 4 | No |
| `normalizarUsuario_(value)` | L530 | private | — | — | 4 | No |
| `crearRespuestaPuente_(message)` | L534 | private | — | — | 1 | No |
| `configurar_()` | L549 | private | — | — | 1 | Sí |
| `restablecerAcceso_()` | L600 | private | — | — | 0 | Sí |
| `configurarAccesoHibrido_()` | L627 | private | — | — | 1 | Sí |
| `eliminarPestanasSistemaPagos_()` | L708 | private | — | — | 0 | No |
| `eliminarPestanasPagos_(ss)` | L716 | private | — | — | 1 | No |
| `actualizarTodo_()` | L728 | private | — | — | 0 | No |
| `getInitialData_()` | L735 | private | — | — | 2 | No |
| `addStudents_(names)` | L760 | private | — | — | 1 | No |
| `setStudentsActive_(studentIds, active)` | L821 | private | — | — | 1 | No |
| `getDayData_(dateIso)` | L855 | private | — | — | 2 | No |
| `saveNoClass_(payload)` | L880 | private | — | — | 1 | No |
| `saveAttendance_(payload)` | L936 | private | — | — | 1 | No |
| `getIndividualReport_(studentId, periodKey)` | L1003 | private | — | — | 1 | No |
| `getWeeklyAttendanceReport_(studentId, referenceDateIso)` | L1051 | private | — | — | 1 | No |
| `saveFamilyFollowUp_(payload)` | L1098 | private | — | — | 1 | No |
| `prepararConfiguracion_(ss)` | L1146 | private | — | — | 2 | Sí |
| `prepararAlumnos_(ss)` | L1186 | private | — | — | 1 | No |
| `prepararCalendario_(ss)` | L1203 | private | — | — | 1 | No |
| `prepararHojaBase_(ss, name, headers)` | L1239 | private | — | — | 1 | No |
| `prepararHojaMes_(ss, year, month, rebuild)` | L1248 | private | — | — | 3 | No |
| `refrescarHojaMes_(ss, year, month)` | L1370 | private | — | — | 6 | No |
| `actualizarTodosLosMeses_(ss, rebuild)` | L1415 | private | — | — | 3 | No |
| `reconstruirResumenes_(ss)` | L1422 | private | — | — | 8 | No |
| `reconstruirResumenMensual_(ss, students, months, stats)` | L1448 | private | — | — | 1 | No |
| `reconstruirFaltasPorMes_(ss, students, months, stats)` | L1504 | private | — | — | 1 | No |
| `reconstruirGraficas_(ss, students, months, stats)` | L1548 | private | — | — | 1 | No |
| `prepararHojaMesDatos_(ss, date)` | L1597 | private | — | — | 0 | No |
| `obtenerLibro_()` | L1602 | private | — | — | 23 | No |
| `obtenerOCrearHoja_(ss, name)` | L1608 | private | — | — | 7 | No |
| `leerConfiguracion_(ss)` | L1612 | private | — | — | 1 | No |
| `obtenerAlumnos_(ss)` | L1626 | private | — | — | 3 | No |
| `obtenerTodosAlumnos_(ss)` | L1632 | private | — | — | 10 | No |
| `obtenerAlumnosParaMes_(ss, year, month)` | L1646 | private | — | — | 2 | No |
| `reconstruirEstructuraAlumnos_(ss)` | L1656 | private | — | — | 2 | No |
| `normalizarNombre_(name)` | L1661 | private | — | — | 1 | No |
| `claveNombre_(name)` | L1665 | private | — | — | 1 | No |
| `crearMensajeAlumnos_(added, reactivated, repeated)` | L1669 | private | — | — | 1 | No |
| `obtenerRegistrosCrudos_(sheet)` | L1677 | private | — | — | 2 | No |
| `obtenerRegistros_(ss)` | L1682 | private | — | — | 11 | No |
| `reemplazarDatos_(sheet, rows, columns)` | L1694 | private | — | — | 4 | No |
| `guardarExcepcionDia_(ss, dateIso, reason, detail, act…)` | L1700 | private | — | — | 3 | No |
| `obtenerMotivoSinClase_(ss, date)` | L1725 | private | — | — | 3 | No |
| `obtenerFechasSinClase_(ss)` | L1748 | private | — | — | 3 | No |
| `obtenerFechasSinClaseConMotivo_(ss)` | L1752 | private | — | — | 2 | No |
| `obtenerDiasHabilesMes_(year, month)` | L1797 | private | — | — | 2 | No |
| `obtenerMesesCiclo_()` | L1809 | private | — | — | 4 | No |
| `obtenerPeriodosReporte_()` | L1821 | private | — | — | 1 | No |
| `resolverPeriodo_(key)` | L1834 | private | — | — | 1 | No |
| `aplicarEncabezado_(range)` | L1847 | private | — | — | 8 | No |
| `aplicarReglasEstado_(sheet, range)` | L1852 | private | — | — | 1 | No |
| `columnaA1_(column)` | L1868 | private | — | — | 1 | No |
| `validarFechaIso_(value)` | L1879 | private | — | — | 11 | No |
| `fechaDesdeIso_(iso)` | L1885 | private | — | — | 18 | No |
| `isoDesdeFecha_(value)` | L1890 | private | — | — | 21 | No |
| `normalizarFecha_(value)` | L1895 | private | — | — | 7 | No |
| `formatearFechaLarga_(date)` | L1900 | private | — | — | 3 | No |

#### `AttendanceMonthly.gs` (12 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `attendanceMonthlySha256Hex_(str)` | L40 | private | — | — | 3 | Sí |
| `attendanceMonthlyByteLengthUtf8_(str)` | L60 | private | — | — | 1 | Sí |
| `attendanceMonthlyCanonicalizeMutation_(m)` | L73 | private | — | — | 1 | Sí |
| `attendanceMonthlyComputeConfirmedStateHash_(action, status, note)` | L97 | private | — | — | 1 | Sí |
| `attendanceMonthlyComputeDateVersion_(date, recordsForDate, activeStud…)` | L110 | private | — | — | 3 | Sí |
| `attendanceMonthlyObtenerMotivoSinClaseEnMemoria_(dateIso, noClassRows, calendarRo…)` | L141 | private | — | — | 1 | Sí |
| `getMonthAttendanceGrid_(params, optionalContext)` | L312 | private | — | — | 1 | Sí |
| `saveMonthAttendance_(payload, optionalContext)` | L481 | private | — | — | 1 | Sí |
| `attendanceMonthlyValidateApp_()` | L1168 | private | — | — | 3 | No |
| `attendanceMonthlyRead_(ss, name, required)` | L1184 | private | — | — | 2 | No |
| `attendanceMonthlyRequireHeader_(rows, expected, name)` | L1193 | private | — | — | 2 | No |
| `removeNoClass_(payload, optionalContext)` | L1219 | private | — | — | 1 | Sí |

#### `codigo.gs` (3 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `doGet()` | L3 | trigger_public | — | — | 0 | No |
| `onOpen()` | L7 | trigger_public | — | — | 0 | No |
| `showSetupInfo_()` | L20 | private | — | — | 0 | No |

#### `Database.gs` (25 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `setupSystem_()` | L190 | private | — | — | 1 | Sí |
| `seedEvaluationPeriods_()` | L220 | private | PeriodosEvaluacion | appendObjects_(PeriodosEvaluacion) | 3 | Sí |
| `migrateLegacyStudents_(ss)` | L242 | private | — | — | 1 | Sí |
| `getSpreadsheet_()` | L291 | private | — | — | 28 | Sí |
| `ensureSheet_(ss, name, headers)` | L315 | private | — | — | 6 | Sí |
| `seedConfig_()` | L360 | private | Configuracion | appendObjects_(Configuracion) | 1 | Sí |
| `seedSubjects_()` | L391 | private | Materias | appendObjects_(Materias) | 1 | Sí |
| `seedRubrics_()` | L420 | private | Rubricas | appendObjects_(Rubricas) | 2 | Sí |
| `readRows_(sheetName)` | L472 | private | sheetName | — | 108 | Sí |
| `appendObjects_(sheetName, objects)` | L501 | private | — | appendObjects_(sheetName) | 19 | Sí |
| `upsertObject_(sheetName, object, idField)` | L527 | private | — | upsertObject_(sheetName) | 30 | Sí |
| `upsertObjectsBatch_(sheetName, objects, idField)` | L559 | private | — | upsertObjectsBatch_(sheetName) | 8 | Sí |
| `clearObjectsByIdsBatch_(sheetName, idsToClear, idField)` | L605 | private | — | clearObjectsByIdsBatch_(sheetName) | 0 | Sí |
| `replaceObjects_(sheetName, objects)` | L637 | private | — | replaceObjects_(sheetName) | 22 | Sí |
| `saveConfigValue_(key, value)` | L668 | private | — | upsertObject_(Configuracion) | 4 | Sí |
| `getConfig_()` | L687 | private | Configuracion | — | 19 | Sí |
| `serializeCell_(value, header)` | L711 | private | — | — | 1 | Sí |
| `newId_(prefix)` | L740 | private | — | — | 27 | Sí |
| `now_()` | L759 | private | — | — | 60 | Sí |
| `normalizeText_(value)` | L778 | private | — | — | 14 | Sí |
| `migrateDailyDatabaseSchema_(customSpreadsheet)` | L811 | private | — | — | 1 | Sí |
| `inspectSheet(sheet, sheetName, targetHeaders,…)` | L847 | administrative | — | — | 0 | Sí |
| `applyMissing(plan)` | L916 | administrative | — | — | 0 | Sí |
| `ejecutarMigracionDiario()` | L964 | administrative | — | — | 0 | Sí |
| `migrateAlumnosRosterSchema_(ss)` | L1013 | private | — | — | 1 | Sí |

#### `DailyReport.gs` (7 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `getDailyAcademicReport_(dateIso)` | L1 | private | Clases, Evaluaciones | — | 1 | No |
| `getAttendanceForDailyReport_(dateIso)` | L75 | private | — | — | 1 | No |
| `isDeliveredWork_(value)` | L92 | private | — | — | 1 | No |
| `summarizeConduct_(evaluations)` | L97 | private | — | — | 1 | No |
| `normalizeDailyValue_(value)` | L120 | private | — | — | 2 | No |
| `formatTime12_(value)` | L124 | private | — | — | 1 | No |
| `timeToMinutes_(value)` | L132 | private | — | — | 1 | No |

#### `DirectoryFamily.gs` (81 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `directoryEnsure_()` | L10 | private | — | — | 22 | No |
| `directoryWithScriptLock_(callback)` | L18 | private | — | — | 13 | No |
| `isDirectoryPublicAction_(action)` | L25 | private | — | — | 1 | No |
| `ejecutarAccionDirectorioPublica_(action, args, sessionToken)` | L39 | private | — | — | 2 | No |
| `directoryAccessTimestamp_()` | L77 | private | — | — | 4 | No |
| `directoryText_(value)` | L85 | private | — | — | 15 | No |
| `directoryEmail_(value)` | L89 | private | — | — | 4 | No |
| `directoryOptionalEmail_(value)` | L95 | private | — | — | 2 | No |
| `directoryOptionalRecoveryPhone_(value)` | L100 | private | — | — | 2 | No |
| `directoryToken_()` | L106 | private | — | — | 4 | No |
| `directoryTokenHash_(token)` | L110 | private | — | — | 6 | No |
| `directoryFindStudent_(studentId)` | L114 | private | — | — | 12 | No |
| `directoryProfileDefault_(student, existingRows)` | L120 | private | DirectorioFamilias | — | 6 | No |
| `directoryContactsFor_(studentId)` | L138 | private | DirectorioContactos | — | 2 | No |
| `directoryProfileComplete_(profile, contacts)` | L144 | private | — | — | 3 | No |
| `directoryAccountForStudent_(studentId)` | L154 | private | CuentasFamilia | — | 8 | No |
| `directoryLatestInvitation_(studentId)` | L158 | private | InvitacionesFamilia | — | 0 | No |
| `directoryGetAdminData_()` | L169 | private | DirectorioFamilias, DirectorioContactos, CuentasFamilia, InvitacionesFamilia (+1) | — | 1 | No |
| `directoryGenerateGroupInvitation_()` | L209 | private | InvitacionesGrupo | replaceObjects_(InvitacionesGrupo) | 1 | No |
| `directoryRevokeGroupInvitation_()` | L218 | private | InvitacionesGrupo | replaceObjects_(InvitacionesGrupo) | 1 | No |
| `directoryGroupInvitationByToken_(token)` | L224 | private | InvitacionesGrupo | — | 3 | No |
| `directoryValidateGroupInvitation_(token)` | L232 | private | — | — | 1 | No |
| `directorySearchGroupStudents_(token, query)` | L237 | private | — | — | 1 | No |
| `directoryRegisterGroupAccount_(payload)` | L246 | private | CuentasFamilia | appendObjects_(CuentasFamilia) | 1 | No |
| `directoryProfilePayload_(student, payload, existingProfil…)` | L272 | private | DirectorioFamilias | — | 2 | No |
| `directorySaveForStudent_(studentId, payload)` | L306 | private | DirectorioContactos | upsertObject_(DirectorioFamilias), replaceObjects_(DirectorioContactos) | 3 | No |
| `directoryAdminSaveProfile_(payload)` | L316 | private | — | — | 1 | No |
| `directoryGenerateInvitation_(studentId)` | L321 | private | InvitacionesFamilia | replaceObjects_(InvitacionesFamilia) | 1 | No |
| `directoryRevokeInvitation_(studentId)` | L339 | private | InvitacionesFamilia | replaceObjects_(InvitacionesFamilia) | 1 | No |
| `directoryInvitationByToken_(token)` | L350 | private | InvitacionesFamilia | — | 2 | No |
| `directoryValidateInvitation_(token)` | L358 | private | — | — | 1 | No |
| `directoryPasswordHash_(salt, password)` | L365 | private | — | — | 11 | No |
| `directoryValidatePassword_(password, confirmation)` | L369 | private | — | — | 7 | No |
| `directoryRegisterAccount_(payload)` | L379 | private | CuentasFamilia, InvitacionesFamilia | appendObjects_(CuentasFamilia), replaceObjects_(InvitacionesFamilia) | 1 | No |
| `directoryCreateFamilySession_(account)` | L410 | private | — | — | 5 | No |
| `directoryValidateFamilySession_(token)` | L417 | private | CuentasFamilia | — | 9 | No |
| `directoryFamilyLogin_(emailValue, passwordValue)` | L430 | private | CuentasFamilia | upsertObject_(CuentasFamilia) | 1 | No |
| `directoryGetFamilyProfile_(sessionToken)` | L470 | private | — | — | 1 | No |
| `directorySanitizeFamilyAcademic_(rawAcademic)` | L522 | private | — | — | 4 | Sí |
| `directoryGetFamilyAcademicData_(sessionToken, trimester)` | L688 | private | — | — | 1 | No |
| `directoryGetFamilyPortalData_(sessionToken, trimester)` | L696 | private | — | — | 1 | No |
| `directoryGetFamilyPortalInitialData_(sessionToken, period)` | L724 | private | — | — | 1 | No |
| `directoryPublicAccount_(account)` | L751 | private | — | — | 4 | No |
| `directorySaveFamilyAccountSettings_(sessionToken, payload)` | L764 | private | CuentasFamilia | upsertObject_(CuentasFamilia) | 1 | No |
| `directoryNormalizeUsername_(value)` | L814 | private | — | — | 2 | No |
| `directoryRecoveryPhone_(value)` | L822 | private | — | — | 2 | No |
| `directoryCompleteOnboarding_(sessionToken, payload)` | L828 | private | CuentasFamilia | upsertObject_(CuentasFamilia) | 1 | No |
| `directoryUsernameBase_(student)` | L884 | private | — | — | 3 | No |
| `directoryUniqueUsername_(student, currentAccountId)` | L891 | private | CuentasFamilia | — | 2 | No |
| `directoryUniqueUsernameFromRows_(student, currentAccountId, accou…)` | L895 | private | — | — | 3 | No |
| `directoryTemporaryPassword_()` | L902 | private | — | — | 1 | No |
| `directoryIssueCredentials_(student, accountRows, persist)` | L906 | private | CuentasFamilia | upsertObject_(CuentasFamilia) | 2 | No |
| `directoryGenerateCredentials_(studentId)` | L935 | private | — | — | 1 | No |
| `directoryGenerateCredentialsBatch_(studentIds)` | L943 | private | CuentasFamilia | replaceObjects_(CuentasFamilia) | 1 | No |
| `directorySaveRecoveryAdmin_(studentId, payload)` | L963 | private | CuentasFamilia | upsertObject_(CuentasFamilia) | 1 | No |
| `directoryRevokeAccessBatch_(studentIds)` | L985 | private | CuentasFamilia | replaceObjects_(CuentasFamilia) | 1 | No |
| `directorySaveFamilyProfile_(sessionToken, payload)` | L1009 | private | — | — | 1 | No |
| `directorySiteUrl_()` | L1028 | private | — | — | 1 | No |
| `directorySaveSiteUrl_(url)` | L1034 | private | — | — | 1 | No |
| `directoryCreateReset_(account)` | L1041 | private | RecuperacionesFamilia | replaceObjects_(RecuperacionesFamilia) | 1 | No |
| `directoryRequestPasswordReset_(identifierValue)` | L1052 | private | — | — | 1 | No |
| `directoryGenerateReset_(studentId)` | L1060 | private | RecuperacionesFamilia | — | 1 | No |
| `directoryResetByToken_(token)` | L1091 | private | RecuperacionesFamilia, CuentasFamilia | — | 2 | No |
| `directoryValidateReset_(token)` | L1101 | private | — | — | 1 | No |
| `directoryResetPassword_(payload)` | L1107 | private | RecuperacionesFamilia, RecuperacionesFamilia, RecuperacionesFamilia | replaceObjects_(RecuperacionesFamilia), upsertObject_(CuentasFamilia) (+2) | 1 | No |
| `directorySetAccountActive_(studentId, active)` | L1155 | private | — | upsertObject_(CuentasFamilia) | 1 | No |
| `directoryDeleteFamilyAccess_(studentId)` | L1164 | private | CuentasFamilia, DirectorioFamilias, DirectorioContactos, InvitacionesFamilia (+1) | replaceObjects_(DirectorioFamilias), replaceObjects_(DirectorioContactos) (+3) | 1 | No |
| `directoryHtml_(value)` | L1176 | private | — | — | 1 | No |
| `configurarDirectorioExistente_()` | L1180 | private | — | — | 0 | No |
| `directoryImportExisting_(sheet)` | L1197 | private | DirectorioFamilias, DirectorioContactos | replaceObjects_(DirectorioFamilias), replaceObjects_(DirectorioContactos) | 1 | No |
| `directoryIsTechnicalAccount_(account)` | L1242 | private | — | — | 10 | No |
| `directoryTechBaseProfile_()` | L1253 | private | — | — | 1 | No |
| `directoryTechBaseContacts_()` | L1280 | private | — | — | 1 | No |
| `directoryTechGetCachedState_(accountId)` | L1313 | private | — | — | 3 | No |
| `directoryTechSaveCachedState_(accountId, payload)` | L1331 | private | — | — | 2 | No |
| `directoryTechTodayCancunIso_()` | L1402 | private | — | — | 1 | Sí |
| `directoryTechBuildSyntheticWeek_(mondayIso, todayIso)` | L1452 | private | — | — | 1 | Sí |
| `directoryTechMockAcademic_(period)` | L1769 | private | — | — | 4 | Sí |
| `adminCrearCuentaTecnicaRevision_()` | L1903 | private | CuentasFamilia | appendObjects_(CuentasFamilia) | 0 | No |
| `adminRestablecerPasswordCuentaTecnica_()` | L2079 | private | CuentasFamilia, RecuperacionesFamilia | upsertObject_(CuentasFamilia), upsertObject_(RecuperacionesFamilia) | 1 | Sí |
| `ejecutarRestablecimientoCuentaTecnica()` | L2273 | administrative | — | — | 0 | Sí |

#### `Enrollment.gs` (34 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `enrollmentEnsure_()` | L8 | private | — | — | 7 | No |
| `enrollmentHash_(value)` | L13 | private | — | — | 4 | No |
| `enrollmentEmail_(value)` | L17 | private | — | — | 1 | No |
| `enrollmentPhone_(value)` | L23 | private | — | — | 1 | No |
| `enrollmentPassword_(password, confirmation)` | L29 | private | — | — | 1 | No |
| `enrollmentCurpInfo_(value)` | L38 | private | — | — | 3 | No |
| `enrollmentCreateSession_(account)` | L66 | private | — | — | 2 | No |
| `enrollmentSession_(token)` | L72 | private | CuentasInscripcion | — | 6 | No |
| `enrollmentPeriodByToken_(token, requireOpen)` | L81 | private | PeriodosInscripcion | — | 2 | No |
| `enrollmentValidateLink_(token)` | L93 | private | — | — | 1 | No |
| `enrollmentCreateAccount_(payload)` | L99 | private | CuentasInscripcion | appendObjects_(CuentasInscripcion), appendObjects_(Inscripciones) | 1 | No |
| `enrollmentLogin_(emailValue, passwordValue)` | L119 | private | CuentasInscripcion | upsertObject_(CuentasInscripcion) | 1 | No |
| `enrollmentDraftForAccount_(accountId)` | L130 | private | Inscripciones | — | 6 | No |
| `enrollmentSafeJson_(value)` | L136 | private | — | — | 5 | No |
| `enrollmentPublicDraft_(draft)` | L140 | private | — | — | 5 | No |
| `enrollmentGetDraft_(sessionToken)` | L148 | private | PeriodosInscripcion | — | 1 | No |
| `enrollmentCheckCurp_(sessionToken, curpValue)` | L154 | private | Inscripciones, Alumnos | — | 1 | No |
| `enrollmentProgress_(data)` | L172 | private | — | — | 1 | No |
| `enrollmentSaveDraft_(sessionToken, payload)` | L187 | private | — | upsertObject_(Inscripciones) | 1 | No |
| `enrollmentFolder_()` | L209 | private | — | — | 1 | No |
| `enrollmentPhotoList_(enrollmentId)` | L219 | private | FotosInscripcion | — | 2 | No |
| `enrollmentUploadPhoto_(sessionToken, payload)` | L223 | private | FotosInscripcion | upsertObject_(FotosInscripcion) | 1 | No |
| `enrollmentPhotoData_(record)` | L242 | private | — | — | 2 | No |
| `enrollmentGetPhoto_(sessionToken, type)` | L247 | private | FotosInscripcion | — | 1 | No |
| `enrollmentRequired_(data)` | L254 | private | — | — | 2 | No |
| `enrollmentSubmit_(sessionToken)` | L259 | private | — | upsertObject_(Inscripciones) | 1 | No |
| `enrollmentHistory_(enrollmentId, action, actor, det…)` | L268 | private | — | appendObjects_(HistorialInscripcion) | 4 | No |
| `enrollmentCreatePeriod_(payload)` | L272 | private | — | appendObjects_(PeriodosInscripcion) | 1 | No |
| `enrollmentSetPeriodStatus_(periodId, status)` | L281 | private | PeriodosInscripcion | upsertObject_(PeriodosInscripcion) | 1 | No |
| `enrollmentAdminData_()` | L288 | private | PeriodosInscripcion, CuentasInscripcion, Inscripciones | — | 1 | No |
| `enrollmentAdminDetail_(id)` | L300 | private | Inscripciones, CuentasInscripcion, HistorialInscripcion | — | 1 | No |
| `enrollmentAdminPhoto_(id, type)` | L308 | private | FotosInscripcion | — | 1 | No |
| `enrollmentReview_(id, action, notes)` | L313 | private | Inscripciones | upsertObject_(Inscripciones) | 1 | No |
| `enrollmentApprove_(id)` | L324 | private | Inscripciones, Alumnos, DirectorioFamilias, DirectorioContactos (+2) | upsertObject_(Alumnos), upsertObject_(DirectorioFamilias) (+3) | 1 | No |

#### `EvaluacionesTrimestrales.txt` (55 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `evalNormalizeGroup_(g)` | L374 | private | — | — | 15 | Sí |
| `evalNormalizeCycle_(c)` | L400 | private | — | — | 8 | Sí |
| `evalParseJsonField_(val, defaultVal)` | L447 | private | — | — | 6 | Sí |
| `evalValidateTrimester_(trimestre)` | L458 | private | — | — | 9 | No |
| `evalGetAuthorizedStudentsMap_(normalizedGroup)` | L491 | private | Alumnos | — | 9 | Sí |
| `evalValidateStudentId_(alumnoId, authorizedMap, normali…)` | L524 | private | — | — | 3 | Sí |
| `validateTeacherAuth_(sessionToken, targetGroup, ciclo)` | L574 | private | — | — | 7 | Sí |
| `evalWithScriptLock_(callback, waitMs)` | L615 | private | — | — | 7 | Sí |
| `validateGradeValue_(val)` | L650 | private | — | — | 1 | Sí |
| `evalConvertExactToOfficialGrade_(exactGrade)` | L672 | private | — | — | 0 | Sí |
| `validateOfficialDefinitiveGrade_(val)` | L700 | private | — | — | 1 | Sí |
| `evalComputeWeightedBreakdown_(ponderaciones, rubrosScores)` | L744 | private | — | — | 0 | Sí |
| `validateFamilyMessage_(msg)` | L832 | private | — | — | 1 | Sí |
| `evalExtractMessageSlot_(rowOrSlot, strictExplicit)` | L874 | private | — | — | 3 | Sí |
| `evalBuildMessageId_(ciclo, grupo, t, batchId, alumno…)` | L949 | private | — | — | 5 | Sí |
| `evalGroupMessagesByStudent_(rows)` | L984 | private | — | — | 9 | Sí |
| `evalBuildMessageSnapshotList_(rows, studentId)` | L1058 | private | — | — | 3 | Sí |
| `validateStrictIntegerVersion_(val)` | L1100 | private | — | — | 5 | Sí |
| `computeBundleIntegrityHash_(payload)` | L1141 | private | — | — | 5 | Sí |
| `getTrimesterEvaluationBundle(payload, sessionToken)` | L1191 | public_or_service | EvalVersiones, EvalConfig, EvalActividades, EvalCalificaciones (+2) | — | 1 | Sí |
| `syncTrimesterEvaluationBatch(payload, sessionToken)` | L1449 | public_or_service | EvalVersiones, EvalCalificaciones, EvalDesempeno, EvalMensajes (+2) | upsertObjectsBatch_(EvalCalificaciones), appendObjects_(EvalCalificaciones) (+8) | 1 | Sí |
| `evalCheckActivityResolutionInServer_(act, studentId, evalsByClassStud…)` | L2276 | private | — | — | 1 | Sí |
| `evalValidateStudentEligibilityForClosure_(studentId, ciclo, grupo, t, late…)` | L2481 | private | EvalConfig, Evaluaciones, ResultadosInstrumento, Clases (+6) | — | 3 | Sí |
| `closeStudentEvaluation(payload, sessionToken)` | L2775 | public_or_service | EvalVersiones, EvalVersiones, EvalCalificaciones, EvalDesempeno (+3) | upsertObjectsBatch_(EvalCalificaciones), upsertObjectsBatch_(EvalDesempeno) (+4) | 1 | Sí |
| `closeTrimesterBatch(payload, sessionToken)` | L3099 | public_or_service | EvalVersiones, EvalVersiones, EvalCalificaciones, EvalCalificaciones (+4) | upsertObjectsBatch_(EvalCalificaciones), upsertObjectsBatch_(EvalDesempeno) (+4) | 1 | Sí |
| `reopenStudentEvaluation(payload, sessionToken)` | L3478 | public_or_service | EvalVersiones, EvalVersiones, EvalCalificaciones, EvalDesempeno (+3) | upsertObjectsBatch_(EvalCalificaciones), upsertObjectsBatch_(EvalDesempeno) (+4) | 1 | Sí |
| `getEvaluationHistory(payload, sessionToken)` | L3792 | public_or_service | EvalVersiones | — | 1 | Sí |
| `evalGetLatestPublishedVersion_(ciclo, grupo, t)` | L3889 | private | EvalVersiones | — | 3 | Sí |
| `evalBuildPublishedStudentReport_(studentId, ciclo, grupo, t, publ…)` | L3986 | private | EvalCalificaciones, EvalDesempeno, EvalMensajes | — | 2 | Sí |
| `getPublishedTrimesterReportForStudent_(payload, authContext)` | L4138 | private | — | — | 2 | Sí |
| `publishTrimesterGroup(payload, sessionToken)` | L4214 | public_or_service | EvalVersiones, EvalCalificaciones, EvalDesempeno, EvalMensajes (+2) | upsertObjectsBatch_(EvalCalificaciones), upsertObjectsBatch_(EvalDesempeno) (+7) | 1 | Sí |
| `evalGetInstitutionalConfig_()` | L4636 | private | Configuracion | — | 1 | Sí |
| `evalGetTodayCancunIso_(testDateOverride)` | L4692 | private | — | — | 4 | Sí |
| `evalIsTechnicalFamilyAccount_(account)` | L4746 | private | — | — | 1 | Sí |
| `evalValidateFamilySession_(familySessionToken)` | L4804 | private | CuentasFamilia | — | 3 | Sí |
| `evalNormalizeInstitutionalDate_(val)` | L5041 | private | — | — | 4 | Sí |
| `evalValidateCalendarPeriods_(periodsMap)` | L5125 | private | — | — | 2 | Sí |
| `evalPrepareInstitutionalPeriodsUpdate_(incomingPeriodsMap, options)` | L5195 | private | PeriodosEvaluacion | — | 1 | Sí |
| `evalSyncInstitutionalPeriods_(validatedUpdates)` | L5378 | private | — | upsertObjectsBatch_(PeriodosEvaluacion) | 1 | Sí |
| `evalComputeTrimesterPeriodsStatus_(ciclo, grupo, todayIso, options)` | L5439 | private | PeriodosEvaluacion, EvalVersiones, EvalConfig | — | 3 | Sí |
| `evalBuildReportChangeFingerprint_(report)` | L5690 | private | — | — | 1 | Sí |
| `evalComputeFamilyNotifications_(authContext, ciclo, grupo)` | L5744 | private | SolicitudesOperacion, EvalVersiones | — | 2 | Sí |
| `evalBuildAnnualComparison_(reportsByTrimester)` | L5893 | private | — | — | 2 | Sí |
| `evalReadTechNotifReadMap_(accountKey)` | L5986 | private | — | — | 2 | Sí |
| `evalWriteTechNotifReadMap_(accountKey, readMap)` | L6030 | private | — | — | 1 | Sí |
| `evalBuildTechnicalSyntheticReport_(authContext, trimester, periodIn…)` | L6075 | private | — | — | 2 | Sí |
| `evalBuildTechnicalSyntheticPortalData_(authContext, periodsBundle)` | L6160 | private | — | — | 1 | Sí |
| `getFamilyEvaluationsPortalData(payload, familySessionToken)` | L6295 | public_or_service | — | — | 1 | Sí |
| `markFamilyEvalNotificationRead(payload, familySessionToken)` | L6431 | public_or_service | — | upsertObjectsBatch_(SolicitudesOperacion), upsertObject_(SolicitudesOperacion) (+1) | 1 | Sí |
| `getFamilyPublishedReportForPdf(payload, familySessionToken)` | L6544 | public_or_service | — | — | 1 | Sí |
| `migrateEvaluacionesTrimestralesSchema_(ss)` | L6620 | private | — | — | 1 | Sí |
| `verificarInstalacionEvaluacionesTrimestrales(skipLockCheck)` | L6688 | public_or_service | — | — | 1 | Sí |
| `aplicarInstalacionEvaluacionesTrimestrales()` | L6809 | public_or_service | — | — | 0 | Sí |
| `evalReadCommittedBank_()` | L6863 | private | EvalVersiones, EvalBancoRecomendaciones | — | 1 | Sí |
| `evalPrepareBank_(rows, versionId, version, user, …)` | L6880 | private | — | — | 1 | Sí |

#### `grades.gs` (25 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `gradesRows_(name)` | L10 | private | name, name | — | 9 | No |
| `gradesStudents_()` | L16 | private | — | — | 3 | No |
| `gradesEnsure_()` | L22 | private | — | — | 9 | No |
| `gradesInitialData_()` | L28 | private | — | — | 1 | No |
| `gradesWeights_(trimester, subject)` | L37 | private | — | — | 3 | No |
| `gradesSaveWeights_(payload)` | L47 | private | Ponderaciones | replaceObjects_(Ponderaciones) | 1 | No |
| `gradesSaveManual_(payload)` | L68 | private | CalificacionesManual | replaceObjects_(CalificacionesManual) | 1 | No |
| `gradesPeriodDates_(trimester)` | L85 | private | — | — | 2 | No |
| `gradesScoreAverage_(values)` | L90 | private | — | — | 2 | No |
| `gradesAttendanceRows_()` | L95 | private | — | — | 4 | No |
| `gradesBuildReport_(trimester, subject, skipEnsure)` | L104 | private | — | — | 3 | No |
| `gradesRound_(value)` | L172 | private | — | — | 3 | No |
| `gradesAverageAvailable_(values)` | L176 | private | — | — | 3 | No |
| `gradesFamilyAcademic_(studentId, trimester)` | L181 | private | — | — | 3 | No |
| `gradesFamilyAcademicPeriod_(studentId, payload)` | L244 | private | — | — | 2 | No |
| `gradesFamilyPeriodSummary_(studentId, start, end)` | L326 | private | — | — | 1 | No |
| `gradesTaskStatus_(evaluation, attendanceRow)` | L364 | private | — | — | 3 | No |
| `gradesWeeklyRange_(reference)` | L378 | private | — | — | 2 | No |
| `gradesWeeklySharedData_()` | L395 | private | — | — | 3 | No |
| `gradesAddUnique_(rows, item, key)` | L410 | private | — | — | 1 | No |
| `gradesWeeklyReportData_(studentId, start, end, shared)` | L416 | private | — | — | 2 | No |
| `gradesWeeklyReportsBatch_(payload)` | L486 | private | — | — | 1 | No |
| `gradesConsolidated_(trimester)` | L504 | private | — | — | 1 | No |
| `subjectsSave_(payload)` | L517 | private | Materias, Proyectos, Clases, Ponderaciones (+1) | upsertObject_(Materias), replaceObjects_(Proyectos) (+3) | 1 | No |
| `subjectsDelete_(id)` | L533 | private | Materias, Proyectos, Clases | replaceObjects_(Materias) | 1 | No |

#### `InstalacionNumeroLista4a.gs` (3 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `prepararAsignacionInicial4A_()` | L179 | private | — | — | 2 | No |
| `verificarNumerosLista4A()` | L202 | public_or_service | — | — | 0 | No |
| `aplicarNumerosLista4A()` | L207 | public_or_service | — | — | 0 | No |

#### `Instruments.gs` (12 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `instrumentsRows_()` | L16 | private | InstrumentosEvaluacion | — | 5 | No |
| `instrumentsParseJson_(value, fallback)` | L21 | private | — | — | 4 | No |
| `instrumentsParseObject_(value, fallback)` | L27 | private | — | — | 2 | No |
| `instrumentsPublic_(row)` | L35 | private | — | — | 3 | No |
| `instrumentsList_()` | L44 | private | — | — | 5 | No |
| `instrumentsSave_(payload)` | L52 | private | ResultadosInstrumento | upsertObject_(InstrumentosEvaluacion), upsertObject_(InstrumentosEvaluacion) | 2 | No |
| `instrumentsDuplicate_(instrumentId)` | L102 | private | — | — | 1 | No |
| `instrumentsSetActive_(instrumentId, active)` | L121 | private | — | upsertObject_(InstrumentosEvaluacion) | 1 | No |
| `instrumentsEvaluate_(instrumentId, selections)` | L130 | private | — | — | 1 | No |
| `instrumentsEvaluatePrepared_(instrument, selections)` | L136 | private | — | — | 2 | No |
| `instrumentsFeedback_(instrument, grade, opportunities…)` | L172 | private | — | — | 1 | No |
| `instrumentsSaveResult_(classId, studentId, instrumentId…)` | L191 | private | ResultadosInstrumento | upsertObject_(ResultadosInstrumento) | 0 | No |

#### `PaymentsIntegration.gs` (23 funciones)

| Función | Línea | Acceso | Lecturas `readRows_` | Escrituras | Llamada por | JSDoc |
|---|---:|---|---|---|---:|---|
| `configurarControlPagos_()` | L11 | private | — | — | 0 | No |
| `paymentsGetBook_()` | L44 | private | — | — | 9 | No |
| `paymentsEnsureDeliveryStructure_(book)` | L52 | private | — | — | 2 | No |
| `paymentsRows_(sheet, columns)` | L69 | private | — | — | 5 | No |
| `paymentsText_(value)` | L74 | private | — | — | 5 | No |
| `paymentsNumber_(value)` | L78 | private | — | — | 6 | No |
| `paymentsRound_(value)` | L83 | private | — | — | 5 | No |
| `paymentsBoolean_(value)` | L87 | private | — | — | 2 | No |
| `paymentsDateOut_(value)` | L94 | private | — | — | 2 | No |
| `paymentsTimeOut_(value)` | L100 | private | — | — | 1 | No |
| `paymentsValidDate_(value, requiredMessage)` | L106 | private | — | — | 5 | No |
| `paymentsStudents_(book, onlyActive)` | L113 | private | — | — | 3 | No |
| `paymentsEvents_(book, onlyActive)` | L123 | private | — | — | 2 | No |
| `paymentsEvent_(book, eventId)` | L137 | private | — | — | 2 | No |
| `paymentsGetInitialData_()` | L143 | private | — | — | 2 | No |
| `paymentsCreateEvent_(payload)` | L153 | private | — | — | 1 | No |
| `paymentsGetEventDetail_(eventId)` | L196 | private | — | — | 5 | No |
| `paymentsSetDelivery_(payload)` | L268 | private | — | — | 1 | No |
| `paymentsSavePayment_(payload)` | L299 | private | — | — | 1 | No |
| `paymentsSaveCut_(payload)` | L333 | private | — | — | 1 | No |
| `paymentsSaveMovement_(payload)` | L361 | private | — | — | 1 | No |
| `paymentsSetEventActive_(eventId, active)` | L394 | private | — | — | 1 | No |
| `paymentsSyncStudents_()` | L410 | private | — | — | 2 | No |

