# Historial de Cambios — Carpeta Académica

Registro cronológico y acumulativo de etapas, mejoras funcionales, correcciones de seguridad, optimizaciones y normalizaciones documentales.  
*(Las versiones anteriores a la formalización de este archivo permanecen trazadas íntegramente en el historial de Git).*

---

## [Etapa 9.2.D.3 — Materialización Selectiva de Filas (`rawFilter` en `readRows_`)] — 12/12/2026 (`desarrollo-7b2`)
- **Tipo:** Optimización local de materialización en [Database.gs.txt](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/Database.gs.txt) y [EvaluacionesTrimestrales.gs.txt](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/EvaluacionesTrimestrales.gs.txt) (sobre commit local `2689925` de 9.2.D.2). **Sin desplegar en Apps Script**, **sin `git push`**, **sin tocar autenticación, tablas sensibles, escrituras, bloqueos ni Google Sheets**, `CARPETA_PERF_TRACE = 0`.
- **Implementación:**
  - `Database.gs:readRows_(sheetName, options)`: soporte opcional de `options.rawFilter(headers, colIndexByName)` para descartar filas crudas antes de instanciar objetos y ejecutar `serializeCell_`. Sin `rawFilter` (o si devuelve `null`/falla por columna faltante) ejecuta exactamente la ruta original. Los resultados parciales **nunca** se almacenan en `__DB_REQ_CTX__`, preservando intacta la caché completa de `v48`.
  - `EvaluacionesTrimestrales.gs:evalMakeBatchRawFilter_`: aplicado exclusivamente dentro de `getTrimesterEvaluationBundle` a `EvalActividades`, `EvalCalificaciones`, `EvalDesempeno` y `EvalMensajes`, conservando intactas las lecturas completas cacheadas de `EvalVersiones` y `EvalConfig`.
- **Validación (`5/5 PASS` 9.2.D.3 + `5/5` 9.2.D.2 + `20/20` 9.2.C, `0` PII):** paridad byte a byte en modo completo y compacto, coexistencia segura de lecturas parciales y completas en una misma ejecución, fallback automático ante columna faltante, preservación de mensajes M1/M2/M3/aislados/legados tras `syncTrimesterEvaluationBatch` → `getTrimesterEvaluationBundle`, y benchmark incremental sintético Node/V8 (`v48` vs `9.2.D.2` vs `9.2.D.3`, no representativo de producción): `6` versiones (`-83.2 %` celdas serializadas, `-87.2 %` ms sobre 9.2.D.2), `30` versiones (`-96.5 %` celdas, `-96.3 %` ms), `100` versiones (`-98.8 %` celdas, `-97.6 %` ms). Pendiente autorización para `9.2.D.4`.

## [Etapa 9.2.D.2 — Filtros `batchId`-first y Respuesta Compacta Opcional (`compact: true`)] — 12/12/2026 (`desarrollo-7b2`)
- **Tipo:** Optimización local de `getTrimesterEvaluationBundle` ([EvaluacionesTrimestrales.gs.txt](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/EvaluacionesTrimestrales.gs.txt)) y su consumidor directo `hydrateTrimesterBundleFromServer` ([js/vistas/evaluaciones-trimestrales.js](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/js/vistas/evaluaciones-trimestrales.js)). **Sin desplegar en Apps Script**, **sin `git push`**, **sin tocar `Database.gs`, autenticación, Google Sheets ni `v48`**, `CARPETA_PERF_TRACE = 0`.
- **Optimizaciones aplicadas (1, 3, 4 y 5 del diagnóstico 9.2.D):**
  - Reordenamiento equivalente de filtros evaluando `batchId === latestBatchId` primero en `EvalConfig`, `EvalActividades`, `EvalCalificaciones`, `EvalDesempeno` y `EvalMensajes` (y `estadoConsolidacion === 'consolidado'` primero en `EvalVersiones`).
  - Modo opcional `payload.compact === true`: sin el indicador, el contrato y orden de propiedades permanecen 100% idénticos a `v48`; con `compact: true` omite `mensajesAgrupados`, `mensajesPorSlot` y el arreglo duplicado `mensajes` por fila, y proyecta estrictamente los campos consumidos por el cliente (`5` campos en `desempeno`, `16` en `calificaciones`, `6` en `mensajes`).
  - Frontend (`hydrateTrimesterBundleFromServer`): envía `compact: true` (retrocompatible con `v48`, que lo ignora) y corrige la hidratación por `slot` base-1 (`1..3`) / `slotIndex` base-0 (`0..2`) para soportar alumnos con 1, 2 o 3 mensajes y registros legados sin sufijo.
- **Validación local (`5/5 PASS` + `20/20` regresión 9.2.C, `0` excepciones JS en Chrome Headless CDP, `0` PII):** paridad exacta de contrato por defecto, paridad 100% de los 11 stores hidratados en navegador real (`v48` completo vs candidato compacto) y benchmark sintético Node/V8 (no representativo de tiempos reales de producción): `6` versiones (`-67.4 %` bytes, `661 → 216 KB`), `30` versiones (`-65.7 %`, `684 → 235 KB`), `100` versiones (`-60.9 %`, `744 → 291 KB`). Pendiente autorización para `9.2.D.3`.

