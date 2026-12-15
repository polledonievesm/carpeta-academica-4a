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
- **9.2.L**. Exportación parcial. Faltan respaldo integral, recuperación verificada y cierre anual seguro. Revisar el simulador de LockService y separar las evidencias de cada prueba.
- **9.2.M**. Índice docente y selector familiar parcial. Pendientes la consulta del ciclo seleccionado, la verificación del vínculo en servidor y el historial autorizado. Mantener bloqueada la consulta nueva hasta verificar permisos.
- **9.2.N**. La implementación visual de M-18 permanece como propuesta. Evaluar los modos automático, compacto, estándar y amplio por dispositivo sin cambiar la experiencia móvil vigente.
