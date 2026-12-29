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