## [Etapa 9.2.C — Cierre Oficial: Comparación Definitiva v47 vs. v48] — 12/12/2026 (`desarrollo-7b2`)
- **Tipo:** Cierre documental y analítico (**0 cambios en código funcional**, sin tocar Google Sheets, sin nuevos despliegues, sin `git push`; `CARPETA_PERF_TRACE = 0` confirmado). Modificación exclusivamente documental.
- **Fuente:** `carpeta-92c-v48-docente-bloque-2c.json` (colector `9.2.C-r5`, `8/8` muestras satisfactorias: `5` T2 + `3` T1; sondas de seguridad `3/3` `PASS`; `0` escrituras, `0` esperas de bloqueo, `0` errores; sin datos personales) frente a `carpeta-92b4-docente-bloque-2c.json` (`v47`) y la línea base oficial 9.2.B.4. JSON originales conservados.
- **Objetivos de lecturas CUMPLIDOS en `8/8` muestras:** `getTrimesterEvaluationBundle` T1 `12 → 8` (`-33.3 %`; `EvalVersiones 4 → 1`, `EvalConfig 2 → 1`) y T2 `8 → 5` (`-37.5 %`; `EvalVersiones 4 → 1`). Tamaño lógico de respuesta idéntico (`357 405 B` T1, `1 300 B` T2).
- **Latencia:** sin mejora demostrable. T2 mediana cliente `5207 → 4938 ms` (`-5.2 %`) y servidor `2822 → 2787 ms` (`-1.2 %`), dentro del IQR; T1 mediana cliente `8339 → 9112 ms` (`+9.3 %`) y servidor `6001 → 7168 ms` (`+19.4 %`) con `n=3` y un atípico de `v47` (`14.5 s`); medias `-3.8 %`/`-3.9 %`. Lectura de las tablas optimizadas `-48 %` a `-57 %`, mientras las tablas sin cambio fueron más lentas en `v48` (variabilidad de Sheets/Apps Script). Cambios de volumen académico entre el 09 y el 12/12 no verificables (métricas de filas no expuestas; tamaños de respuesta sin cambio). No se reportan `reqCache*` ni P95.
- **Informe completo:** `docs/etapa_9_2_c_comparativo_v47_v48.md`. **Siguiente etapa propuesta (pendiente de autorización):** 9.2.D — Optimización de Evaluaciones Trimestrales.

## [Etapa 9.2.C — Ajustes Finales Pre-Instalación de v48] — 09/12/2026 (`desarrollo-7b2`)
- **Tipo:** Endurecimiento focalizado de los entregables candidatos `v48` (`Database.gs` y `Api.gs`) previo a la autorización de instalación manual (**sin desplegar en Apps Script**, **sin `git push`**, **sin tocar Google Sheets ni `v47`**, `CARPETA_PERF_TRACE = 0`).
- **Ajuste 1 — Exclusión dual de `Configuracion` y `Configuración` (`Database.gs`):** incorporación de `'Configuracion'` (sin acento, tabla oficial de `DB.Configuracion`, `readRows_`, `saveConfigValue_`, `getConfig_`) junto con `'Configuración'` (hoja heredada de `AttendanceLegacy.gs`) en `DB_REQ_CACHE_SECURITY_BYPASS_TABLES_`. Verificado en `T18` que cambios de seguridad entre dos lecturas se detectan inmediatamente en ambas tablas (`hits = 0`, `securityBypasses = 4`).
- **Ajuste 2 — Lista blanca estricta de línea base, protección contra prototipo y retiro de `forceAllowForTest` (`Database.gs`):** reducción de `DB_REQ_CACHE_ALLOWED_ACTIONS_` de 22 a las **`8` acciones puras verificadas** de la línea base 9.2.B.4 (`getInitialData`, `getDayData`, `getMonthAttendanceGrid`, `getDailyActivities`, `getTrimesterEvaluationBundle`, `getObservationRecords`, `getFamilyEvaluationsPortalData`, `getFamilyPublishedReportForPdf`). Exclusión preventiva documentada de `getFamilyPortalInitialData` y `getFamilyAcademicPeriodData` por invocar `gradesFamilyAcademicPeriod_()` → `gradesEnsure_()` (escrituras implícitas en `grades.gs`) en cuentas familiares reales. Mapas construidos con `Object.create(null)` + verificación estricta `dbHasOwnTrue_()` y eliminación definitiva de `forceAllowForTest` en código productivo (`T19`).
- **Ajuste 3 — Ciclo de vida íntegro en `try/finally` (`Api.gs:perfExecuteAuthorizedBridge_`):** traslado de `dbReqCacheBegin_` y de la preparación de telemetría dentro de `try`, con limpieza independiente en `finally` para `perfTraceAbort_()` y `dbReqCacheEnd_()`, garantizando `__DB_REQ_CTX__ === null` ante excepciones en preparación o limpieza (`T20`) sin alterar los contratos RPC.
- **Validación focalizada y regresión (`20/20 PASS`):** `3/3` pruebas nuevas (`T18`–`T20`) + `17/17` regresión anterior (`T01`–`T17`), sintaxis `5/5 OK`, paridad `v47`/`v48` íntegra y reducciones principales intactas (`EvalBundle T1`: `12 → 8`, `EvalBundle T2`: `8 → 5`; rutas familiares de Evaluaciones: `4 → 4` con `3` omisiones de seguridad). Entregables actualizados en `scratch/v48_entregables/` pendientes de autorización para instalación manual.

## [Etapa 9.2.C — Optimización Segura de Database.gs (v48 Candidata Local)] — 09/12/2026 (`desarrollo-7b2`)
- **Tipo:** Optimización local de capa de acceso a datos (`Database.gs` + ciclo de vida en `Api.gs` + 3 guardias defensivos de bloqueo en `EvaluacionesTrimestrales.gs`, `DirectoryFamily.gs` y `AcademicV2.gs`). **Sin desplegar en Apps Script**, **sin `git push`**, **sin tocar Google Sheets ni `v47`**, `CARPETA_PERF_TRACE = 0`.
- **Memoria temporal de lecturas por ejecución (`Database.gs` Sección 8):**
  - Contexto efímero exclusivo en RAM (`__DB_REQ_CTX__`), sin `CacheService`/`PropertiesService`/Drive/hojas nuevas, inicializado únicamente en lista blanca de acciones de lectura pura (`DB_REQ_CACHE_ALLOWED_ACTIONS_`) y limpiado en `finally` (`dbReqCacheBegin_` / `dbReqCacheEnd_` / `dbReqCacheClear_`).
  - Claves aisladas por documento (`docId||sheetName`), memoización segura de `getSpreadsheet_()` sin cambiar `getActiveSpreadsheet()`, clones defensivos que preservan tipos reales (`dbCloneValue_`, incluyendo `Date`, arreglos, objetos anidados, vacíos y nulos sin `JSON.stringify`) y distinción entre hoja con datos, vacía, inexistente y error (errores jamás cacheados).
  - Invalidación preventiva antes y después (`try / finally`) en las 7 primitivas de escritura (`appendObjects_`, `upsertObject_`, `upsertObjectsBatch_`, `clearObjectsByIdsBatch_`, `replaceObjects_`, `saveConfigValue_`, `ensureSheet_`), migraciones estructurales (`setupSystem_`, `migrateLegacyStudents_`, `migrateDailyDatabaseSchema_`, `migrateAlumnosRosterSchema_`), escrituras directas en `Api.gs` (`replaceEvaluationRows_`, `clearDailyObjectsByIdsBatch_`) y descarte inmediato tras adquirir cualquier bloqueo (`dbReqCacheInvalidateOnLock_` en `evalWithScriptLock_`, `directoryWithScriptLock_`, `withDocumentLockV2_`, `deleteStudentsBatch_`, `deleteProject_`).
- **Prioridad absoluta a seguridad (`DB_REQ_CACHE_SECURITY_BYPASS_TABLES_`):** exclusión permanente de `CuentasFamilia`, `Configuración`, `CuentasInscripcion`, `RecuperacionesFamilia`, `InvitacionesFamilia`, `InvitacionesGrupo` y `UsuariosTutor`; demostrado en prueba `T14` que revocación, desactivación o borrado de credencial entre dos validaciones de la misma ejecución siguen rechazando inmediatamente la solicitud.
- **Pruebas focalizadas Node/VM (`17/17 PASS`) y paridad `v47` vs `v48`:** contratos API y salidas 100% idénticas; en simulación, `EvalBundle T1` pasa de `12 → 8` lecturas (`-4`), `EvalBundle T2` de `8 → 5` lecturas (`-3`), mientras `FamilyEvalPortal` y `FamilyPdf` conservan `4 → 4` por bypass de seguridad en `CuentasFamilia` (`2` omisiones por seguridad). Compatibilidad con `perf-telemetry.js` verificada (`0` rupturas).
- **Entregables locales preparados (pendientes de autorización):** `scratch/v48_entregables/` (`5` archivos completos con SHA-256 verificado); respaldos `v47` (`scratch/v47_entregables/`) intactos.

## [Etapa 9.2.B.4 — Línea Base Oficial de Rendimiento (61 Muestras) y Propuesta 9.2.C] — 09/12/2026 (`desarrollo-7b2`)
- **Tipo:** Cierre documental de la intervención preventiva de seguridad (`ATTENDANCE_AUTH_SECRET`), consolidación oficial de la línea base cuantitativa sobre Apps Script `v47` (`61/61` muestras) y propuesta de **Etapa 9.2.C (`Database.gs`)** (**0 cambios en Apps Script `v47`**, **0 cambios en Google Sheets**, **0 optimizaciones iniciadas**, sin `git push`, `CARPETA_PERF_TRACE = 0`).
- **Rotación preventiva de seguridad cerrada (08/12/2026):** rotación exitosa de `ATTENDANCE_AUTH_SECRET` confirmada por el propietario (`7/7` comprobaciones aprobadas), preservando `ATTENDANCE_AUTH_SALT` y contraseñas, con invalidación efectiva de sesiones previas (sin valores secretos en repositorio).
- **Línea base oficial consolidada (`61/61` muestras satisfactorias sobre Apps Script `v47`):**
  - **Sistema docente (datos reales · `33/33` muestras, `12/12` sondas de seguridad `PASS`):** `getMonthAttendanceGrid` (`13.40 s` med / `11.02 s` srv / `10.25 s` residual / `5` lecturas), `getTrimesterEvaluationBundle` T1 anterior (`8.34 s` med / `6.00 s` srv / `12` lecturas / `349.0 KB`), `getInitialData` (`6.33 s` med / `3.37 s` srv / `6` lecturas), `getDayData` (`5.44 s` med / `3.10 s` srv / `3` lecturas), `getTrimesterEvaluationBundle` T2 vigente (`5.21 s` med / `2.82 s` srv / `8` lecturas / `1.3 KB`), `getDailyActivities` (`5.10 s` med / `2.45 s` srv / `3` lecturas / `167.5 KB`), `getObservationRecords` (`2.80 s` med / `0.55 s` srv / `1` lectura).
  - **Portal Familiar técnico (`revisor.tecnico`, datos sintéticos aislados · `28/28` muestras en bloques F1 y F2, `2/2` verificaciones técnicas en servidor `PASS` separadas):** `getFamilyPublishedReportForPdf` T1 (`5.12 s` med / `2.49 s` srv / `4` lecturas), `getFamilyEvaluationsPortalData` (`4.75 s` med / `2.26 s` srv / `4` lecturas), `getFamilyPortalInitialData` (`3.54 s` med / `1.47 s` srv / `2` lecturas), `getFamilyAcademicPeriodData` semana (`3.34 s`), trimestre (`3.21 s`) y mes (`3.18 s`, `1` lectura).
  - **Integridad y privacidad:** `0` escrituras instrumentadas, `0` bloqueos, `0` patrones CURP/JWT/correos/claves prohibidas en los 6 JSON originales (intactos en Descargas, copias fuera de Git en `scratch/`).
- **Mejora puntual en telemetría cliente y exclusión local:** ampliación de `ALLOWED_TABLES` en `js/core/perf-telemetry.js` para preservar nombres acentuados de hojas oficiales (`Configuración`, `Días sin clase`, `Resumen mensual`, `Seguimiento familiar`) y exclusión de `/js/local-dev/` en `.gitignore` para el colector local (`v9.2.B.4-r4`).
- **Incidencias menores registradas para revisión posterior (sin intervenir aún):** HTTP `403` de `/favicon.ico` en servidor local, errores previos en `sw.js`, meta `apple-mobile-web-app-capable` obsoleta y primer intento de F1 detenido por `perf=1**`.
- **Siguiente paso pendiente de autorización:** implementación local y pruebas de la **Etapa 9.2.C (`Database.gs`)** — reutilización segura de lecturas dentro de una misma ejecución con clones defensivos, invalidación inmediata en escrituras/bloqueos y limpieza al inicio/fin de cada petición.

## [Etapa 9.2.B.3 — Cierre de Despliegue v47 y Protocolo Preventivo de Privacidad] — 08/12/2026 (`desarrollo-7b2`)
- **Tipo:** Registro documental de validación física en producción (`v47`), nueva regla permanente de privacidad y preparación de `9.2.B.4` (**0 cambios en código funcional**, sin `git push`, sin activar `CARPETA_PERF_TRACE`, sin modificar propiedades ni credenciales).
- **Confirmación oficial de Apps Script `v47`:** despliegue completado el `08/12/2026` a las `8:55 a. m.` (8 archivos actualizados, misma URL `/exec`, telemetría desactivada por defecto) con **`11/11` pruebas físicas aprobadas por el propietario** (inicio de sesión docente, carga de 35 alumnos, pase de lista diario y mensual, registro diario, calificaciones, Evaluaciones Trimestrales, directorio familiar, pagos, Portal Familiar con cuenta técnica `revisor.tecnico` y cierre de sesión). Etapa `9.2.B.3` declarada **concluida y validada físicamente**.
- **Nueva regla permanente en `GEMINI.md` (§7.7):** incorporación del *Protocolo preventivo de solicitud y tratamiento de información sensible* (advertencias previas, ocultamiento obligatorio de datos/identificadores, preferencia por confirmaciones escritas y protocolo de contención de 6 pasos ante compartición accidental).
- **Atención prioritaria de seguridad:** análisis focalizado en código de `ATTENDANCE_AUTH_SECRET` (firma HMAC de sesiones docentes y familiares) y `ATTENDANCE_AUTH_SALT` (exclusivo del hash docente en `Configuración`, sin impacto en contraseñas familiares ni de inscripción) y preparación del procedimiento seguro de rotación y recuperación (en espera de autorización).
- **Estado `9.2.B.4`:** plan definitivo de mediciones preparado; en espera de autorización expresa del propietario para ejecutar la rotación preventiva y activar temporalmente `CARPETA_PERF_TRACE`.

## [Etapa 9.2.B — Complemento de Instrumentación y Preparación Final v47] — 07/12/2026 (`desarrollo-7b2`: `82b521e`)
- **Tipo:** Integración final de telemetría opt-in en `AttendanceLegacy.gs`, cobertura focalizada en los 6 archivos `.gs` autorizados, endurecimiento Frontend, corrección del harness CDP y preparación de los 8 entregables completos `v47` (**sin desplegar `v47`**, sin `git push`, sin eliminar `InstalacionNumeroLista4a.gs`, sin optimizaciones anticipadas).
- **Integración `AttendanceLegacy.gs` y promoción sin duplicación (`Database.gs`, `Api.gs`, `DirectoryFamily.gs`):**
  - `doPost` integrado con `perfExecuteAuthorizedBridge_` preservando `crearRespuestaPuente_`, autenticación y contratos intactos.
  - Promoción diferida verificada en servidor (`perfTraceRegisterPending_` / `perfTracePromoteVerified_`): **0** validaciones duplicadas de sesión, **0** lecturas extra de Google Sheets y **0** lecturas de `PropertiesService` en tráfico normal, rutas anónimas, sesiones inválidas o cuentas familiares reales.
- **Cobertura focalizada completada en entregables locales `v47` (`scratch/v47_entregables/`):** `Database.gs`, `Api.gs`, `AttendanceLegacy.gs`, `EvaluacionesTrimestrales.gs` (`evalWithScriptLock_`), `DirectoryFamily.gs` (`directoryValidateFamilySession_`, `directoryWithScriptLock_`), `AcademicV2.gs` (`withDocumentLockV2_`), `AttendanceMonthly.gs` (`attendanceMonthlyRead_`, `saveMonthAttendance_`, `removeNoClass_`) y `PaymentsIntegration.gs` (`paymentsRows_` y locks/escrituras activas). Excluidas explícitamente funciones administrativas/setup de un solo uso.
- **Endurecimiento Frontend, harness y revalidación de sobrecarga:**
  - `index.html` y `js/core/perf-telemetry.js`: cargador diferido idempotente con promesa compartida ante llamadas concurrentes (`idempotencyCheck: PASS`).
  - `scratch/benchmark_etapa_92b_cdp.js`: causa exacta corregida (`fields: []` en stub sintético para `calificaciones.js` + `Promise.allSettled` antes de restaurar entorno; `0` excepciones y `0` rechazos no controlados).
  - Muestras ampliadas escritorio `1280×800` (`N = 15` frías + `N = 15` tibias, cuartiles `R7-linear-interpolation`): sin instrumentación `175.9 ms` vs instalada-desactivada `172.3 ms` (`-3.6 ms` / `-2.05%`, `+4.44 KB` / `+0.131%`) vs instalada-activada `178.3 ms` (`+2.4 ms` / `+1.36%`, `+32.86 KB` / `+0.972%`) → presupuesto de sobrecarga confirmado.
- **Validación end-to-end y verificación del instalador:** suite `test_perf_v47_integration.js` (`12/12 PASS` desde `doPost` hasta `crearRespuestaPuente_`); confirmados `0` triggers, `0` menús y `0` dependencias cruzadas de `InstalacionNumeroLista4a.gs` (instrucciones de retiro preparadas sin ejecutar aún).

## [Etapa 9.2.B — Instrumentación Opt-in de Rendimiento (9.2.B.1 y 9.2.B.2)] — 07/12/2026 (`desarrollo-7b2`: `7903283`)
- **Tipo:** Instrumentación opt-in de observabilidad y medición de referencia en entorno local (**0 optimizaciones anticipadas**, **0 cambios en contratos de API**, sin `git push`, sin despliegue de Apps Script `v47`).
- **Archivos creados:**
  - `js/core/perf-telemetry.js`: Módulo opt-in de telemetría frontend en RAM (ring buffer `200` RPC / `150` vistas / `150` eventos caché), desactivado por defecto, activable por `?perf=1` o memoria sin activar traza de servidor, recopilación estricta por allowlists (0 PII, 0 `localStorage`/`sessionStorage`, limpieza automática en logout/cambio de cuenta) y exportación manual sanitizada.
  - `scratch/benchmark_etapa_92b_cdp.js` *(excluido de Git)*: Harness CDP reproducible (escritorio `1280×800` y móvil 4G `384×854` a `1.6 Mbps`, `150 ms`, CPU `4×`; `N=3` frías y `N=5` tibias).
- **Archivos modificados (dentro del alcance autorizado):**
  - `index.html`: Cargador condicional/diferido de `js/core/perf-telemetry.js` (`+24` líneas; no descarga el módulo cuando está desactivado).
  - `js/core/state-api.js`: Ganchos opt-in mínimos en `apiRequest`, `receiveApiMessage`, `server`, `resetGlobalSessionState` y `storeFamilySession` (`+61 / -5` líneas; compatibilidad intacta con Apps Script `v46`).
  - `Database.gs.txt`: Sección 7 con motor opt-in Fail-Secure (`CARPETA_PERF_TRACE` + autorización verificada en servidor + allowlists + `coldStartVerified: false`) e instrumentación de primitivas CRUD directas sin doble conteo (`+316 / -4` líneas).
  - `Api.gs.txt`: Instrumentación de lecturas/escrituras/locks directos locales y Sección 7 (`perfResolveVerifiedAccountMode_`, `perfExecuteAuthorizedBridge_`) listos para enlace con `doPost` (`+146 / -4` líneas).
- **Hallazgo arquitectónico de cobertura (`Sección 6`):** confirmado que `doPost` y `crearRespuestaPuente_` residen en `AttendanceLegacy.gs` (no autorizado en esta orden, conservado intacto). Se solicita autorización adicional para un enlace mínimo en `AttendanceLegacy.gs` antes de desplegar `v47`.
- **Resultados de pruebas y sobrecarga medida:**
  - Frontend CDP (`test_perf_frontend_92b_cdp.js`): `PASS` (`0` excepciones); regresión 12 módulos (`test_supabase_removal_cdp.js`): `100% PASS` (`0` excepciones).
  - Backend unitario/seguridad (`test_perf_backend_92b.js`): `PASS` (`0` lecturas de `PropertiesService` en tráfico normal, rutas anónimas/falsificadas/familias reales bloqueadas, `0` lecturas extra de Sheets, `+0.005 ms/lectura` en V8).
  - Sobrecarga Frontend instalada-desactivada vs baseline: `+3.89 KB` (`+0.115%`, `0` descarga de `perf-telemetry.js`), diferencia de carga dentro del ruido estadístico (`+4.4 ms` escritorio / `+40.1 ms` móvil 4G frío).
- **Pendiente de autorización:** autorización de enlace mínimo en `AttendanceLegacy.gs` (`doPost` + `crearRespuestaPuente_`), despliegue controlado `v47` (9.2.B.3) y ejecución de medición de referencia en servidor (9.2.B.4).

## [Etapa 9.2.A — Cierre Técnico y Estado de Contención] — 07/12/2026 (`desarrollo-7b2`)
- **Tipo:** Registro técnico exclusivamente documental (**0 cambios en código funcional**, sin `git push`, Apps Script `v46`, Google Sheets y proyecto externo de Supabase sin modificaciones).
- **Validación física en producción aprobada por el propietario:** `5/5` verificaciones físicas en el sitio oficial publicado (`https://polledonievesm.github.io/carpeta-academica-4a/`) aprobadas satisfactoriamente.
- **Estado de contención verificado en el proyecto externo de Supabase:**
  - `5/5` tablas con seguridad a nivel de fila (RLS) habilitada, `0` políticas de acceso vigentes y permisos comprobados bloqueados.
  - Revisión de registros de actividad (API Gateway, últimas 24 horas consultadas): ausencia de solicitudes a la API REST (`/rest/v1/`). **Limitación expresa:** la ventana de registros disponible **no demuestra inexistencia de accesos históricos anteriores** ni permite descartar de forma concluyente una posible extracción previa al bloqueo.
- **Resguardo privado y documentación institucional:** el propietario confirmó el resguardo privado de las evidencias técnicas del incidente y la elaboración del informe confidencial de uso institucional. Tanto el informe confidencial como dichas evidencias permanecen **estrictamente fuera de este repositorio y de GitHub**.
- **Estado de la Etapa 9.2.A:** se considera **concluido el componente técnico de la Etapa 9.2.A**. Permanecen abiertos únicamente el seguimiento y valoración institucional del incidente (estado: *contenido, pendiente de valoración institucional*) y la eliminación definitiva del proyecto externo de Supabase (pendiente de autorización expresa). Esta acción pendiente **no bloquea** el avance de las siguientes etapas de optimización (Etapa 9.2.B en adelante).

## [Etapa 9.2.A — Publicación Controlada del Retiro de Supabase] — 07/12/2026 (`main`: `8f8e179`)
- **Tipo:** Publicación selectiva de seguridad y privacidad en producción (`origin/main` / GitHub Pages), preservando intactas la rama `desarrollo-7b2` y la implementación activa de Apps Script `v46` (sin `merge`, sin `--force`).
- **Validación previa del propietario:** `14/14` verificaciones funcionales físicas aprobadas en plataforma local; servidor HTTPS local validado correctamente en Google Chrome y Brave.
- **Motivo del cambio:** Eliminar de producción toda referencia ejecutable, dependencia CDN y caché PWA del conector experimental de Supabase tras el bloqueo preventivo de privacidad.
- **Commits de producción (`main`):** Anterior `2fcda5a` → Nuevo `8f8e179` (`fix(seguridad): retirar integracion experimental de Supabase en produccion (Etapa 9.2.A)`).
- **Archivos afectados en producción (4 archivos, `+3 / -191` líneas):**
  - `js/core/supabase-client.js` (eliminado; HTTP `404` confirmado en GitHub Pages).
  - `index.html` (`-29` líneas: retiro del panel de Supabase en Configuración y de los `<script>` `@supabase/supabase-js@2` y `js/core/supabase-client.js`).
  - `js/core/navigation.js` (`-31` líneas: retiro de `test-supabase` y `sync-supabase`).
  - `sw.js` (`+3 / -4` líneas: `CACHE_NAME` actualizado de `carpeta-academica-v3.2` a `carpeta-academica-v3.3`, retiro de `./js/core/supabase-client.js` de `STATIC_ASSETS` y retiro del filtro `supabase.co`).
- **Resultados de verificación en vivo (`https://polledonievesm.github.io/carpeta-academica-4a/`):**
  - Despliegue efectivo confirmado (`Last-Modified: Tue, 08 Dec 2026 02:30:04 GMT`).
  - `0/92` solicitudes de red a Supabase, `0` excepciones JavaScript, `0` globales y `0` controles de Supabase en DOM.
  - Service Worker registrado y caché activa `carpeta-academica-v3.3` (purga automática de `v3.2` al activarse).
  - Autenticación, `12/12` vistas docentes, Portal Familiar (`/?familia=acceso`) y enlace a Apps Script `v46` verificados sin escrituras reales (`PASS`).
  - Comprobación de privacidad limpia (`0` datos personales, CURPs, credenciales, tokens o certificados en los archivos publicados).
- **Pendiente de decisión/ejecución del propietario:** Preservación privada y segura (fuera de GitHub y carpetas públicas) de las evidencias técnicas del incidente y posterior eliminación definitiva del proyecto externo de Supabase y sus 35 registros.

## [Etapa 9.2.A — Retiro Controlado de Supabase] — 07/12/2026 (`desarrollo-7b2`: `88f3565`)
- **Tipo:** Modificación controlada de saneamiento y privacidad en entorno local (**0 cambios** en Google Sheets, Apps Script v46, autenticación, cálculos o contratos API; sin `git push`).
- **Motivo del retiro:** El conector experimental de Supabase no cumplía ninguna función operativa en Carpeta Académica y su proyecto externo mantenía 5 tablas (`alumnos` con 35 registros, `asistencia`, `calificaciones`, `configuracion`, `tareas_registro_diario`) con políticas permisivas de acceso anónimo previamente detectadas y bloqueadas por el propietario (RLS activo, políticas permisivas eliminadas, privilegios revocados a `PUBLIC`/`anon`/`authenticated`, 0 buckets en Storage, 0 usuarios en `auth.users`).
- **Archivos eliminados:**
  - `js/core/supabase-client.js` (conector experimental, configuración de URL/clave pública `anon` y funciones `getSupabase`, `testSupabaseConnection`, `syncStudentsToSupabase`, `testSupabaseConnectionUI`, `syncStudentsToSupabaseUI`).
- **Archivos modificados:**
  - `index.html`: Retiro del panel experimental de Supabase en Configuración (`#btnTestSupabase`, `#btnSyncSupabase`, `#supabaseConnectionStatus`) y de las etiquetas `<script>` de `@supabase/supabase-js@2` y `js/core/supabase-client.js`.
  - `js/core/navigation.js`: Retiro de las acciones `test-supabase` y `sync-supabase`.
  - `sw.js`: Retiro de `./js/core/supabase-client.js` de `STATIC_ASSETS`, retiro del filtro `supabase.co` y actualización de `CACHE_NAME` a `carpeta-academica-v3.3`.
  - `GEMINI.md` y `docs/INVENTARIO_TECNICO.md`: Actualización de estado permanente.
- **Dependencias eliminadas:** `@supabase/supabase-js@2` (CDN jsDelivr) y `js/core/supabase-client.js`.
- **Funciones conservadas intactas:** Toda la infraestructura de Google Sheets y Google Apps Script v46, autenticación docente/familiar/inscripciones, respaldos JSON (`download-backup` / `restore-backup-file`), todos los módulos docentes y el Portal Familiar completo.
- **Evidencias de funcionamiento (pruebas CDP locales/sintéticas, 0 escrituras reales):** `12/12` módulos verificados (`exceptionsCount = 0`), `0/107` solicitudes de red a Supabase, `0` globales y `0` referencias ejecutables en código. Verificación física en dispositivos del propietario pendiente.
- **Limitaciones de privacidad histórica:** La ausencia de solicitudes a `/rest/v1/` en las 24 horas revisadas en API Gateway **no demuestra** que nunca hayan existido accesos externos históricos previos al bloqueo. Se conservan las evidencias documentales sin borrar registros de auditoría.
- **Recomendación antes de eliminar el proyecto externo de Supabase:** Exportar/archivar de forma privada y segura las evidencias de logs/auditoría que el propietario desee conservar para trazabilidad del posible incidente, verificar una última vez en producción tras publicar este retiro que el sitio opera 100% sin Supabase, y únicamente entonces proceder con el borrado definitivo de los 35 registros y del proyecto externo.

## [Etapa 9.2.A — Cierre y Saneamiento Técnico] — 07/12/2026 (`f3af0ce`)
- **Tipo:** Exclusivamente documental y de verificación de solo lectura (**0 cambios en código funcional**, **0 archivos eliminados**).
- **Actualizaciones realizadas:**
  - `docs/INVENTARIO_TECNICO.md`: Incorporación del manifiesto correcto `appsscript.json` (con mapa de rutas protegidas bajo `ANYONE_ANONYMOUS`), estado definitivo de `InstalacionNumeroLista4a.gs`, `Index.html`/`Scripts.html`/`styles.html` y `js/core/supabase-client.js`.
  - `GEMINI.md`: Registro conciso de confirmaciones de cierre 9.2.A (§13.9: columna S/19 confirmada sin duplicados, manifiesto documentado y saneamiento pendiente de autorización).
  - Informe técnico `etapa_9_2_a_normalizacion_ingenieria.md`: Añadido apartado §25 con diagnóstico definitivo del instalador, relación SHA-256 de archivos `.txt` históricos en 4 ubicaciones, estado de HTML antiguos, estado funcional/seguridad de Supabase, consolidación de `P-19` (incluyendo escrituras implícitas de `gradesEnsure_`/`seedEvaluationPeriods_` durante consultas) y tabla de decisiones para autorización.

## [Etapa 9.2.A] — 07/12/2026 (`2c84973`) — Normalización Profesional de Ingeniería de Software
- **Tipo:** Exclusivamente documental, de inventariado, auditoría de privacidad y diagnóstico complementario (**0 cambios en código funcional**).
- **Archivos agregados:**
  - `docs/INVENTARIO_TECNICO.md`: Inventario maestro automatizado de los 18 archivos de Apps Script, módulos frontend SPA, mapa de dependencias, catálogo de 421 funciones y clasificación de duplicidades.
  - `CHANGELOG.md`: Registro centralizado de historial de cambios por etapa.
- **Archivos modificados:**
  - `GEMINI.md`: Incorporación de la Sección 13 (*Estándar de Ingeniería de Software de Carpeta Académica*: 18 principios obligatorios, estándar definitivo de documentación armonizado con Sección 6, organización progresiva CSS/HTML, distribución documental, arquitectura objetivo en 6 capas, metodología de 13 pasos y Definition of Done).
- **Diagnóstico y privacidad:**
  - Verificados los 18 archivos exportados de Apps Script con huellas SHA-256; resueltas 63/63 funciones privadas pendientes de la Etapa 9.1 (421 funciones, 0 colisiones).
  - Diagnosticado `InstalacionNumeroLista4a.gs` como instalador único sin referencias activas que contiene datos reales incrustados (propuesta de retiro seguro pendiente de autorización).
  - Detectado que `appscript.json` exportado contenía texto no JSON y requiere re-exportación; reportada revisión recomendada de `js/core/supabase-client.js` (clave `anon` pública).
  - Completado diagnóstico de rendimiento en `grades.gs`, `AttendanceMonthly.gs`, `PaymentsIntegration.gs`, `Enrollment.gs`, `AcademicV2.gs`, `DailyReport.gs` e `Instruments.gs`, y diseñada propuesta de instrumentación opt-in para la Etapa 9.2.B.

## [Etapa 9.1] — 06/12/2026 (`db44c9a`) — Cierre Documental Etapa 8 y Diagnóstico de Rendimiento
- **Tipo:** Diagnóstico, medición CDP (escritorio y móvil 4G simulado) y cierre documental de la Etapa 8.
- **Archivos modificados:** `GEMINI.md` (Sección 12: registro formal de aprobaciones de computadora y Samsung Galaxy A55 5G, 12/12 pruebas visuales, 7/7 autenticadas Chrome y certificado CA instalado).
- **Resultados clave:** Identificación de 18 problemas priorizados (`P-01` a `P-18`) en frontend (`7.01 MB` carga fría móvil 4G / `34.76 s`), Apps Script v46 y Google Sheets.

## [Etapa 8.4.F] — 06/12/2026 (`b523eab`) — Refinamiento Visual Móvil del Portal Familiar
- **Archivos modificados:** `js/vistas/familias.js`, `css/familias.css`, `GEMINI.md` (Sección 9 reglas 36–47).
- **Cambios:** Calendario semanal de Tareas permanente en 1 fila (`Lun`–`Vie`), filtro desplegable único `<select>`, tarjetas compactas legibles, Desempeño integral sin escala `E/B/R/A` ni contadores numéricos con tipografía `15px` y valoración a la derecha, y corrección definitiva de superposición del encabezado móvil (`0px`).

## [Entorno Multidispositivo] — 06/12/2026 (`992802f`) — Servidor Local Seguro LAN/HTTPS
- **Archivos modificados:** `GEMINI.md` (Sección 11) y herramienta local `scratch/local_server.js` (no rastreada).
- **Cambios:** Soporte `--lan --https` con detección dinámica de IPv4, SAN locales, instancia única y bloqueo estricto de archivos internos/privados.

## [Etapa 8.4.E] — 06/12/2026 (`18b21b3`) — Optimización de Carga y Actualización Automática del Portal Familiar
- **Archivos modificados:** `js/vistas/familias.js`, `css/familias.css`, `GEMINI.md` (Sección 10).
- **Cambios:** Corrección de actualización automática en Datos familiares y Mi cuenta (`familyRuntime.uiHooks`), caché en RAM multi-semana con TTL, deduplicación in-flight, protección contra respuestas fuera de orden y actualización dirigida de lista en Tareas.

## [Etapa 8.4 / 8.3 / 8.2 / 8] — 06/12/2026 (`0c62c5d`, `3be2b37`, `033f586`, `2b86204`, `7c477c4`, `1de8a45`)
- **Despliegue de backend:** Apps Script `v46`.
- **Cambios:** Integración integral de Evaluaciones Trimestrales en Portal Familiar, cuenta técnica aislada (`revisor.tecnico`), exclusión en servidor de calificaciones provisionales, reorganización en 5 pestañas familiares y 4 apartados de Calificaciones, y optimización visual del panel docente en 5 pestañas.
