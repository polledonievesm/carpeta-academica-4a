/**
 * ============================================================================
 * ARCHIVO: js/vistas/evaluaciones-trimestrales.js
 * MÓDULO: Módulo de Vista — Evaluaciones Trimestrales
 * PROPÓSITO GENERAL:
 *   Provee la lógica completa de la Single Page Application (SPA) para la gestión
 *   modular de las evaluaciones trimestrales: panel de seguimiento con avance en tiempo
 *   real, configuración de ponderaciones, selección de actividades, cálculo preliminar,
 *   captura individual y grupal, matriz de los 23 indicadores de desempeño integral,
 *   mensajes personalizados para familias, sincronización con Two-Phase Staged Persistence,
 *   cierre individual/grupal, bloqueo bidireccional, reapertura justificada e historial.
 * 
 * FECHA DE CREACIÓN: 27/11/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
 * 
 * ÍNDICE DE SECCIONES:
 *   1. Catálogos Institucionales y Constantes Canónicas.
 *   2. Estado Local en Memoria y Persistencia Local (STORAGE_KEYS).
 *   3. Navegación, Subvistas y Pestañas.
 *   4. Panel de Seguimiento y Métricas (Etapa 1 y 7B).
 *   5. Gestión y Selección de Actividades (Etapa 3).
 *   6. Motor de Cálculo y Vista Preliminar (Etapa 4).
 *   7. Captura Individual y Grupal (Etapa 5).
 *   8. Desempeño Integral (23 Indicadores) y Mensajes Familiares (Etapa 6).
 *   9. Motor de Sincronización Staged (Etapa 7A).
 *   10. Motor de Cierre, Bloqueo, Reapertura e Historial (Etapa 7B).
 *   11. Registro Desacoplado de Acciones en window.actions.
 * 
 * FUNCIONES PRINCIPALES:
 *   initEvaluacionesTrimestrales, renderSeguimientoTab, updateTrackingStats, renderTrackingTable,
 *   renderIndividualStudentView, renderResumenIndividual, calculateStudentFullEvaluation,
 *   getStudentClosureStatus, evalValidateStudentEligibilityClient, EvalClosureEngine,
 *   EvalSyncEngine, DesempenoEngine.
 * 
 * DEPENDENCIAS:
 *   window.actions (registro desacoplado), window.server (transporte RPC),
 *   window.dailyState, fullName, escapeHtml, toast.
 * 
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - 27/11/2026 (Creación inicial - Etapas 1 a 6): Estructura, panel, criterios, actividades,
 *     cálculo, captura, matriz de desempeño (23 indicadores) y mensajes familiares.
 *   - 27/11/2026 (Etapa 7A.3): Sincronización atómica por lotes con Two-Phase Staged Persistence,
 *     detección de versión vigente y migración segura de borradores.
 *   - 27/11/2026 (Etapa 7B: Cierre Trimestral Individual y Grupal):
 *     * Implementación de 'getStudentClosureStatus' y 'evalValidateStudentEligibilityClient'.
 *     * Creación de 'EvalClosureEngine' para cierre individual, grupal con vista previa, reapertura y auditoría.
 *     * Actualización del panel de seguimiento para reflejar los 5 estados obligatorios (total, incompletas,
 *       listas para cerrar, cerradas, en corrección) y porcentaje de avance.
 *     * Bloqueo visual e interactivo de celdas y controles en captura individual, grupal y pegado masivo.
 *     * Modales accesibles y botones táctiles optimizados (mínimo 44x44px).
 *   - 27/11/2026 (Etapa 7B.1: Correcciones Puntuales de Cierre y Reapertura):
 *     * Eliminación de simulaciones automáticas en producción: Sin sesión o desconectado, 'EvalClosureEngine'
 *       rechaza explícitamente sin mutar estados ni crear versiones ficticias.
 *     * Reconstrucción oficial del estado escolar: Implementación de 'hydrateTrimesterBundleFromServer',
 *       tomando al servidor como fuente definitiva e inmutable de la verdad.
 *     * Aislamiento de almacenamiento local: Claves de 'closureStore' aisladas por ciclo y grupo.
 *     * Respeto a versión cero: Eliminación de 'syncVersion || 1', validando numéricamente versiones enteras exactas.
 *     * Validación institucional en cliente: Verificación de cero cambios locales pendientes de sincronizar antes de cerrar.
 *     * Soporte de reapertura individual con trimestre cerrado: Alumno en corrección editable individualmente.
 *   - 27/11/2026 (Etapa 7B.2: Privacidad y Correcciones Finales):
 *     * Erradicación de datos personales: Eliminación de 'CANONICAL_STUDENTS_4A' y cualquier matrícula/CURP/nombre
 *       en archivos estáticos. Recuperación exclusiva vía servicios autenticados en tiempo de ejecución.
 *     * Cero actividades ficticias: Eliminación de 'CANONICAL_ACTIVITIES_4A' como respaldo automático en producción.
 *     * Hidratación robusta y aislamiento: 'hydrateTrimesterBundleFromServer' aísla versiones y solicitudes por
 *       ciclo, grupo y trimestre; previene que respuestas tardías sobrescriban la vista actual; hidrata calificaciones,
 *       desempeño y mensajes sin destruir borradores locales pendientes.
 *     * Idempotencia estable: Generación determinista de 'operacionId' conservada entre reintentos; actualización
 *       de alumnos cerrados en cierre grupal basada en resultados oficiales del servidor ('resData.cerradas').
 *   - 27/11/2026 (Etapa 7B.3: Ajuste Puntual de Compatibilidad y Privacidad):
 *     * Privacidad de almacenamiento local: Aislamiento estricto de namespace por identidad de usuario autenticado
 *       estable ('username || id || email') y ciclo/grupo. Prohibición de persistencia académica bajo usuario anónimo.
 *       Eliminación de migración automática de borradores ajenos. Limpieza íntegra del estado en memoria al
 *       cerrar o cambiar sesión.
 *     * Compatibilidad de recuperación: En 'hydrateTrimesterBundleFromServer', adaptación bidireccional de ponderaciones
 *       y porcentajes ('config.porcentajes[t]' y 'config.ponderaciones[t]'), recuperación de valores institucionales
 *       (valoresTareas, valoresConducta, valoresParticipacion, configAsistencia, ajustesAdmin) y adaptación de actividades
 *       a la estructura '{ weightMode, selectedIds, customWeights, exclusions, updatedAt }' bajo 'getTrimesterKey(t)'.
 *       Uso de indicadores reales de cambios pendientes '!evalState.hasUnsavedActivityChanges' y '!evalState.hasUnsavedChanges'.
 *     * Descarte de respuestas desfasadas: Verificación estricta de que el usuario autenticado que inició la petición
 *       coincida con el usuario activo al recibir la respuesta en hidratación, cierres y reaperturas.
 *     * Soporte de exclusiones individuales en cálculo: 'calculateTasksCriterion' respeta las actividades excluidas
 *       por alumno para no penalizarlo ni generar falsos pendientes.
 *   - 04/12/2026 (Etapa 7B.3 — Últimos Ajustes Bloqueantes):
 *     * Recuperación exacta de actividades en 'hydrateTrimesterBundleFromServer': Sustitución íntegra de
 *       selecciones, pesos y exclusiones desde el estado consolidado del servidor (incluyendo selecciones vacías
 *       o exclusiones eliminadas), respetando únicamente borradores locales pendientes legítimos.
 *     * Aislamiento completo de sesión: Implementación de 'resetEvalMemoryState' y 'clearEvalSession', limpiando
 *       historial ('historyStore'), deshacer ('lastDesempenoUndo'), referencias de alumnos seleccionados, versiones,
 *       secuencias de hidratación, filtros y estado de 'EvalSyncEngine' tanto al cerrar sesión como al cambiar
 *       directamente de usuario; suscripción a eventos 'carpeta-session-ended', 'carpeta-session-changed' y 'storage'.
 *     * Higiene de privacidad en localStorage: Eliminación de persistencia innecesaria de registros consolidados
 *       del servidor; únicamente se persisten borradores locales pendientes ('isDirty: true') y se depuran al sincronizar.
 *   - 04/12/2026 (Seguridad Transversal — Protección de Sesiones y Datos Escolares):
 *     * Integración con la generación monotónica de sesión ('getSessionGeneration' de state-api.js)
 *       en 'syncSessionState', 'hydrateTrimesterBundleFromServer', 'EvalSyncEngine' y 'EvalClosureEngine'
 *       para distinguir incluso dos sesiones consecutivas del mismo usuario y descartar toda respuesta tardía.
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Correcciones de Pruebas Manuales):
 *     * Recuperación autenticada automática de padrón oficial, actividades, evaluaciones (tareas,
 *       conducta, participación) y asistencia mediante 'ensureAcademicSourcesLoaded' con distinción
 *       de estados de carga, error y ausencia real de registros.
 *     * Resolución unificada del nombre real ('resolveStudentDisplayName') y metadatos en todas las
 *       subvistas (Seguimiento, Captura Grupal, Captura Individual, Cálculo Preliminar y Resumen).
 *     * Corrección de navegación exclusiva entre las 4 pestañas de Captura Individual sin pérdida
 *       de borradores y corrección de 'eval-authorize-subject'.
 *     * Determinación automática real del periodo vigente por calendario separando trimestre calendario,
 *       trimestre seleccionado para trabajar, estado de cierre y estado de publicación.
 *     * Estados de sincronización veraces (sin mostrar 'Guardado en Google Sheets' ni 'Configuración
 *       confirmada y sincronizada' sin confirmación real del servidor).
 *     * Sincronización contextual del encabezado superior ('syncEvalTopbarTitle').
 *   - 05/12/2026 (Modificación funcional puntual — Etapa 7B Corrección AUTH_ERROR de Grupo):
 *     * Incorporación de 'getNormalizedAcademicScope()' para enviar siempre el grupo canónico ('4A')
 *       y el ciclo escolar oficial en sincronización ('buildTrimesterBundle'), hidratación, historial,
 *       cierre individual, cierre grupal y reapertura, incluyendo 'cicloEscolar' y 'baseVersion' en
 *       'buildTrimesterBundle' y conservando intactas las claves de borradores locales.
 *   - 05/12/2026 (Modificación funcional puntual — Etapa 7B Recuperación de Calificaciones desde Borradores):
 *     * Normalización canónica del ciclo escolar ('evalNormalizeCycle_') unificando guiones tipográficos
 *       (en-dash '–', em-dash '—', signo menos '−') a guion ASCII '-' en 'getNormalizedAcademicScope' y
 *       'getActiveStoragePrefix', resolviendo la pérdida visual de calificaciones y autorizaciones tras recarga.
 *     * Búsqueda segura en memoria ('findScopedSubjectEntry' y 'findScopedTrimesterEntry') restringida al
 *       mismo ciclo y grupo autorizados, protegiendo borradores pendientes frente a hidratación o respuestas
 *       vacías del servidor sin alterar ni sobrescribir borradores reales en localStorage.
 *     * Corrección de precedencia y persistencia en ajustes manuales ('saveManualAdjustmentFromUI' con
 *       'isDirty: true', 'getStudentFieldData', 'renderCalculoPreliminar') y del contador de borradores
 *       en 'prepareDraftMigrationPreview' para contabilizar únicamente registros válidos no vacíos.
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Mejora de Cálculo Ponderado y Presentación):
 *     * Conversión automática sin redondeos intermedios ('computeCriterionMetrics'): Porcentaje obtenido =
 *       (calificación / 10) × ponderación; Aportación = calificación × (ponderación / 100); Calificación
 *       calculada = suma de aportaciones de rubros activos.
 *     * Eliminación de la suma implícita como cero para criterios pendientes o sin información y bloqueo
 *       de autorización definitiva mientras existan criterios obligatorios pendientes (causa raíz de 4.59/4.29).
 *     * Diferenciación visual explícita entre Calificación calculada, Ajustada por el docente y Definitiva
 *       autorizada, identificando sin alterar automáticamente calificaciones previas fuera de escala oficial (5–10 enteros).
 *     * Tabla de desglose ponderado de 5 columnas + origen/estado integrada en Captura Individual, Captura
 *       Grupal, Cálculo Preliminar y Resumen de Evaluación, soportando modalidades Asistida, Manual (por rubro)
 *       y Mixta con recálculo inmediato y solicitud explícita de nueva autorización ante modificaciones.
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Perfeccionamiento de Escala Oficial, Parciales y Cuadro de Honor):
 *     * Conservación simultánea y sin pérdida de precisión de: calificación calculada original exacta,
 *       calificación ajustada docente exacta, calificación definitiva exacta autorizada ('exactAuthorizedGrade')
 *       y calificación definitiva oficial entera 5–10 ('authorizedGrade' / 'officialGrade') reutilizando
 *       las columnas existentes de 'EvalCalificaciones' y 'EvalVersiones'.
 *     * Implementación de la regla institucional aprobada ('convertExactToOfficialGrade'): < 6.00 -> 5;
 *       >= 6.00 -> redondeo al entero más cercano (.50 sube, máx. 10), aplicable únicamente con 100% completo.
 *     * Corrección de acumulados parciales: cuando falta algún rubro obligatorio, se muestra 'Pendiente' como
 *       calificación definitiva y se separa el acumulado parcial (ej. 4.55 pts / 45.5% sobre 50% evaluado).
 *     * Incorporación del Cuadro de Honor trimestral compacto y contraíble ('HonorRollEngine') dentro del
 *       Panel de Seguimiento (solo uso docente), basado en promedio exacto de 4 campos autorizados, con
 *       distinción entre empate visual y empate real (sin desempate arbitrario) y estado Provisional/Definitivo.
 *     * Unificación de estados de guardado/sincronización sin contradicciones y correcciones visuales.
 *   - 05/12/2026 (Modificación funcional puntual — Etapa 7B Ajuste de Botones de Autorización):
 *     * Incorporación de estado unificado para botones de autorización individual, conjunta (4 campos)
 *       y grupal ('getStudentAuthorizationLockState', 'getSubjectAuthorizationButtonState',
 *       'getStudentJointAuthorizationState', 'updateStudentJointAuthorizeButtonUI',
 *       'getGroupAuthorizationState', 'updateGrupalAuthorizeButtonUI').
 *     * Corrección de 'eval-authorize-student' (asignación dinámica de data-id y respaldo a
 *       'evalState.indStudentId'), bloqueo de reautorización innecesaria en verde cuando todos los
 *       campos están autorizados, bloqueo de autorización conjunta con motivo explícito cuando
 *       existen criterios obligatorios pendientes (manteniendo la autorización individual de campos
 *       completos) y actualización inmediata sin recargar la página ante cualquier modificación.
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Optimización de Captura Grupal, Resumen e Impresión):
 *     * Reorganización de Captura Grupal en 4 vistas unificadas (Vista A. Calificaciones por campo con
 *       selector de captura rápida incluyendo Examen escrito, Vista B. Resumen general compacto,
 *       Vista C. Desempeño integral y Vista D. Mensajes familiares), eliminando duplicación de motores.
 *     * Matriz rápida tipo hoja de cálculo en Vista A: edición directa de rubros activos (Manual/Mixta/Asistida),
 *       cálculo en tiempo real a 3 decimales visuales conservando 6 internos, navegación estilo Excel
 *       (Tab/Shift+Tab/Enter/Shift+Enter/Flechas/Escape), seguimiento visual de fila/columna/celda activa
 *       estilo Pase de Lista Mensual, pegado masivo validado por ID oficial y modo ampliado.
 *     * Resumen general compacto con selector Exactas/Oficiales/Ambas, medallas del Cuadro de Honor
 *       reutilizando HonorRollEngine con precisión completa (consulta de precisión adicional ante empates
 *       visuales a 3 decimales y respeto de empates reales) y acceso discreto al detalle.
 *     * Ventana de configuración, vista previa interactiva e impresión institucional (Carta vertical/horizontal,
 *       optimizada para 35 alumnos, uso interno docente, sin publicación en Portal Familiar).
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Corrección de Modalidad Grupal y Filtro Independiente):
 *     * Separación explícita en Captura Grupal (Vista A) entre el selector de aplicación «Modalidad grupal»
 *       (Manual / Mixta / Asistida + botón «Aplicar modalidad al grupo») y el filtro visual no destructivo
 *       «Filtrar modalidad» (Todas / Solo Manual / Solo Mixta / Solo Asistida).
 *     * Incorporación de 'evaluateGroupModeChangeImpact', 'openApplyGroupModeModal', 'closeApplyGroupModeModal'
 *       y 'confirmApplyGroupMode': aplicación exclusiva al trimestre y campo seleccionados, excluyendo alumnos
 *       cerrados/publicados, conservando capturas manuales/ajustes/registros originales, advirtiendo y solicitando
 *       nueva autorización solo cuando el cambio altera cálculo o validez, y restableciendo el filtro a «Todas».
 *     * Mensaje explicativo en tabla cuando los filtros visuales arrojan 0 coincidencias ('eval-clear-grupal-filters').
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño, Simplificación y Optimización):
 *     * Encabezado compacto sin eyebrow ni botón redundante; sustitución del panel grande de trimestres por
 *       botones compactos T1 | T2 | T3 en la misma fila que las 4 secciones (Calificaciones por campo,
 *       Resumen general, Desempeño integral y Mensajes familiares) sin prefijos «Vista A..D».
 *     * Controles de filtro con etiquetas integradas internas en una sola fila; eliminación de la barra de
 *       acciones redundante y reubicación de «Ampliar» junto al contador «35 de 35 alumnos | Ampliar».
 *     * Eliminación de columna Autorización en Calificaciones por campo; formato numérico sin ceros sobrantes
 *       hasta 3 decimales ('EvaluacionEngine.formatGradeTrim') preservando 6 decimales internos.
 *     * Optimización de Desempeño integral (matriz estilo hoja de cálculo con 23 indicadores, navegación por
 *       teclado y resaltado fila/columna) y Mensajes familiares (Mensaje 1, 2 y 3 con límite 245 c/u y banco).
 *     * Guardado independiente («Guardar cambios» / «Descartar cambios») por sección con aviso ante cambios
 *       sin guardar y diferenciación veraz local vs Google Sheets.
 *     * Resumen general convertido en centro de revisión, autorización centralizada, accesos directos a
 *       pendientes, Cuadro de Honor, impresión y marcador visual «Entregar evaluaciones a tutores» (Etapa 7C).
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Reorganización Funcional y Optimización Multidispositivo):
 *     * Retiro de la pestaña «Cálculo preliminar» del menú principal conservando íntegro el motor de cálculo
 *       y ofreciendo consulta contextual del desglose ('openGradeBreakdownModal') desde Captura y Resumen general.
 *     * Adaptación automática multidispositivo ('resolveAdaptiveCaptureMode' y 'handleResponsiveCaptureAdaptation'):
 *       computadora/tableta amplia muestran exclusivamente «Captura grupal»; celular/tableta estrecha muestran
 *       exclusivamente «Captura individual», preservando alumno, trimestre, campo, sección y borradores al rotar.
 *     * Promoción de «Resumen general» como pestaña principal única con centro de revisión, autorización, cierre,
 *       impresión y preparación de entrega exclusivamente grupal ('evaluateStudentReportReadiness' y botón único
 *       «Enviar calificaciones a tutores» protegido en Etapa 7B sin botones de entrega individual).
 *     * Transformación del «Panel de seguimiento» en informe estadístico grupal del trimestre (KPIs, rendimiento
 *       académico con gráficos, tabla de posiciones y Cuadro de Honor, asistencia/puntualidad, tareas/actividades
 *       y conducta/participación) sin repetir controles de captura, autorización ni entrega.
 *     * Integración dinámica de Asistencia y Puntualidad desde Pase de lista en el motor de cálculo y captura
 *       cuando sus ponderaciones superan 0%, respetando A/F/R/J, excluyendo días sin clases y jamás convirtiendo
 *       registros faltantes en cero.
 *     * Optimización de Captura individual (3 secciones: Calificaciones por campo, Desempeño integral y 3 Mensajes
 *       familiares con banco y límite 245 c/u + guardado/descarte independiente y objetivos táctiles >= 44×44 px).
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Optimización Visual y Estadística del Panel de Seguimiento):
 *     * Unificación del encabezado superior ('syncEvalTopbarHeader') eliminando títulos duplicados y moviendo
 *       estado de sincronización, Borradores, Sincronizar y Actualizar a .topbar exclusivamente mientras la
 *       vista Evaluaciones Trimestrales está activa (restauración limpia al cambiar a otro módulo).
 *     * Retiro del contenedor redundante de cabecera del informe en Panel de seguimiento; 8 KPIs compactos
 *       en una sola fila (incluyendo Días efectivos de clase).
 *     * Distribución en 3 columnas (Rendimiento académico compacto con Promedio general al final, Asistencia y
 *       puntualidad en 3 bloques: general, mensual y Top 10 mayores inasistencias F+J, y Tabla de posiciones Top 10
 *       vertical compacta preservando Cuadro de Honor exacto).
 *     * Rediseño centrado en alumnos únicos para Tareas y actividades (umbrales autorizados: >=80% Verde,
 *       1%–79.9% Amarillo, 0% Rojo, sin tareas revisadas aparte), Conducta y participación (clasificación
 *       única por alumno según puntos medios institucionales, sin registros aparte) y nuevo Top 10 de alumnos
 *       que requieren mayor seguimiento (promedio equitativo de dimensiones con registros disponibles).
 *   - 05/12/2026 (Modificación funcional — Etapa 7B Validación Final, Cierre y Contratos):
 *     * Alineación estricta de 'evalValidateStudentEligibilityClient' exigiendo 4 campos autorizados (escala
 *       oficial sin criterios pendientes), 23 indicadores revisados, los 3 mensajes familiares completos (<=245 c/u)
 *       y cero cambios locales pendientes (incluyendo actividades).
 *     * Corrección de serialización e hidratación de mensajes en 'buildTrimesterBundle' y 'hydrateTrimesterBundleFromServer':
 *       envío retrocompatible con Apps Script v39 ('mensaje' principal <=245 + 'mensajes' [3 espacios] + 'estadoRevision'
 *       real 'revisado'/'pendiente') e hidratación que reconstruye los 3 mensajes cuando el servidor los devuelve y
 *       conserva espacios locales no vacíos ante respuestas legadas de un solo campo.
 *     * Eliminación de simulación implícita en 'EvalSyncEngine.syncTrimesterBatch' fuera de modo prueba,
 *       registro de confirmación real en 'serverConfirmedBundleByScope' y actualización inmediata de Resumen general.
 *     * Corrección de 'ReferenceError' latente en 'EvalClosureEngine.closeIndividual' y 'reopenIndividual'
 *       (sustitución de llamada inexistente 'renderIndividualStudentView' por 'renderCapturaIndividual'),
 *       registro del usuario autenticado real en 'historyStore' y actualización inmediata de Resumen general,
 *       Captura grupal y Captura individual tras cierre o reapertura.
 *   - 06/12/2026 (Modificación funcional — Etapa 7B Corrección de Estados y Avance en Resumen general):
 *     * Separación estricta de los 4 estados generales del alumno en 'evaluateStudentReportReadiness':
 *       INCOMPLETO (gris, solo requisitos académicos pendientes sin usar cierre ni sincronización como motivo),
 *       COMPLETO (verde, «Listo para cierre grupal»), CERRADO (azul, tras confirmación real del servidor) y
 *       PUBLICADO (verde, reservado para Etapa 7C).
 *     * Corrección del contador superior de avance en 'evaluateGroupDeliveryReadiness' y 'renderResumenGeneralTab':
 *       contabiliza alumnos completos, cerrados y publicados sin duplicidades sobre el padrón completo con
 *       porcentaje a 2 decimales (p. ej. 1 de 35 = 2.86%) separado del estado de sincronización.
 *     * Actualización del filtro de Resumen general (Todos, Incompletos, Completos, Cerrados, Publicados) sin
 *       alterar contadores globales; eliminación de botones de cierre individual y bloqueo del cierre parcial en UI,
 *       restringiendo el cierre a modalidad grupal 'trimestre_completo' habilitada únicamente con 100% completos y
 *       sincronizados; botón «Enviar calificaciones a tutores» mantenido bloqueado en Etapa 7B.
 *   - 06/12/2026 (Modificación funcional — Etapa 7C Publicación Grupal a Tutores):
 *     * Incorporación de 'evalState.publicationStore', hidratación de 'bundle.publicacionVigente' y habilitación
 *       controlada del botón único grupal «Enviar calificaciones a tutores» exclusivamente cuando el 100% del padrón
 *       está completo, autorizado, cerrado, sincronizado, con versión consolidada en servidor y autorización docente.
 *     * Ventana compacta de confirmación ('#evalGroupPublishModal', cero escrituras al abrir o cancelar),
 *       servicio 'EvalClosureEngine.publishGroup' (invocando 'publishTrimesterGroup' con idempotencia y transición
 *       CERRADO -> PUBLICADO únicamente tras confirmación real del servidor), metadatos de versión/fecha/usuario
 *       publicados, prevención de envíos duplicados y soporte de nueva publicación grupal tras correcciones.
 *   - 06/12/2026 (Modificación funcional — Etapa 8.3 Corrección de Fechas Institucionales):
 *     * 'buildTrimesterBundle' envía 'fechaInicio'/'fechaFin' (conservando compatibilidad con 'inicio'/'fin')
 *       y el mapa validado 'periodosFechas' (T1, T2, T3) desde «Criterios y periodos» para mantener sincronizados
 *       'EvalConfig' y 'PeriodosEvaluacion' sin sobrescribir fechas válidas con cadenas vacías.
 *     * 'hydrateTrimesterBundleFromServer' hidrata 'fechaInicio'/'fechaFin' y 'bundle.periodosInstitucionales'
 *       sin destruir borradores locales pendientes ni sobrescribir fechas válidas con valores vacíos.
 *     * 'validatePeriods' valida fechas calendario reales (rechazando fechas inexistentes y rangos superpuestos).
 *   - 06/12/2026 (Modificación funcional y de seguridad — Etapa 8.3 Correcciones previas a v46):
 *     * Control explícito del guardado del calendario institucional ('evalState.calendarDatesPendingEdit',
 *       'evalState.calendarDatesAuthorizedForSync' y 'evalState.calendarBaseActualizadoEn'): únicamente al
 *       guardar explícitamente desde «Criterios y periodos» se envía 'actualizarCalendarioInstitucional: true',
 *       'origenCalendario: "criterios_y_periodos"', 'calendarioBaseActualizadoEn' y 'periodosFechas'. Las
 *       sincronizaciones ordinarias de calificaciones/indicadores/mensajes nunca modifican el calendario.
 * ============================================================================
 */

(function () {
  'use strict';

  const safeEscapeHtml = (v) => (typeof window !== 'undefined' && typeof window.escapeHtml === 'function')
    ? window.escapeHtml(v)
    : String(v ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const escapeHtml = safeEscapeHtml;

  // Claves para persistencia local y borradores (preparado para sincronizar con backend)
  const STORAGE_KEYS = {
    config: 'carpeta_eval_config_v2',
    draft: 'carpeta_eval_draft_v2',
    evals: 'carpeta_eval_records_v2',
    activitySelection: 'carpeta_eval_act_selection_v3',
    activityDraft: 'carpeta_eval_act_draft_v3',
    adjustments: 'carpeta_eval_adjustments_v4',
    captura: 'carpeta_eval_captura_v5',
    desempeno: 'carpeta_eval_desempeno_v6',
    mensajes: 'carpeta_eval_mensajes_v6',
    bancoMensajes: 'carpeta_eval_banco_mensajes_v6',
    syncMetadata: 'carpeta_eval_sync_meta_v7',
    closureStore: 'carpeta_eval_closure_v8'
  };

  // =========================================================================
  // CATÁLOGOS INSTITUCIONALES DE DESEMPEÑO INTEGRAL Y MENSAJES (ETAPA 6)
  // =========================================================================

  const CATEGORIAS_DESEMPENO = [
    { id: 'academico', nombre: 'Desempeño académico', icono: '📚', total: 4 },
    { id: 'habitos', nombre: 'Hábitos y responsabilidad escolar', icono: '📝', total: 9 },
    { id: 'conducta', nombre: 'Conducta y convivencia', icono: '🤝', total: 8 },
    { id: 'asistencia', nombre: 'Asistencia y puntualidad', icono: '⏰', total: 2 }
  ];

  const INDICADORES_DESEMPENO = [
    // Desempeño académico — 4 indicadores
    { id: 'acad_lectura', numero: 1, nombre: 'Lectura y comprensión', categoria: 'academico', categoriaNombre: 'Desempeño académico' },
    { id: 'acad_escritura', numero: 2, nombre: 'Escritura y ortografía', categoria: 'academico', categoriaNombre: 'Desempeño académico' },
    { id: 'acad_matematicas', numero: 3, nombre: 'Habilidades matemáticas', categoria: 'academico', categoriaNombre: 'Desempeño académico' },
    { id: 'acad_contenidos', numero: 4, nombre: 'Comprensión de contenidos', categoria: 'academico', categoriaNombre: 'Desempeño académico' },

    // Hábitos y responsabilidad escolar — 9 indicadores
    { id: 'hab_tareas', numero: 5, nombre: 'Cumplimiento de tareas', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_actividades', numero: 6, nombre: 'Finalización de actividades', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_completos', numero: 7, nombre: 'Entrega de trabajos completos', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_materiales', numero: 8, nombre: 'Materiales escolares completos', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_limpieza', numero: 9, nombre: 'Limpieza y presentación de trabajos', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_indicaciones', numero: 10, nombre: 'Seguimiento de indicaciones', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_autonomia', numero: 11, nombre: 'Organización y autonomía', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_concentracion', numero: 12, nombre: 'Atención y concentración', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },
    { id: 'hab_participacion', numero: 13, nombre: 'Participación activa', categoria: 'habitos', categoriaNombre: 'Hábitos y responsabilidad escolar' },

    // Conducta y convivencia — 8 indicadores
    { id: 'cond_companeros', numero: 14, nombre: 'Respeto a sus compañeros', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_docente', numero: 15, nombre: 'Respeto al docente', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_acuerdos', numero: 16, nombre: 'Cumplimiento de acuerdos', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_autorregulacion', numero: 17, nombre: 'Autorregulación emocional y conductual', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_conflictos', numero: 18, nombre: 'Resolución pacífica de conflictos', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_colaborativo', numero: 19, nombre: 'Trabajo colaborativo', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_actitud', numero: 20, nombre: 'Actitud y disposición para aprender', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },
    { id: 'cond_mobiliario', numero: 21, nombre: 'Cuidado del mobiliario escolar', categoria: 'conducta', categoriaNombre: 'Conducta y convivencia' },

    // Asistencia y puntualidad — 2 indicadores
    { id: 'asis_regular', numero: 22, nombre: 'Asistencia regular', categoria: 'asistencia', categoriaNombre: 'Asistencia y puntualidad' },
    { id: 'asis_puntualidad', numero: 23, nombre: 'Puntualidad', categoria: 'asistencia', categoriaNombre: 'Asistencia y puntualidad' }
  ];

  const NIVELES_DESEMPENO = {
    E: { code: 'E', label: 'Excelente', color: '#1b7c4b', bg: '#e8f5e9', border: '#a5d6a7', badgeClass: 'eval-pill-e' },
    B: { code: 'B', label: 'Bueno', color: '#b45309', bg: '#fef3c7', border: '#fcd34d', badgeClass: 'eval-pill-b' },
    R: { code: 'R', label: 'Regular', color: '#c2410c', bg: '#ffedd5', border: '#fed7aa', badgeClass: 'eval-pill-r' },
    A: { code: 'A', label: 'Requiere apoyo', color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', badgeClass: 'eval-pill-a' }
  };

  const BANCO_MENSAJES_DEFAULT = [
    { id: 'rec_gen_e', category: 'general', level: 'E', text: 'Demuestra un desempeño integral sobresaliente, gran compromiso con su aprendizaje y una actitud colaborativa ejemplar. ¡Felicidades!', approved: false, status: 'propuesta', active: true },
    { id: 'rec_gen_b', category: 'general', level: 'B', text: 'Muestra un buen aprovechamiento académico y responsabilidad constante. Con mayor constancia en sus hábitos alcanzará la excelencia.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_gen_r', category: 'general', level: 'R', text: 'Presenta avances en sus aprendizajes, aunque requiere mayor concentración y seguimiento de hábitos escolares para consolidar sus metas.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_gen_a', category: 'general', level: 'A', text: 'Requiere apoyo constante en el hogar para reforzar contenidos básicos, entrega puntual de actividades y atención en el aula escolar.', approved: false, status: 'propuesta', active: true },

    { id: 'rec_acad_e', category: 'formativo', level: 'E', text: 'Excelente comprensión lectora y razonamiento lógico-matemático. Expresa sus ideas con claridad y fundamenta adecuadamente su trabajo.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_acad_b', category: 'formativo', level: 'B', text: 'Buen desempeño en las actividades académicas. Se sugiere reforzar la ortografía y la práctica diaria de lectura comprensiva en casa.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_acad_r', category: 'formativo', level: 'R', text: 'Avanza a su propio ritmo en los contenidos escolares; es importante repasar operaciones matemáticas básicas y lectura en el hogar.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_acad_a', category: 'formativo', level: 'A', text: 'Se requiere acompañamiento diario en lectura, escritura y cálculo matemático para alcanzar los aprendizajes esperados del grado escolar.', approved: false, status: 'propuesta', active: true },

    { id: 'rec_hab_e', category: 'habitos', level: 'E', text: 'Sus hábitos de estudio, puntualidad en tareas y esmero en la presentación de sus trabajos escolares son sumamente destacados. ¡Bravo!', approved: false, status: 'propuesta', active: true },
    { id: 'rec_hab_b', category: 'habitos', level: 'B', text: 'Cumple habitualmente con sus materiales y tareas escolares. Mantener el orden y la constancia fortalecerá aún más su autonomía escolar.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_hab_r', category: 'habitos', level: 'R', text: 'Es fundamental supervisar diariamente la entrega de tareas completas y la organización de sus útiles escolares antes de salir a la escuela.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_hab_a', category: 'habitos', level: 'A', text: 'Requiere apoyo prioritario en la entrega oportuna de tareas, cuidado de sus materiales escolares y seguimiento de indicaciones diarias.', approved: false, status: 'propuesta', active: true },

    { id: 'rec_cond_e', category: 'conducta', level: 'E', text: 'Excelente conducta, empatía y trato respetuoso hacia sus compañeros y docente. Contribuye activamente a una sana convivencia en el aula.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_cond_b', category: 'conducta', level: 'B', text: 'Mantiene una convivencia pacífica y respetuosa en el aula. Continúa fomentando la resolución dialogada de desacuerdos cotidianos.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_cond_r', category: 'conducta', level: 'R', text: 'Debe trabajar en la autorregulación de sus emociones e impulsos para convivir en armonía y respetar los acuerdos de convivencia escolar.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_cond_a', category: 'conducta', level: 'A', text: 'Se requiere diálogo constante en familia sobre el respeto a las reglas del aula, escucha atenta y resolución pacífica de conflictos.', approved: false, status: 'propuesta', active: true },

    { id: 'rec_asis_e', category: 'asistencia', level: 'E', text: 'Asistencia perfecta y puntualidad intachable durante todo el trimestre. Su presencia continua favorece ampliamente su progreso escolar.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_asis_b', category: 'asistencia', level: 'B', text: 'Asistencia regular y puntual. Continuar procurando no faltar a clases para no perder la secuencia didáctica de los proyectos escolares.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_asis_r', category: 'asistencia', level: 'R', text: 'Registra retardos o ausencias intermitentes. Es necesario mejorar la puntualidad al inicio de la jornada escolar matutina.', approved: false, status: 'propuesta', active: true },
    { id: 'rec_asis_a', category: 'asistencia', level: 'A', text: 'Las inasistencias reiteradas afectan notablemente su ritmo de aprendizaje. Se exhorta a garantizar su asistencia diaria a la escuela.', approved: false, status: 'propuesta', active: true }
  ];

  // Catálogo de criterios de evaluación institucionales con su propuesta inicial
  const CRITERIOS_CATALOGO = [
    { id: 'tareas', nombre: 'Tareas', desc: 'Cumplimiento, calidad y entrega de actividades asignadas', defaultPct: 50 },
    { id: 'actividades', nombre: 'Actividades en clase', desc: 'Trabajos y ejercicios realizados durante la jornada escolar', defaultPct: 0 },
    { id: 'examen', nombre: 'Examen escrito', desc: 'Evaluaciones escritas trimestrales por campo formativo', defaultPct: 30 },
    { id: 'conducta', nombre: 'Conducta', desc: 'Convivencia, seguimiento de acuerdos y autorregulación escolar', defaultPct: 10 },
    { id: 'participacion', nombre: 'Participación', desc: 'Aportaciones y colaboraciones en clases y proyectos', defaultPct: 10 },
    { id: 'asistencia', nombre: 'Asistencia', desc: 'Porcentaje de asistencia regular registrada en el periodo', defaultPct: 0 },
    { id: 'puntualidad', nombre: 'Puntualidad', desc: 'Llegadas a tiempo al inicio de la jornada escolar', defaultPct: 0 }
  ];

  // Configuración inicial por defecto (propuesta editable)
  // 14/12/2026 · Compartir la referencia SEQ y mantener el guardado institucional existente.
  function createDefaultConfig() {
    const seq=window.CarpetaCalendarConfig?.getDefaults()?.trimesters;
    return {
      cicloEscolar: '2026-2027',
      grupo: '4.° A',
      zonaHoraria: 'America/Cancun',
      modoPeriodo: 'auto', // 'auto' | 'manual'
      ajusteManualTrimester: 1,
      periodos: {
        1: { id: 1, nombre: 'Primer Trimestre', inicio: seq?.[1].start || '2026-08-31', fin: seq?.[1].end || '2026-11-30', estado: 'in-progress' },
        2: { id: 2, nombre: 'Segundo Trimestre', inicio: seq?.[2].start || '2026-12-01', fin: seq?.[2].end || '2027-03-31', estado: 'pending' },
        3: { id: 3, nombre: 'Tercer Trimestre', inicio: seq?.[3].start || '2027-04-01', fin: seq?.[3].end || '2027-07-09', estado: 'pending' }
      },
      porcentajes: {
        1: { tareas: 50, actividades: 0, examen: 30, conducta: 10, participacion: 10, asistencia: 0, puntualidad: 0 },
        2: { tareas: 50, actividades: 0, examen: 30, conducta: 10, participacion: 10, asistencia: 0, puntualidad: 0 },
        3: { tareas: 50, actividades: 0, examen: 30, conducta: 10, participacion: 10, asistencia: 0, puntualidad: 0 }
      },
      valoresTareas: {
        entregada: 100,
        incompleta: 50,
        tarde: 80,
        noEntregada: 0,
        pendiente: null // Sin valoración definitiva
      },
      valoresConducta: {
        excelente: 100,
        adecuada: 80,
        requiereApoyo: 60
      },
      valoresParticipacion: {
        alta: 100,
        media: 75,
        nula: 0
      },
      updatedAt: new Date().toISOString(),
      version: 1
    };
  }

  // =========================================================================
  // PROTECCIÓN ESTRICTA DE DATOS PERSONALES (ETAPA 7B.2)
  // Prohibido almacenar padrones de alumnos, nombres, CURP o matrículas en
  // archivos JavaScript estáticos o públicos.
  // El padrón escolar y las actividades académicas se obtienen EXCLUSIVAMENTE
  // mediante servicios autenticados en tiempo de ejecución (state.students / backend).
  // Cero actividades ficticias en producción.
  // =========================================================================

  // Estado local en memoria de la vista (inicializado con estructuras limpias seguras)
  const evalState = {
    trimester: 1, // Se actualiza automáticamente al trimestre vigente por calendario al abrir la vista
    userSelectedTrimester: false,
    activeTab: 'seguimiento', // 'seguimiento' | 'seleccion-actividades' | 'captura-grupal' | 'captura-individual' | 'criterios'
    configTrimesterTab: 1, // Trimestre de trabajo en Criterios
    searchQuery: '',
    statusFilter: '',
    _activePrefix: null,
    _activeSessionGen: null,
    sourcesState: {
      students: 'idle', // 'idle' | 'loading' | 'loaded' | 'error'
      activities: 'idle',
      bundle: 'idle',
      errorMessage: null
    },
    serverConfirmedBundleByScope: {},
    config: createDefaultConfig(),
    hasUnsavedChanges: false,
    evaluations: {},

    // Estado del Cuadro de Honor trimestral (Panel de Seguimiento - solo uso docente)
    honorRollCollapsed: false,
    honorRollHighPrecision: false,

    // Estado específico de la Etapa 3 (Selección de actividades)
    activityFilters: {
      search: '',
      field: '',
      type: '',
      status: 'all', // 'all' | 'selected' | 'excluded'
      dateStart: '',
      dateEnd: ''
    },
    activitySelections: {},
    hasUnsavedActivityChanges: false,

    // Estado específico de la Etapa 4 (Motor de cálculo y vista preliminar)
    selectedStudentId: null,
    selectedSubject: 'Lenguajes',
    calcMode: 'mixta',
    manualAdjustments: {},

    // Estado específico de la Etapa 5 y 7B (Captura individual y grupal optimizada en 4 vistas)
    grupalSubview: 'criterios', // 'criterios' (Vista A) | 'resumen' (Vista B) | 'desempeno' (Vista C) | 'mensajes' (Vista D)
    grupalQuickRubric: 'all', // 'all' | 'examen-4-campos' | id de rubro activo ('tareas' | 'examen' | 'conducta' | 'participacion' | ...)
    grupalSearch: '',
    grupalStatusFilter: 'all', // 'all' | 'pending' | 'calculated' | 'authorized' | 'adjusted'
    grupalSubject: 'Lenguajes',
    grupalTargetMode: 'mixta', // Modalidad seleccionada para aplicar al grupo: 'manual' | 'mixta' | 'asistida'
    grupalMode: 'all', // Filtro visual no destructivo: 'all' | 'manual' | 'mixta' | 'asistida'
    resumenDisplayMode: 'both', // 'both' | 'exact' | 'official'
    resumenHighPrecision: false,
    isExpandedMode: false,
    sectionDirty: { criterios: false, desempeno: false, mensajes: false },
    pendingFocusStudentId: null,
    printConfig: {
      gradeType: 'both', // 'exact' | 'official' | 'both'
      showTop3: true,
      orientation: 'portrait', // 'portrait' | 'landscape'
      paperSize: 'letter'
    },
    indStudentId: null,
    indSubtab: 'academicas', // 'academicas' | 'desempeno' | 'mensaje' | 'resumen'
    capturaStore: {},
    hasUnsavedCaptura: false,

    // Estado específico de la Etapa 6 (Desempeño integral y mensajes personalizados)
    desempenoStore: { 1: {}, 2: {}, 3: {} },
    mensajesStore: { 1: {}, 2: {}, 3: {} },
    bancoMensajesStore: JSON.parse(JSON.stringify(BANCO_MENSAJES_DEFAULT)),
    hasUnsavedDesempeno: false,
    hasUnsavedMensajes: false,
    desempenoCategoryFilter: 'all',
    desempenoIndicatorFilter: 'all',
    desempenoLevelFilter: 'all',
    bancoSearch: '',
    bancoCategory: 'all',
    bancoLevel: 'all',
    lastDesempenoUndo: null,

    // Estado específico de la Etapa 7B y 7C (Cierre trimestral, publicación grupal, reapertura e historial)
    closureStore: { 1: {}, 2: {}, 3: {} },
    publicationStore: { 1: null, 2: null, 3: null },
    historyStore: [],
    historyMetaByScope: {},
    bundleCacheByScope: {},
    selectedClosureStudentId: null,
    groupCloseMode: 'trimestre_completo',
    syncVersions: {},

    // Estado de reorganización multidispositivo, Resumen general independiente y asistencia trimestral (Etapa 7B)
    resumenSearch: '',
    resumenStatusFilter: 'all',
    indFieldFilter: 'all',
    lastAdaptiveCaptureMode: null,
    attendanceMonthlyCache: {},
    attendanceLoadState: { 1: 'idle', 2: 'idle', 3: 'idle' }
  };

  /**
   * Obtiene la fecha actual en la zona horaria oficial de Quintana Roo (Cancún)
   * @returns {string} Fecha en formato YYYY-MM-DD
   */
  function getTodayCancunDate() {
    if (typeof todayCancun === 'function') {
      try { return todayCancun(); } catch (e) {}
    }
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Cancun'
      }).formatToParts(new Date()).reduce((a, p) => (a[p.type] = p.value, a), {});
      return `${parts.year}-${parts.month}-${parts.day}`;
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  /**
   * Determina automáticamente el trimestre escolar actual según las fechas configuradas
   * y la zona horaria de Quintana Roo, o el ajuste administrativo
   * @returns {number} 1, 2 o 3
   */
  function determineCurrentTrimester(cfg = evalState.config) {
    if (!cfg) return 1;
    if (cfg.modoPeriodo === 'manual' && cfg.ajusteManualTrimester) {
      return Number(cfg.ajusteManualTrimester) || 1;
    }

    const today = getTodayCancunDate();
    const p1 = cfg.periodos?.[1];
    const p2 = cfg.periodos?.[2];
    const p3 = cfg.periodos?.[3];

    if (p1 && today >= p1.inicio && today <= p1.fin) return 1;
    if (p2 && today >= p2.inicio && today <= p2.fin) return 2;
    if (p3 && today >= p3.inicio && today <= p3.fin) return 3;

    // Si está entre periodos o después
    if (p1 && p2 && today > p1.fin && today < p2.inicio) return 1; // En cierre de T1
    if (p2 && p3 && today > p2.fin && today < p3.inicio) return 2; // En cierre de T2
    if (p3 && today > p3.fin) return 3; // En cierre anual / T3

    return 1;
  }

  /**
   * TÍTULO: Cálculo del estado calendario real de un trimestre según la fecha actual
   * NOMBRE TÉCNICO: getCalendarPeriodStatus
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Compara la fecha vigente en Quintana Roo contra las fechas [inicio, fin] configuradas
   *   para el trimestre solicitado, sin alterar estados de cierre ni de publicación.
   *
   * PARA QUÉ SIRVE:
   *   Separar el estado calendario del trimestre respecto al cierre y publicación oficiales.
   *
   * PARÁMETROS:
   *   @param {number} trimesterNum Número de trimestre (1, 2 o 3).
   *   @param {Object} [cfg=evalState.config] Configuración vigente de periodos.
   * RESULTADO:
   *   @return {{ code: string, cssStatus: string, label: string }}
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function getCalendarPeriodStatus(trimesterNum, cfg = evalState.config) {
    const t = Number(trimesterNum) || 1;
    const p = cfg?.periodos?.[t];
    if (!p || !p.inicio || !p.fin) {
      return { code: 'pending', cssStatus: 'pending', label: 'Sin fechas definidas' };
    }
    const today = getTodayCancunDate();
    if (today >= p.inicio && today <= p.fin) {
      return { code: 'in-progress', cssStatus: 'in-progress', label: 'En curso (calendario)' };
    }
    if (today > p.fin) {
      return { code: 'ended', cssStatus: 'review', label: 'Periodo concluido' };
    }
    return { code: 'pending', cssStatus: 'pending', label: 'Próximo (calendario)' };
  }

  /**
   * TÍTULO: Resumen independiente de cierre y publicación de un trimestre
   * NOMBRE TÉCNICO: getTrimesterClosureSummary
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Calcula por separado el estado de cierre oficial y el estado de publicación de las
   *   evaluaciones de un trimestre, garantizando que el avance del calendario nunca cierre
   *   ni publique automáticamente un trimestre anterior.
   *
   * PARÁMETROS:
   *   @param {number} trimesterNum Número de trimestre (1, 2 o 3).
   * RESULTADO:
   *   @return {{ closureCode: string, closureLabel: string, publicationLabel: string, closedCount: number, totalCount: number }}
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function getTrimesterClosureSummary(trimesterNum) {
    const t = Number(trimesterNum) || 1;
    const students = getStudentsList();
    const totalCount = students.length;
    let closedCount = 0;
    students.forEach(s => {
      if (getStudentClosureStatus(s.id, t).isClosed) closedCount++;
    });

    const explicitClosed = evalState.config?.periodos?.[t]?.estado === 'completed' ||
      evalState.config?.periodos?.[t]?.estado === 'cerrado';
    let closureCode = 'open';
    let closureLabel = 'Evaluaciones abiertas';
    if (explicitClosed || (totalCount > 0 && closedCount === totalCount)) {
      closureCode = 'closed';
      closureLabel = 'Evaluaciones cerradas';
    } else if (closedCount > 0) {
      closureCode = 'partial';
      closureLabel = `Cierre parcial (${closedCount}/${totalCount})`;
    }

    const isPublished = Boolean(evalState.config?.periodos?.[t]?.publicado === true);
    const publicationLabel = isPublished ? 'Publicada' : 'Sin publicar';
    return { closureCode, closureLabel, publicationLabel, closedCount, totalCount };
  }

  // =========================================================================
  // PRIVACIDAD Y AISLAMIENTO DE BORRADORES EN LOCALSTORAGE (ETAPA 7B.3)
  // Conforme a la Sección 7 de GEMINI.md, el almacenamiento local se aísla por
  // espacio de nombres (namespace) del usuario autenticado, ciclo y grupo.
  // IMPORTANTE: Este prefijo actúa como delimitador de sesión y ámbito escolar
  // en el cliente para evitar colisiones y fugas; NO constituye cifrado criptográfico.
  // =========================================================================
  /**
   * TÍTULO: Normalización canónica del identificador de grupo escolar en cliente
   * NOMBRE TÉCNICO: evalNormalizeGroup_
   * FECHA DE CREACIÓN: 04/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Normaliza diacríticos y elimina puntos, espacios y caracteres no alfanuméricos
   *   para producir el identificador canónico del grupo (ej. '4.° A', '4.º A', '4°A', '4.A' -> '4A').
   *
   * PARÁMETROS: @param {string} rawGroup Representación visual o técnica del grupo.
   * RESULTADO: @return {string} Identificador canónico en mayúsculas.
   * HISTORIAL DE MODIFICACIONES:
   *   - 04/12/2026: Creación inicial para aislamiento de prefijos.
   *   - 05/12/2026 (Etapa 7B Corrección AUTH_ERROR): Normalización Unicode NFD consistente con el backend.
   */
  function evalNormalizeGroup_(rawGroup) {
    const raw = String(rawGroup || '4A');
    const noDiacritics = (typeof raw.normalize === 'function')
      ? raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      : raw;
    return noDiacritics.toUpperCase().replace(/[^A-Z0-9]/g, '') || '4A';
  }

  /**
   * TÍTULO: Normalización canónica del ciclo escolar en cliente
   * NOMBRE TÉCNICO: evalNormalizeCycle_
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Sustituye guiones tipográficos (en-dash '–', em-dash '—', signo menos '−') por guion ASCII '-'
   *   y elimina espacios alrededor del separador (ej. '2026–2027', '2026 - 2027' -> '2026-2027').
   *
   * PARA QUÉ SIRVE:
   *   Evitar desajustes entre el ciclo proveniente de Google Sheets ('2026–2027' con en-dash) y
   *   las claves de borradores locales y sesiones ('2026-2027' con guion ASCII).
   *
   * POR QUÉ SE CREÓ:
   *   Corregir la pérdida visual de calificaciones y estados de autorización al recargar tras
   *   normalizar el ámbito académico (Etapa 7B).
   *
   * PARÁMETROS: @param {string} rawCycle Cadena del ciclo escolar.
   * RESULTADO: @return {string} Ciclo escolar canónico en formato 'AAAA-AAAA'.
   * DEPENDENCIAS: Ninguna.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function evalNormalizeCycle_(rawCycle) {
    const cleaned = String(rawCycle || '2026-2027')
      .trim()
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/\s*-\s*/g, '-');
    return cleaned || '2026-2027';
  }

  /**
   * TÍTULO: Resolución del ámbito académico normalizado (ciclo escolar y grupo canónico)
   * NOMBRE TÉCNICO: getNormalizedAcademicScope
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Resuelve el ciclo escolar y el grupo escolar en formato canónico ('2026-2027', '4A')
   *   priorizando la configuración institucional autenticada y la configuración local del módulo.
   *
   * PARA QUÉ SIRVE:
   *   Garantizar coherencia exacta entre claves de borradores locales, hidratación, sincronización,
   *   cierre individual, cierre grupal, reapertura e historial.
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {{ cicloEscolar: string, grupo: string }}
   * DEPENDENCIAS: evalNormalizeCycle_, evalNormalizeGroup_.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Corrección AUTH_ERROR): Creación inicial.
   *   - 05/12/2026 (Etapa 7B Recuperación de Borradores): Normalización canónica de cicloEscolar
   *     con evalNormalizeCycle_ para prevenir incompatibilidad entre '2026–2027' y '2026-2027'.
   */
  function getNormalizedAcademicScope() {
    const stCfg = (typeof state !== 'undefined' && state && state.config)
      ? state.config
      : (typeof window !== 'undefined' && window.state && window.state.config ? window.state.config : {});
    const modCfg = (typeof evalState !== 'undefined' && evalState && evalState.config) ? evalState.config : {};
    const rawCiclo = stCfg.cicloEscolar || modCfg.cicloEscolar || '2026-2027';
    const rawGrupo = stCfg.gradoGrupo || stCfg.group || modCfg.grupo || '4A';
    return {
      cicloEscolar: evalNormalizeCycle_(rawCiclo),
      grupo: evalNormalizeGroup_(rawGrupo)
    };
  }

  /**
   * TÍTULO: Búsqueda segura en memoria de registro por alumno, campo formativo y trimestre
   * NOMBRE TÉCNICO: findScopedSubjectEntry
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Localiza el registro correspondiente al alumno, campo formativo y trimestre usando primero
   *   la clave canónica exacta y, si no existe, busca en memoria una clave equivalente del mismo
   *   ciclo normalizado y grupo normalizado autorizados (ej. variante con guion largo o '4.° A').
   *
   * PARA QUÉ SIRVE:
   *   Recuperar borradores existentes sin alterar ni migrar automáticamente localStorage y sin
   *   permitir acceso a registros de otros grupos o ciclos escolares.
   *
   * POR QUÉ SE CREÓ:
   *   Resguardar la recuperación de calificaciones, exámenes, ajustes y autorizaciones locales.
   *
   * PARÁMETROS:
   *   @param {Object} store Diccionario en memoria (capturaStore o manualAdjustments).
   *   @param {string} studentId Identificador del alumno.
   *   @param {string} subject Nombre oficial del campo formativo.
   *   @param {number} trimester Número de trimestre (1, 2 o 3).
   * RESULTADO: @return {{ key: string, value: Object|null, matchedVariant: boolean }}
   * DEPENDENCIAS: getNormalizedAcademicScope, evalNormalizeCycle_, evalNormalizeGroup_.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function findScopedSubjectEntry(store, studentId, subject, trimester = evalState.trimester) {
    const scope = getNormalizedAcademicScope();
    const t = Number(trimester) || 1;
    const sId = String(studentId);
    const subj = String(subject);
    const canonicalKey = `${scope.cicloEscolar}_${scope.grupo}_T${t}_${sId}_${subj}`;

    if (!store || typeof store !== 'object') {
      return { key: canonicalKey, value: null, matchedVariant: false };
    }
    if (Object.prototype.hasOwnProperty.call(store, canonicalKey) && store[canonicalKey] && typeof store[canonicalKey] === 'object') {
      return { key: canonicalKey, value: store[canonicalKey], matchedVariant: false };
    }

    const expectedTail = `_T${t}_${sId}_${subj}`;
    for (const rawKey of Object.keys(store)) {
      if (!rawKey.endsWith(expectedTail)) continue;
      const prefixPart = rawKey.slice(0, rawKey.length - expectedTail.length);
      const sepIdx = prefixPart.indexOf('_');
      if (sepIdx <= 0) continue;
      const rawCiclo = prefixPart.slice(0, sepIdx);
      const rawGrupo = prefixPart.slice(sepIdx + 1);
      if (
        evalNormalizeCycle_(rawCiclo) === scope.cicloEscolar &&
        evalNormalizeGroup_(rawGrupo) === scope.grupo &&
        store[rawKey] &&
        typeof store[rawKey] === 'object'
      ) {
        return { key: rawKey, value: store[rawKey], matchedVariant: true };
      }
    }

    return { key: canonicalKey, value: null, matchedVariant: false };
  }

  /**
   * TÍTULO: Búsqueda segura en memoria de registro por ámbito de trimestre
   * NOMBRE TÉCNICO: findScopedTrimesterEntry
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Recupera la entrada del almacén trimestral (ej. activitySelections) priorizando la clave
   *   canónica y aceptando en memoria variantes tipográficas equivalentes del mismo ciclo y grupo.
   *
   * PARÁMETROS:
   *   @param {Object} store Diccionario indexado por ámbito de trimestre.
   *   @param {number} trimester Número de trimestre (1, 2 o 3).
   * RESULTADO: @return {{ key: string, value: Object|null, matchedVariant: boolean }}
   * DEPENDENCIAS: getNormalizedAcademicScope, evalNormalizeCycle_, evalNormalizeGroup_.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function findScopedTrimesterEntry(store, trimester = evalState.trimester) {
    const scope = getNormalizedAcademicScope();
    const t = Number(trimester) || 1;
    const canonicalKey = `${scope.cicloEscolar}_${scope.grupo}_T${t}`;
    if (!store || typeof store !== 'object') {
      return { key: canonicalKey, value: null, matchedVariant: false };
    }
    if (Object.prototype.hasOwnProperty.call(store, canonicalKey) && store[canonicalKey] && typeof store[canonicalKey] === 'object') {
      return { key: canonicalKey, value: store[canonicalKey], matchedVariant: false };
    }
    const suffix = `_T${t}`;
    for (const rawKey of Object.keys(store)) {
      if (!rawKey.endsWith(suffix)) continue;
      const prefixPart = rawKey.slice(0, rawKey.length - suffix.length);
      const sepIdx = prefixPart.indexOf('_');
      if (sepIdx <= 0) continue;
      const rawCiclo = prefixPart.slice(0, sepIdx);
      const rawGrupo = prefixPart.slice(sepIdx + 1);
      if (
        evalNormalizeCycle_(rawCiclo) === scope.cicloEscolar &&
        evalNormalizeGroup_(rawGrupo) === scope.grupo &&
        store[rawKey] &&
        typeof store[rawKey] === 'object'
      ) {
        return { key: rawKey, value: store[rawKey], matchedVariant: true };
      }
    }
    return { key: canonicalKey, value: null, matchedVariant: false };
  }

  /**
   * TÍTULO: Validación numérica de calificación académica en escala 0 a 10
   * NOMBRE TÉCNICO: isValidEvalGradeValue
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE: Comprueba que un valor represente una calificación numérica finita entre 0 y 10.
   * PARÁMETROS: @param {*} val Valor a validar.
   * RESULTADO: @return {boolean}
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function isValidEvalGradeValue(val) {
    if (val === null || val === undefined || val === '' || typeof val === 'boolean') return false;
    const n = Number(val);
    return !isNaN(n) && isFinite(n) && n >= 0 && n <= 10;
  }

  /**
   * TÍTULO: Validación de registro académico de borrador no vacío
   * NOMBRE TÉCNICO: isValidCapturaDraftRecord
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Determina si un registro de captura contiene al menos un dato académico válido
   *   (examen, calificación manual, ajuste manual o calificación autorizada).
   *
   * PARA QUÉ SIRVE:
   *   Garantizar que el contador de borradores locales refleje únicamente registros reales válidos
   *   y excluya objetos vacíos o propiedades internas.
   *
   * PARÁMETROS: @param {Object} rec Registro de captura a evaluar.
   * RESULTADO: @return {boolean}
   * DEPENDENCIAS: isValidEvalGradeValue.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function isValidCapturaDraftRecord(rec) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
    const hasManualRubrics = Boolean(
      rec.manualRubrics &&
      typeof rec.manualRubrics === 'object' &&
      Object.values(rec.manualRubrics).some(v => isValidEvalGradeValue(v))
    );
    return (
      isValidEvalGradeValue(rec.manualExam) ||
      isValidEvalGradeValue(rec.manualGrade) ||
      isValidEvalGradeValue(rec.adjustedGrade) ||
      hasManualRubrics ||
      (rec.isAuthorized === true && isValidEvalGradeValue(rec.authorizedGrade))
    );
  }

  /**
   * TÍTULO: Normalización de clave compuesta de registro académico para deduplicación
   * NOMBRE TÉCNICO: canonicalizeSubjectStoreKey
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Normaliza el ciclo y el grupo en una clave de forma '<ciclo>_<grupo>_T<t>_<alumnoId>_<campo>'
   *   para identificar de manera unívoca un registro académico.
   *
   * PARÁMETROS: @param {string} rawKey Clave original almacenada.
   * RESULTADO: @return {string} Clave normalizada.
   * DEPENDENCIAS: evalNormalizeCycle_, evalNormalizeGroup_.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function canonicalizeSubjectStoreKey(rawKey) {
    const str = String(rawKey || '');
    const m = str.match(/^([^_]+)_([^_]+)_T(\d+)_([^_]+)_(.+)$/);
    if (!m) return str;
    return `${evalNormalizeCycle_(m[1])}_${evalNormalizeGroup_(m[2])}_T${m[3]}_${m[4]}_${m[5]}`;
  }

  function getActiveSessionGeneration() {
    try {
      if (typeof window !== 'undefined' && typeof window.getSessionGeneration === 'function') {
        return window.getSessionGeneration();
      }
      if (typeof getSessionGeneration === 'function') {
        return getSessionGeneration();
      }
    } catch (e) {}
    return 0;
  }

  function getAuthenticatedUser() {
    try {
      const userObj = (typeof window !== 'undefined' && window.state?.user)
        ? window.state.user
        : (typeof state !== 'undefined' && state?.user ? state.user : null);
      if (userObj?.username) return String(userObj.username).trim();
      if (userObj?.id) return String(userObj.id).trim();
      if (userObj?.email) return String(userObj.email).trim();
    } catch (e) {}
    return null;
  }

  function getActiveStoragePrefix() {
    const user = getAuthenticatedUser();
    // No permitir almacenamiento académico bajo usuario anónimo
    if (!user) return null;

    let ciclo = '2026-2027';
    let grupo = '4A';
    try {
      if (typeof evalState !== 'undefined' && evalState && evalState.config) {
        if (evalState.config.cicloEscolar) ciclo = evalNormalizeCycle_(evalState.config.cicloEscolar);
        if (evalState.config.grupo) grupo = evalNormalizeGroup_(evalState.config.grupo);
      } else if (window.state) {
        if (window.state.cicloEscolar) ciclo = evalNormalizeCycle_(window.state.cicloEscolar);
        if (window.state.grupo) grupo = evalNormalizeGroup_(window.state.grupo);
      }
    } catch (e) {}

    return `eval_u_${user}_${ciclo}_${grupo}`;
  }

  function getScopedStorageKey(baseKey) {
    const prefix = getActiveStoragePrefix();
    if (!prefix) return null;
    const rawBase = STORAGE_KEYS[baseKey] || baseKey;
    return `${prefix}_${rawBase}`;
  }

  function getLocalStorageItem(baseKey) {
    try {
      const scopedKey = getScopedStorageKey(baseKey);
      if (!scopedKey) return null; // Sin usuario autenticado, no se lee almacenamiento académico
      return localStorage.getItem(scopedKey);
    } catch (e) {
      return null;
    }
  }

  function setLocalStorageItem(baseKey, value) {
    try {
      const scopedKey = getScopedStorageKey(baseKey);
      if (!scopedKey) return false; // Sin usuario autenticado, no se escribe almacenamiento académico
      localStorage.setItem(scopedKey, value);
      return true;
    } catch (e) {
      console.error(`Error guardando borrador en localStorage (${baseKey}):`, e);
      return false;
    }
  }

  function removeLocalStorageItem(baseKey) {
    try {
      const scopedKey = getScopedStorageKey(baseKey);
      if (scopedKey) localStorage.removeItem(scopedKey);
    } catch (e) {}
  }

  /**
   * Carga la configuración desde almacenamiento local o devuelve la inicial
   */
  function loadConfig() {
    try {
      const raw = getLocalStorageItem("draft") || getLocalStorageItem("config");
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(createDefaultConfig(), parsed);
      }
    } catch (err) {
      console.warn('Error al cargar configuración de evaluaciones:', err);
    }
    return createDefaultConfig();
  }

  /**
   * Carga el almacén de evaluaciones
   */
  function loadEvaluationsStore() {
    try {
      const raw = getLocalStorageItem("evals");
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  /**
   * Guarda el almacén de evaluaciones solo en memoria (los estados consolidados provienen del servidor;
   * evita persistencia innecesaria de información académica sensible en localStorage).
   */
  function saveEvaluationsStore(store = evalState.evaluations) {
    // Los estados institucionales consolidados permanecen exclusivamente en memoria
    removeLocalStorageItem("evals");
    return true;
  }

  /**
   * Carga la selección de actividades guardada por trimestre (borradores locales pendientes)
   */
  function loadActivitySelections() {
    try {
      const raw = getLocalStorageItem("activityDraft") || getLocalStorageItem("activitySelection");
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  /**
   * Guarda la selección de actividades en localStorage aislado únicamente cuando existen borradores pendientes
   */
  function saveActivitySelections() {
    try {
      const dirtySelections = {};
      for (const [k, v] of Object.entries(evalState.activitySelections || {})) {
        if (v && (v.isDirty === true || evalState.hasUnsavedActivityChanges)) {
          dirtySelections[k] = v;
        }
      }
      if (Object.keys(dirtySelections).length > 0) {
        setLocalStorageItem("activitySelection", JSON.stringify(dirtySelections));
      } else {
        removeLocalStorageItem("activitySelection");
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Guarda la configuración en localStorage aislado únicamente cuando hay cambios locales pendientes
   */
  function saveConfigStore() {
    try {
      if (evalState.hasUnsavedChanges) {
        setLocalStorageItem("draft", JSON.stringify(evalState.config));
      } else {
        removeLocalStorageItem("draft");
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Carga los ajustes manuales de calificaciones guardados (borradores pendientes)
   */
  function loadManualAdjustments() {
    try {
      const raw = getLocalStorageItem("adjustments");
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  /**
   * Guarda en localStorage exclusivamente los ajustes manuales en borrador (isDirty: true),
   * evitando persistir innecesariamente información académica ya consolidada en el servidor.
   */
  function saveManualAdjustmentsStore(adjustments = evalState.manualAdjustments) {
    try {
      const dirtyOnly = {};
      for (const [k, v] of Object.entries(adjustments || {})) {
        if (v && v.isDirty === true) dirtyOnly[k] = v;
      }
      if (Object.keys(dirtyOnly).length > 0) {
        setLocalStorageItem("adjustments", JSON.stringify(dirtyOnly));
      } else {
        removeLocalStorageItem("adjustments");
      }
      const hasDirtyCap = Object.values(evalState.capturaStore || {}).some(c => c && c.isDirty === true);
      evalState.hasUnsavedCaptura = hasDirtyCap || Object.keys(dirtyOnly).length > 0;
      if (evalState.hasUnsavedCaptura) refreshTruthfulSyncIndicators();
      return true;
    } catch (e) {
      console.error('Error al guardar ajustes manuales de evaluación:', e);
      return false;
    }
  }

  /**
   * Carga el almacén de calificaciones capturadas en borrador (exámenes, modos, autorizaciones)
   */
  function loadCapturaStore() {
    try {
      const raw = getLocalStorageItem("captura");
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  /**
   * Guarda en localStorage exclusivamente las capturas locales en borrador (isDirty: true),
   * eliminando la clave cuando no existan borradores pendientes para evitar persistencia innecesaria.
   */
  function saveCapturaStore(store = evalState.capturaStore) {
    try {
      const dirtyOnly = {};
      for (const [k, v] of Object.entries(store || {})) {
        if (v && v.isDirty === true) dirtyOnly[k] = v;
      }
      if (Object.keys(dirtyOnly).length > 0) {
        setLocalStorageItem("captura", JSON.stringify(dirtyOnly));
      } else {
        removeLocalStorageItem("captura");
      }
      const hasDirtyAdj = Object.values(evalState.manualAdjustments || {}).some(a => a && a.isDirty === true);
      evalState.hasUnsavedCaptura = Object.keys(dirtyOnly).length > 0 || hasDirtyAdj;
      const notice = document.getElementById('evalCapturaUnsavedNotice');
      const status = document.getElementById('evalCapturaPersistStatus');
      if (evalState.hasUnsavedCaptura) {
        if (notice) {
          notice.style.display = 'inline-flex';
          notice.textContent = '● Pendiente de sincronizar con Google Sheets';
        }
        if (status) {
          status.textContent = '✓ Borrador guardado en este dispositivo';
        }
        refreshTruthfulSyncIndicators();
      } else {
        if (notice) notice.style.display = 'none';
        if (status) status.textContent = 'Sin cambios locales pendientes';
      }
      return true;
    } catch (e) {
      console.error('Error al guardar captura de evaluaciones:', e);
      return false;
    }
  }

  function markUnsavedCaptura() {
    evalState.hasUnsavedCaptura = true;
    if (evalState.sectionDirty) evalState.sectionDirty.criterios = true;
    updateGrupalSectionSaveBar();
  }

  // =========================================================================
  // PERSISTENCIA DE DESEMPEÑO INTEGRAL Y MENSAJES (ETAPA 6)
  // =========================================================================

  function loadDesempenoStore() {
    try {
      const raw = getLocalStorageItem("desempeno");
      if (raw) return JSON.parse(raw) || { 1: {}, 2: {}, 3: {} };
    } catch (e) {}
    return { 1: {}, 2: {}, 3: {} };
  }

  /**
   * Persiste en localStorage exclusivamente los borradores locales de desempeño (isDirty: true).
   */
  function saveDesempenoStore(store = evalState.desempenoStore) {
    try {
      const dirtyOnly = { 1: {}, 2: {}, 3: {} };
      let hasDirty = false;
      [1, 2, 3].forEach(tKey => {
        const trimObj = (store && store[tKey]) ? store[tKey] : {};
        for (const [sId, rec] of Object.entries(trimObj)) {
          if (rec && rec.isDirty === true) {
            dirtyOnly[tKey][sId] = rec;
            hasDirty = true;
          }
        }
      });
      if (hasDirty) {
        setLocalStorageItem("desempeno", JSON.stringify(dirtyOnly));
      } else {
        removeLocalStorageItem("desempeno");
      }
      evalState.hasUnsavedDesempeno = hasDirty;
      const status = document.getElementById('evalIndDesempenoSaveStatus');
      if (status) status.textContent = '✓ Borrador de desempeño guardado localmente';
      return true;
    } catch (e) {
      console.error('Error al guardar desempeño integral:', e);
      return false;
    }
  }

  function markUnsavedDesempeno() {
    evalState.hasUnsavedDesempeno = true;
    if (evalState.sectionDirty) evalState.sectionDirty.desempeno = true;
    const status = document.getElementById('evalIndDesempenoSaveStatus');
    if (status) status.textContent = '● Valoraciones modificadas sin guardar';
    updateGrupalSectionSaveBar();
  }

  function loadMensajesStore() {
    try {
      const raw = getLocalStorageItem("mensajes");
      if (raw) return JSON.parse(raw) || { 1: {}, 2: {}, 3: {} };
    } catch (e) {}
    return { 1: {}, 2: {}, 3: {} };
  }

  /**
   * Persiste en localStorage exclusivamente los borradores locales de mensajes (isDirty: true).
   */
  function saveMensajesStore(store = evalState.mensajesStore) {
    try {
      const dirtyOnly = { 1: {}, 2: {}, 3: {} };
      let hasDirty = false;
      [1, 2, 3].forEach(tKey => {
        const trimObj = (store && store[tKey]) ? store[tKey] : {};
        for (const [sId, rec] of Object.entries(trimObj)) {
          if (rec && rec.isDirty === true) {
            dirtyOnly[tKey][sId] = rec;
            hasDirty = true;
          }
        }
      });
      if (hasDirty) {
        setLocalStorageItem("mensajes", JSON.stringify(dirtyOnly));
      } else {
        removeLocalStorageItem("mensajes");
      }
      evalState.hasUnsavedMensajes = hasDirty;
      const status = document.getElementById('evalIndMessageSaveStatus');
      if (status) status.textContent = '✓ Mensaje guardado localmente';
      return true;
    } catch (e) {
      console.error('Error al guardar mensajes familiares:', e);
      return false;
    }
  }

  function markUnsavedMensaje() {
    evalState.hasUnsavedMensajes = true;
    if (evalState.sectionDirty) evalState.sectionDirty.mensajes = true;
    const status = document.getElementById('evalIndMessageSaveStatus');
    if (status) status.textContent = '● Mensaje modificado sin guardar';
    updateGrupalSectionSaveBar();
  }

  function loadBancoMensajesStore() {
    try {
      const raw = getLocalStorageItem("bancoMensajes");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(BANCO_MENSAJES_DEFAULT));
  }

  function saveBancoMensajesStore(bank = evalState.bancoMensajesStore) {
    try {
      setLocalStorageItem("bancoMensajes", JSON.stringify(bank));
      return true;
    } catch (e) {
      console.error('Error al guardar banco de recomendaciones:', e);
      return false;
    }
  }

  // =========================================================================
  // PERSISTENCIA DE CIERRE, BLOQUEO Y REAPERTURA (ETAPA 7B)
  // =========================================================================

  /**
   * Los estados de cierre institucional se mantienen exclusivamente en memoria
   * y se hidratan desde el servidor para evitar persistencia innecesaria en localStorage.
   */
  function loadClosureStore() {
    return { 1: {}, 2: {}, 3: {} };
  }

  /**
   * Mantiene closureStore únicamente en memoria (purga cualquier clave heredada en localStorage).
   */
  function saveClosureStore(store = evalState.closureStore) {
    removeLocalStorageItem("closureStore");
    return true;
  }

  function loadSyncVersions() {
    return {};
  }

  function saveSyncVersions(versions = evalState.syncVersions) {
    removeLocalStorageItem("syncVersions");
    return true;
  }

  let activeHydrationSequence = 0;
  let activeHistoryModalSeq = 0;
  const evalBundleInFlightByKey = new Map();
  let evalBundleInvalidationEpoch = 0;

  // Política de vigencia (TTL) en RAM proporcional al estado del trimestre (Etapa 9.2.D.5 / 9.2.D.6)
  const EVAL_BUNDLE_TTL_MS = Object.freeze({
    publicado: 180000,    // 3 min: publicado sin cambios posteriores ni alumnos en corrección
    cerrado: 120000,      // 2 min: cerrado institucionalmente sin alumnos en corrección
    en_correccion: 45000, // 45 s: trimestre con uno o más alumnos reabiertos EN_CORRECCION
    abierto: 180000,      // 180 s: en captura/edición activa (invalidado inmediatamente al guardar)
    vacio: 30000          // 30 s: sin lote consolidado todavía
  });

  function resolveEvalBundleTtlInfo(bundle) {
    if (!bundle || typeof bundle !== 'object') {
      return { state: 'vacio', ttlMs: EVAL_BUNDLE_TTL_MS.vacio };
    }
    const hasCorrection = Array.isArray(bundle.calificaciones) &&
      bundle.calificaciones.some(c => c && c.status === 'EN_CORRECCION');
    if (hasCorrection) {
      return { state: 'en_correccion', ttlMs: EVAL_BUNDLE_TTL_MS.en_correccion };
    }
    const pub = bundle.publicacionVigente;
    const cfgState = bundle.config && bundle.config.estadoPeriodo ? String(bundle.config.estadoPeriodo) : '';
    if ((pub && pub.publicada === true && !pub.hayCambiosPosteriores) || cfgState === 'publicado') {
      return { state: 'publicado', ttlMs: EVAL_BUNDLE_TTL_MS.publicado };
    }
    if (cfgState === 'cerrado') {
      return { state: 'cerrado', ttlMs: EVAL_BUNDLE_TTL_MS.cerrado };
    }
    if (Number(bundle.version || 0) > 0 || bundle.batchIdVigente) {
      return { state: 'abierto', ttlMs: EVAL_BUNDLE_TTL_MS.abierto };
    }
    return { state: 'vacio', ttlMs: EVAL_BUNDLE_TTL_MS.vacio };
  }

  function buildEvalBundleCacheKey(user, sessionGen, ciclo, grupo, trimester) {
    return `${String(user || '')}::${String(sessionGen || 0)}::${String(ciclo || '')}::${String(grupo || '')}::T${Number(trimester) || 1}`;
  }

  /**
   * TÍTULO: Invalidación de caché RAM de bundles trimestrales por ámbito
   * NOMBRE TÉCNICO: invalidateTrimesterBundleCache
   * FECHA DE CREACIÓN: 12/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   * QUÉ HACE: Incrementa la época de invalidación y elimina de memoria temporal (RAM) las
   *           entradas de bundle y promesas en vuelo para el trimestre (o todos si se omite).
   * PARA QUÉ SIRVE: Impedir datos obsoletos tras guardados, cambios de configuración, cierres,
   *                 reaperturas, correcciones, publicaciones o cambio de sesión.
   * PARÁMETROS: @param {number|null} [trimester=null] Trimestre específico o null para todos.
   * RESULTADO: @return {void}
   */
  function invalidateTrimesterBundleCache(trimester = null) {
    evalBundleInvalidationEpoch++;
    evalState.bundleCacheByScope = evalState.bundleCacheByScope || {};
    if (trimester === null || trimester === undefined) {
      evalState.bundleCacheByScope = {};
      evalBundleInFlightByKey.clear();
      return;
    }
    const tSuffix = `::T${Number(trimester) || 1}`;
    Object.keys(evalState.bundleCacheByScope).forEach(k => {
      if (k.endsWith(tSuffix)) delete evalState.bundleCacheByScope[k];
    });
    for (const k of Array.from(evalBundleInFlightByKey.keys())) {
      if (k.endsWith(tSuffix)) evalBundleInFlightByKey.delete(k);
    }
  }

  /**
   * TÍTULO: Consulta sanitizada del estado de caché RAM de bundles trimestrales
   * NOMBRE TÉCNICO: getTrimesterBundleCacheState
   * FECHA DE CREACIÓN: 12/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   * QUÉ HACE: Devuelve metadatos numéricos/estado (sin PII ni contenido académico) de la entrada
   *           en memoria para el trimestre y sesión actuales.
   * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre a consultar.
   * RESULTADO: @return {{ cached: boolean, valid: boolean, version: number|null, state: string|null, ttlMs: number|null, remainingMs: number }}
   */
  function getTrimesterBundleCacheState(trimester = evalState.trimester) {
    const t = Number(trimester) || 1;
    const scope = getNormalizedAcademicScope();
    const user = getAuthenticatedUser();
    const gen = getActiveSessionGeneration();
    const key = buildEvalBundleCacheKey(user, gen, scope.cicloEscolar, scope.grupo, t);
    const entry = (evalState.bundleCacheByScope || {})[key];
    if (!entry) {
      return { cached: false, valid: false, version: null, state: null, ttlMs: null, remainingMs: 0 };
    }
    const remainingMs = Math.max(0, entry.expiresAt - Date.now());
    return {
      cached: true,
      valid: remainingMs > 0,
      version: typeof entry.version === 'number' ? entry.version : null,
      state: entry.trimesterState || null,
      ttlMs: entry.ttlMs || null,
      remainingMs
    };
  }

  /**
   * TÍTULO: Reinicio integral del estado en memoria de Evaluaciones Trimestrales
   * NOMBRE TÉCNICO: resetEvalMemoryState
   * FECHA DE CREACIÓN: 04/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
   *
   * QUÉ HACE:
   *   Limpia absolutamente todos los almacenes en memoria, historial de auditoría,
   *   estados temporales (deshacer, versiones, secuencias de hidratación, filtros)
   *   y referencias a alumnos seleccionados del usuario anterior.
   *
   * PARA QUÉ SIRVE:
   *   Garantiza aislamiento total entre sesiones tanto al cerrar sesión como al cambiar
   *   directamente de usuario sin recargar la página.
   *
   * POR QUÉ SE CREÓ:
   *   Eliminar cualquier residuo en memoria ('historyStore', 'lastDesempenoUndo',
   *   'selectedStudentId', 'indStudentId', 'selectedClosureStudentId', etc.) entre usuarios.
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   *
   * DEPENDENCIAS: evalState, createDefaultConfig, BANCO_MENSAJES_DEFAULT, EvalSyncEngine.
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 04/12/2026 (Modificación funcional - Etapa 7B.3 Últimos Ajustes Bloqueantes): Creación inicial.
   */
  function resetEvalMemoryState() {
    if (typeof evalState === 'undefined' || !evalState) return;
    evalState.trimester = 1;
    evalState.activeTab = 'seguimiento';
    evalState.configTrimesterTab = 1;
    evalState.searchQuery = '';
    evalState.statusFilter = '';
    evalState.calendarDatesPendingEdit=false;
    evalState.calendarDatesAuthorizedForSync=false;
    evalState.calendarBaseActualizadoEn='';
    evalState.config = createDefaultConfig();
    evalState.evaluations = {};
    evalState.activityFilters = {
      search: '',
      field: '',
      type: '',
      status: 'all',
      dateStart: '',
      dateEnd: ''
    };
    evalState.activitySelections = {};
    evalState.selectedStudentId = null;
    evalState.selectedSubject = 'Lenguajes';
    evalState.calcMode = 'mixta';
    evalState.manualAdjustments = {};
    evalState.grupalSubview = 'criterios';
    evalState.grupalQuickRubric = 'all';
    evalState.grupalSearch = '';
    evalState.grupalStatusFilter = 'all';
    evalState.grupalSubject = 'Lenguajes';
    evalState.grupalTargetMode = 'mixta';
    evalState.grupalMode = 'all';
    evalState.resumenDisplayMode = 'both';
    evalState.resumenHighPrecision = false;
    evalState.resumenSearch = '';
    evalState.resumenStatusFilter = 'all';
    evalState.indFieldFilter = 'all';
    evalState.attendanceMonthlyCache = {};
    evalState.attendanceLoadState = { 1: 'idle', 2: 'idle', 3: 'idle' };
    evalState.indStudentId = null;
    evalState.indSubtab = 'academicas';
    evalState.capturaStore = {};
    evalState.desempenoStore = { 1: {}, 2: {}, 3: {} };
    evalState.mensajesStore = { 1: {}, 2: {}, 3: {} };
    evalState.bancoMensajesStore = JSON.parse(JSON.stringify(BANCO_MENSAJES_DEFAULT));
    evalState.desempenoCategoryFilter = 'all';
    evalState.desempenoIndicatorFilter = 'all';
    evalState.desempenoLevelFilter = 'all';
    evalState.bancoSearch = '';
    evalState.bancoCategory = 'all';
    evalState.bancoLevel = 'all';
    evalState.lastDesempenoUndo = null;
    evalState.closureStore = { 1: {}, 2: {}, 3: {} };
    evalState.publicationStore = { 1: null, 2: null, 3: null };
    evalState.historyStore = [];
    evalState.historyMetaByScope = {};
    evalState.bundleCacheByScope = {};
    evalBundleInFlightByKey.clear();
    evalBundleInvalidationEpoch++;
    activeHistoryModalSeq++;
    evalState.selectedClosureStudentId = null;
    evalState.groupCloseMode = 'trimestre_completo';
    evalState.syncVersions = {};
    evalState.syncVersion = 0;
    evalState.latestHydrationSeqByScope = {};
    evalState.serverConfirmedBundleByScope = {};
    evalState.userSelectedTrimester = false;
    evalState.trimester = 1;
    evalState.sourcesState = { students: 'idle', activities: 'idle', bundle: 'idle', errorMessage: null };
    activeHydrationSequence++;

    evalState.hasUnsavedChanges = false;
    evalState.hasUnsavedActivityChanges = false;
    evalState.hasUnsavedCaptura = false;
    evalState.hasUnsavedDesempeno = false;
    evalState.hasUnsavedMensajes = false;

    try {
      if (typeof EvalSyncEngine !== 'undefined' && EvalSyncEngine) {
        EvalSyncEngine.status = 'sin_confirmar';
        EvalSyncEngine.lastSyncTimestamp = null;
        EvalSyncEngine.retryCount = 0;
        EvalSyncEngine.inFlight = false;
      }
    } catch (e) {}
  }

  /**
   * TÍTULO: Limpieza segura de sesión activa (memoria y claves no borrador en localStorage)
   * NOMBRE TÉCNICO: clearEvalSession
   * FECHA DE CREACIÓN: 04/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 04/12/2026
   *
   * QUÉ HACE:
   *   Purga del espacio de nombres del usuario saliente cualquier clave en localStorage que
   *   no corresponda a borradores pendientes legítimos (o todas si clearAllLocal es true),
   *   reinicia por completo el estado en memoria e invalida respuestas de red pendientes.
   *
   * PARA QUÉ SIRVE:
   *   Integrarse con el cierre de sesión real ('logout' en auth-boot.js) y con cambios de sesión.
   *
   * POR QUÉ SE CREÓ:
   *   Evitar fuga de memoria y persistencia innecesaria de información académica al salir.
   *
   * PARÁMETROS:
   *   @param {Object} [options] Opciones de limpieza ({ reason, clearAllLocal }).
   * RESULTADO: @return {void}
   *
   * DEPENDENCIAS: resetEvalMemoryState, removeLocalStorageItem, evalState.
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 04/12/2026 (Modificación funcional - Etapa 7B.3 Últimos Ajustes Bloqueantes): Creación inicial.
   */
  function clearEvalSession(options = {}) {
    const prevPrefix = evalState._activePrefix || getActiveStoragePrefix();
    if (prevPrefix) {
      try {
        const ephemeralKeys = ['evals', 'closureStore', 'syncVersions', 'syncMetadata', 'config', 'activitySelection'];
        ephemeralKeys.forEach(baseKey => {
          const rawBase = STORAGE_KEYS[baseKey] || baseKey;
          localStorage.removeItem(`${prevPrefix}_${rawBase}`);
        });
        if (options && options.clearAllLocal === true) {
          Object.keys(STORAGE_KEYS).forEach(baseKey => {
            const rawBase = STORAGE_KEYS[baseKey] || baseKey;
            localStorage.removeItem(`${prevPrefix}_${rawBase}`);
          });
        }
      } catch (e) {}
    }
    resetEvalMemoryState();
    evalState._activePrefix = null;
    evalState._activeSessionGen = null;
  }

  /**
   * TÍTULO: Sincronización de estado de sesión en memoria y aislamiento entre usuarios
   * NOMBRE TÉCNICO: syncSessionState
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   *
   * QUÉ HACE:
   *   Detecta cierres de sesión y cambios directos de usuario (Usuario A -> Usuario B).
   *   En ambos casos purga íntegramente el estado en memoria (historial, deshacer, alumnos
   *   seleccionados, versiones, secuencias y almacenes) antes de cargar únicamente los
   *   borradores locales pendientes del usuario autenticado activo.
   *
   * PARA QUÉ SIRVE:
   *   Prevenir contaminación cruzada entre docentes en el mismo navegador.
   *
   * POR QUÉ SE CREÓ:
   *   Cumplimiento de la Regla 7 de GEMINI.md y aislamiento de sesiones (Etapa 7B.3).
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   *
   * DEPENDENCIAS: getActiveStoragePrefix, resetEvalMemoryState, load*Store.
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 27/11/2026: Creación inicial.
   *   - 04/12/2026 (Modificación funcional - Etapa 7B.3 Últimos Ajustes Bloqueantes):
   *     * Limpieza incondicional de memoria vía 'resetEvalMemoryState' tanto al cerrar sesión
   *       como al cambiar directamente de usuario; carga restringida a borradores locales legítimos.
   */
  function syncSessionState() {
    if (typeof evalState === 'undefined' || !evalState) return;
    const currentPrefix = getActiveStoragePrefix();
    const currentGen = getActiveSessionGeneration();
    if (evalState._activePrefix !== currentPrefix || evalState._activeSessionGen !== currentGen) {
      // Limpiar siempre historial, estados temporales y referencias de la sesión anterior
      // (incluso entre dos sesiones consecutivas del mismo usuario)
      resetEvalMemoryState();
      evalState._activePrefix = currentPrefix;
      evalState._activeSessionGen = currentGen;

      if (currentPrefix) {
        // Usuario autenticado activo: recuperar únicamente sus borradores locales legítimos
        evalState.config = loadConfig();
        evalState.capturaStore = loadCapturaStore();
        evalState.manualAdjustments = loadManualAdjustments();
        evalState.desempenoStore = loadDesempenoStore();
        evalState.mensajesStore = loadMensajesStore();
        evalState.bancoMensajesStore = loadBancoMensajesStore();
        evalState.activitySelections = loadActivitySelections();
        evalState.hasUnsavedChanges = Boolean(getLocalStorageItem("draft"));
        if(evalState.config.calendarDraftJ){
          evalState.calendarDatesPendingEdit=true;
          evalState.hasUnsavedChanges=true;
          evalState.calendarBaseActualizadoEn=evalState.config.calendarDraftJ.base;
        }
        evalState.hasUnsavedActivityChanges = Boolean(getLocalStorageItem("activityDraft")) ||
          Object.values(evalState.activitySelections || {}).some(s => s && s.isDirty === true);
        evalState.hasUnsavedCaptura =
          Object.values(evalState.capturaStore || {}).some(c => c && c.isDirty === true) ||
          Object.values(evalState.manualAdjustments || {}).some(a => a && a.isDirty === true);
        evalState.hasUnsavedDesempeno = [1, 2, 3].some(t =>
          Object.values(evalState.desempenoStore?.[t] || {}).some(d => d && d.isDirty === true)
        );
        evalState.hasUnsavedMensajes = [1, 2, 3].some(t =>
          Object.values(evalState.mensajesStore?.[t] || {}).some(m => m && m.isDirty === true)
        );
      }
    }
  }

  // Sincronizar estado inicial de sesión
  syncSessionState();

  /**
   * Determina el estado de cierre institucional del alumno para el trimestre
   * @param {string} studentId Identificador del alumno
   * @param {number} [trimester] Trimestre
   * @returns {{ status: string, isClosed: boolean, isCorrection: boolean, data: Object|null }}
   */
  function getStudentClosureStatus(studentId, trimester = evalState.trimester) {
    const t = trimester;
    const sId = String(studentId);
    const scope = getNormalizedAcademicScope();
    const ciclo = scope.cicloEscolar;
    const grupo = scope.grupo;
    const evalKey = `${ciclo}_${grupo}_T${t}_${sId}`;

    // 1. Revisar en closureStore (hidratado directamente desde los registros del servidor)
    const cData = evalState.closureStore?.[t]?.[sId];
    if (cData && cData.status === 'EN_CORRECCION') {
      return { status: 'en_correccion', isClosed: false, isCorrection: true, data: cData };
    }
    if (cData && (cData.status === 'PUBLICADA' || cData.publicada === true)) {
      return { status: 'publicada', isClosed: true, isPublished: true, isCorrection: false, data: cData };
    }
    if (cData && cData.status === 'CERRADA') {
      return { status: 'cerrada', isClosed: true, isPublished: false, isCorrection: false, data: cData };
    }

    // 2. Revisar en evalState.evaluations
    const ev = evalState.evaluations[evalKey];
    if (ev && (ev.estado === 'en_correccion' || ev.estado === 'reabierta')) {
      return { status: 'en_correccion', isClosed: false, isPublished: false, isCorrection: true, data: ev };
    }
    if (ev && ev.estado === 'publicada') {
      return { status: 'publicada', isClosed: true, isPublished: true, isCorrection: false, data: ev };
    }
    if (ev && ev.estado === 'cerrada') {
      return { status: 'cerrada', isClosed: true, isPublished: false, isCorrection: false, data: ev };
    }

    // 3. Si el periodo completo está marcado como cerrado o publicado en la configuración del trimestre:
    const pEst = evalState.config?.periodos?.[t]?.estado;
    const isPeriodCompleted = (pEst === 'completed' || pEst === 'cerrado' || pEst === 'published' || pEst === 'publicado');
    if (isPeriodCompleted) {
      const isPubPeriod = (pEst === 'published' || pEst === 'publicado');
      return { status: isPubPeriod ? 'publicada' : 'cerrada', isClosed: true, isPublished: isPubPeriod, isCorrection: false, data: { periodoCerrado: true } };
    }

    return { status: 'abierta', isClosed: false, isCorrection: false, data: null };
  }

  /**
   * Valida en el cliente los requisitos institucionales obligatorios para el cierre
   * @param {string} studentId Identificador del alumno
  /**
   * TÍTULO: Validación estricta en cliente de elegibilidad para cierre trimestral individual o grupal
   * NOMBRE TÉCNICO: evalValidateStudentEligibilityClient
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Comprueba los requisitos obligatorios previos al cierre: cero cambios locales pendientes de sincronizar,
   *   4 campos formativos completos sin criterios pendientes y autorizados en escala oficial 5–10, 23 indicadores
   *   de desempeño valorados y revisados, y los 3 mensajes familiares completos (<= 245 caracteres cada uno) y revisados.
   * PARA QUÉ SIRVE:
   *   Bloquear cierres de informes incompletos en vista previa, cierre individual y cierre grupal.
   * POR QUÉ SE CREÓ:
   *   Mantener coherencia estricta entre Resumen general, elegibilidad de cierre y entrega grupal futura.
   * PARÁMETROS: @param {string} studentId @param {number} [trimester=evalState.trimester]
   * RESULTADO: @return {{ elegible: boolean, motivos: string[], validIndicatorsCount: number, charCount: number, filledMessagesCount: number }}
   * DEPENDENCIAS: calculateStudentFullEvaluation, DesempenoEngine, evalState, EVAL_FIELDS, INDICADORES_DESEMPENO.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Validación Final): Validación estricta de los 3 mensajes
   *     familiares, criterios pendientes, revisión de escala oficial y cambios pendientes de actividades.
   */
  function evalValidateStudentEligibilityClient(studentId, trimester = evalState.trimester) {
    const t = trimester;
    const sId = String(studentId);
    const motivos = [];

    // 0. Comprobar que no existan cambios locales pendientes de sincronizar
    if (
      evalState.hasUnsavedChanges ||
      evalState.hasUnsavedActivityChanges ||
      evalState.hasUnsavedCaptura ||
      evalState.hasUnsavedDesempeno ||
      evalState.hasUnsavedMensajes
    ) {
      motivos.push('Existen cambios locales pendientes de sincronizar con el servidor.');
    }

    // 1. 4 campos formativos completos, sin criterios pendientes y autorizados en escala oficial (5–10)
    const evalData = calculateStudentFullEvaluation(sId, t);
    if (!evalData || !evalData.subjects) {
      motivos.push('Faltan calificaciones en campos formativos');
    } else {
      EVAL_FIELDS.forEach(f => {
        const sub = evalData.subjects[f];
        if (!sub || !sub.isComplete || sub.hasPending || sub.hasMissingInfo) {
          motivos.push(`Faltan criterios obligatorios en "${f}"`);
          return;
        }
        if (sub.scaleReview?.requiresReview) {
          motivos.push(`La calificación de "${f}" requiere revisión de escala oficial`);
          return;
        }
        const grade = (sub.isAuthorized && sub.authorizedGrade !== null && sub.authorizedGrade !== undefined)
          ? Number(sub.authorizedGrade)
          : null;
        if (grade === null || isNaN(grade) || grade < 5 || grade > 10) {
          motivos.push(`Falta calificación oficial autorizada (5 a 10) en "${f}"`);
        }
      });
    }

    // 2. 23 indicadores de desempeño valorados y revisados
    const desemp = DesempenoEngine.getStudentEvaluation(sId, t);
    let validIndicatorsCount = 0;
    if (desemp && desemp.ratings) {
      INDICADORES_DESEMPENO.forEach(ind => {
        const val = desemp.ratings[ind.id];
        if (val && ['E', 'B', 'R', 'I', 'A'].includes(val)) {
          validIndicatorsCount++;
        }
      });
    }
    if (validIndicatorsCount < 23) {
      motivos.push(`Faltan indicadores de desempeño por valorar (${validIndicatorsCount} de 23 completados)`);
    }
    if (!desemp || desemp.isReviewed === false) {
      motivos.push('Los 23 indicadores de desempeño deben estar confirmados en estado revisado');
    }

    // 3. Los 3 mensajes familiares completos (<= 245 caracteres cada uno) y revisados
    const msg = DesempenoEngine.getStudentMessage(sId, t);
    if (!msg || msg.filledCount === 0) {
      motivos.push('Falta redactar los 3 mensajes familiares personalizados');
    } else if (msg.anyOverLimit) {
      motivos.push('Uno o más mensajes familiares exceden los 245 caracteres permitidos');
    } else if (!msg.isAllThreeComplete) {
      motivos.push(`Faltan mensajes familiares por completar (${msg.filledCount} de 3 redactados)`);
    } else if (msg.isReviewed === false) {
      motivos.push('Los mensajes familiares deben estar confirmados en estado revisado');
    }

    return {
      elegible: (motivos.length === 0),
      motivos: motivos,
      validIndicatorsCount,
      charCount: msg ? msg.charCount : 0,
      filledMessagesCount: msg ? msg.filledCount : 0
    };
  }

  /**
   * Obtiene la clave de identificación única para la selección del trimestre actual
   */
  function getTrimesterKey(trimester = evalState.trimester) {
    const scope = getNormalizedAcademicScope();
    const ciclo = scope.cicloEscolar;
    const grupo = scope.grupo;
    return `${ciclo}_${grupo}_T${trimester}`;
  }

  /**
   * Obtiene la estructura de selección para el trimestre actual
   */
  function getCurrentActivitySelection(trimester = evalState.trimester) {
    const found = findScopedTrimesterEntry(evalState.activitySelections, trimester);
    const key = found.value ? found.key : getTrimesterKey(trimester);
    const actsInPeriod = getRawActivities().classes.filter(a => isActivityInPeriod(a, trimester));
    if (!evalState.activitySelections[key]) {
      evalState.activitySelections[key] = {
        weightMode: 'uniform', // 'uniform' | 'custom'
        selectedIds: actsInPeriod.map(a => String(a.id)),
        customWeights: {},
        hasExplicitSelection: actsInPeriod.length > 0,
        updatedAt: new Date().toISOString()
      };
    } else if (
      !evalState.activitySelections[key].hasExplicitSelection &&
      !evalState.activitySelections[key].isDirty &&
      evalState.activitySelections[key].selectedIds.length === 0 &&
      actsInPeriod.length > 0
    ) {
      evalState.activitySelections[key].selectedIds = actsInPeriod.map(a => String(a.id));
      evalState.activitySelections[key].hasExplicitSelection = true;
    }
    return evalState.activitySelections[key];
  }

  // Registrar título de vista en el diccionario global si existe
  if (typeof VIEW_TITLES !== 'undefined') {
    VIEW_TITLES['evaluaciones-trimestrales'] = 'Evaluaciones Trimestrales';
  }

  /**
   * TÍTULO: Normalización de fecha escolar a formato ISO YYYY-MM-DD
   * NOMBRE TÉCNICO: normalizeIsoDate
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE: Convierte fechas ISO, objetos Date o cadenas DD/MM/YYYY a formato YYYY-MM-DD.
   * PARA QUÉ SIRVE: Comparar correctamente fechas de actividades contra rangos de trimestres.
   * PARÁMETROS: @param {string|Date} raw Fecha original del registro.
   * RESULTADO: @return {string} Fecha YYYY-MM-DD o cadena vacía si no es válida.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function normalizeIsoDate(raw) {
    if (!raw) return '';
    if (raw instanceof Date && !isNaN(raw.getTime())) {
      return raw.toISOString().slice(0, 10);
    }
    const str = String(raw).trim();
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    return '';
  }

  /**
   * TÍTULO: Resolución unificada del nombre completo oficial del alumno
   * NOMBRE TÉCNICO: resolveStudentDisplayName
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Obtiene el nombre real completo del alumno consultando en orden: fullName(student),
   *   nombreCompleto, apellidoPaterno + apellidoMaterno + nombres, apellidos + nombres,
   *   name y nombre. Jamás reemplaza un nombre real por el texto genérico «Alumno» ni por el ID.
   *
   * PARA QUÉ SIRVE:
   *   Garantizar que Seguimiento, Captura Grupal, Captura Individual, Cálculo Preliminar
   *   y Resumen muestren siempre los nombres reales del padrón autorizado.
   *
   * PARÁMETROS: @param {Object} student Registro del alumno del padrón oficial.
   * RESULTADO: @return {string} Nombre completo real del alumno.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function resolveStudentDisplayName(student) {
    if (!student || typeof student !== 'object') return 'Sin nombre registrado';
    if (typeof fullName === 'function') {
      const fn = String(fullName(student) || '').trim();
      if (fn) return fn;
    }
    const composed = [student.apellidoPaterno, student.apellidoMaterno, student.nombres]
      .map(v => String(v || '').trim())
      .filter(Boolean)
      .join(' ');
    const legacyComposed = student.apellidos
      ? `${String(student.apellidos).trim()} ${String(student.nombres || '').trim()}`.trim()
      : '';
    const resolved = String(
      student.nombreCompleto ||
      composed ||
      legacyComposed ||
      student.name ||
      student.nombre ||
      ''
    ).trim();
    return resolved || 'Sin nombre registrado';
  }

  /**
   * TÍTULO: Formato seguro de metadatos de identificación del alumno en encabezados
   * NOMBRE TÉCNICO: resolveStudentMetaLabel
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE: Genera la línea secundaria con el número oficial de lista y CURP/matrícula solo si existen.
   * PARA QUÉ SIRVE: Evitar mostrar identificadores técnicos internos (ej. A001) en lugar de datos escolares.
   * PARÁMETROS: @param {Object} student Registro del alumno.
   * RESULTADO: @return {string} Texto formateado de metadatos.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function resolveStudentMetaLabel(student) {
    const num = resolveOfficialListNumber(student);
    const parts = [`Lista # ${num}`];
    if (student?.curp && String(student.curp).trim()) {
      parts.push(`CURP: ${String(student.curp).trim()}`);
    } else if (student?.matricula && String(student.matricula).trim()) {
      parts.push(`Matrícula: ${String(student.matricula).trim()}`);
    }
    return parts.join(' · ');
  }

  /**
   * TÍTULO: Sincronización contextual del título en la barra superior
   * NOMBRE TÉCNICO: syncEvalTopbarTitle
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Cuando la vista '#evaluaciones-trimestrales' está activa, restablece el encabezado
   *   superior a 'Evaluaciones Trimestrales' y limpia restos de encabezados de otras vistas
   *   (como 'Pase de lista · 4.º A') sin alterar la navegación de otros módulos.
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  /**
   * TÍTULO: Unificación del encabezado superior de Evaluaciones Trimestrales sin afectar otros módulos
   * NOMBRE TÉCNICO: syncEvalTopbarTitle
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Cuando Evaluaciones Trimestrales está activa, traslada el título, descripción y controles de
   *   sincronización (estado, Borradores, Sincronizar, Actualizar) a la barra superior (.topbar)
   *   junto a Instalar App y perfil, eliminando el encabezado duplicado y subiendo la navegación.
   *   Al abandonar la vista, restaura íntegramente el estado original de .topbar sin afectar otros módulos.
   * PARA QUÉ SIRVE:
   *   Ganar espacio vertical útil y eliminar duplicidad visual sin modificar archivos núcleo protegidos.
   * POR QUÉ SE CREÓ:
   *   Cumplir la Sección 2 de Etapa 7B respetando la Regla 1 de GEMINI.md (index.html blindado).
   * PARÁMETROS: @param {boolean} [forceRestore=false] Fuerza la restauración al salir de la vista.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: DOM de .topbar y #evaluaciones-trimestrales.
   * HISTORIAL:
   *   - 05/12/2026: Creación inicial (solo sincronización de título).
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Optimización Encabezado): Unificación completa de
   *     título, descripción y barra de sincronización en .topbar con restauración automática al salir.
   */
  const EVAL_HEADER_SUBTITLE = 'Gestión de calificaciones ponderadas, desempeño integral y publicación oficial para el ciclo escolar.';
  function syncEvalTopbarTitle(forceRestore = false) {
    const view = document.getElementById('evaluaciones-trimestrales');
    const topbar = document.querySelector('.topbar');
    const isActive = Boolean(!forceRestore && view && view.classList.contains('active'));
    const contextEl = topbar?.querySelector('.current-page-context');
    const pageHead = view?.querySelector('.page-head');
    const actionsRow = document.querySelector('[data-eval-topbar-actions="1"]') || pageHead?.querySelector('.button-row');

    if (!isActive) {
      document.body.classList.remove('eval-view-active');
      if (contextEl) {
        const meta = contextEl.querySelector('.top-meta');
        if (meta && !meta.id) meta.id = 'topbarIdentityMeta';
        if (typeof window.PortafolioIdentity?.applyToDom === 'function') {
          window.PortafolioIdentity.applyToDom();
        } else if (meta && meta.textContent === EVAL_HEADER_SUBTITLE) {
          meta.textContent = 'Portafolio Docente';
        }
      }
      if (actionsRow && pageHead && actionsRow.parentElement !== pageHead) {
        pageHead.appendChild(actionsRow);
      }
      const oldSlot = document.getElementById('evalTopbarControlsSlot');
      if (oldSlot) oldSlot.remove();
      return;
    }

    document.body.classList.add('eval-view-active');
    if (contextEl) {
      if (contextEl.querySelector('.topbar-eyebrow')) {
        contextEl.innerHTML = `<strong id="currentViewTitle">Evaluaciones Trimestrales</strong><span id="topbarIdentityMeta" class="top-meta">${EVAL_HEADER_SUBTITLE}</span>`;
      } else {
        const title = document.getElementById('currentViewTitle');
        if (title) title.textContent = 'Evaluaciones Trimestrales';
        const meta = contextEl.querySelector('.top-meta');
        if (meta) meta.textContent = EVAL_HEADER_SUBTITLE;
      }
    }

    if (topbar && actionsRow) {
      actionsRow.dataset.evalTopbarActions = '1';
      let slot = document.getElementById('evalTopbarControlsSlot');
      if (!slot) {
        slot = document.createElement('div');
        slot.id = 'evalTopbarControlsSlot';
        slot.className = 'eval-topbar-controls-slot';
        const teacherBox = topbar.querySelector('.teacher');
        if (teacherBox) topbar.insertBefore(slot, teacherBox);
        else topbar.appendChild(slot);
      }
      if (actionsRow.parentElement !== slot) {
        slot.appendChild(actionsRow);
      }
    }
  }

  /**
   * TÍTULO: Actualización veraz de los indicadores de sincronización y persistencia
   * NOMBRE TÉCNICO: refreshTruthfulSyncIndicators
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Refleja fielmente el estado real de sincronización (cargando, recuperado del servidor,
   *   borrador local, pendiente de sincronizar o guardado confirmado) evitando mostrar mensajes
   *   de confirmación en Google Sheets sin una respuesta válida del servidor.
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function refreshTruthfulSyncIndicators() {
    const t = evalState.trimester || determineCurrentTrimester(evalState.config);
    const scopeKey = getTrimesterKey(t);
    const confirmed = evalState.serverConfirmedBundleByScope?.[scopeKey] || null;
    const hasPendingAny = Boolean(
      evalState.hasUnsavedChanges ||
      evalState.hasUnsavedActivityChanges ||
      evalState.hasUnsavedCaptura ||
      evalState.hasUnsavedDesempeno ||
      evalState.hasUnsavedMensajes
    );

    if (typeof EvalSyncEngine !== 'undefined' && !EvalSyncEngine.inFlight) {
      if (hasPendingAny) {
        EvalSyncEngine.setSyncStatus('pendiente_sync', 'Pendiente de sincronizar con Google Sheets');
      } else if (evalState.sourcesState?.bundle === 'loading') {
        EvalSyncEngine.setSyncStatus('cargando', 'Recuperando datos de Google Sheets…');
      } else if (evalState.sourcesState?.bundle === 'error') {
        EvalSyncEngine.setSyncStatus('error_sync', 'Error de sincronización: borrador conservado');
      } else if (EvalSyncEngine.lastSyncTimestamp && EvalSyncEngine.status === 'guardado_servidor') {
        EvalSyncEngine.setSyncStatus('guardado_servidor', '✓ Sincronizado correctamente');
      } else if (confirmed) {
        const verLabel = confirmed.version > 0
          ? `✓ Sincronizado correctamente (v${confirmed.version})`
          : 'Conectado · Sin registros guardados en este trimestre (v0)';
        EvalSyncEngine.setSyncStatus('recuperado_servidor', verLabel);
      } else {
        EvalSyncEngine.setSyncStatus('sin_confirmar', 'Sin sincronizar aún');
      }
    }

    const capNotice = document.getElementById('evalCapturaUnsavedNotice');
    const capStatus = document.getElementById('evalCapturaPersistStatus');
    if (capNotice) {
      if (evalState.hasUnsavedCaptura) {
        capNotice.style.display = 'inline-flex';
        capNotice.textContent = '● Pendiente de sincronizar con Google Sheets';
      } else {
        capNotice.style.display = 'none';
      }
    }
    if (capStatus) {
      if (evalState.hasUnsavedCaptura) {
        capStatus.textContent = '✓ Borrador guardado en este dispositivo';
      } else if (confirmed && confirmed.version > 0) {
        capStatus.textContent = `✓ Sincronizado correctamente (v${confirmed.version})`;
      } else {
        capStatus.textContent = 'Sin cambios locales pendientes';
      }
    }

    const cfgStatus = document.getElementById('evalPersistStatus');
    if (cfgStatus) {
      if (evalState.hasUnsavedChanges) {
        cfgStatus.textContent = 'Borrador local con cambios pendientes de guardar';
      } else if (confirmed && confirmed.version > 0) {
        cfgStatus.textContent = `✓ Configuración recuperada de Google Sheets (v${confirmed.version})`;
      } else {
        cfgStatus.textContent = 'Configuración local vigente (sin sincronizar con Google Sheets)';
      }
    }

    const actStatus = document.getElementById('evalActPersistStatus');
    if (actStatus) {
      if (evalState.hasUnsavedActivityChanges) {
        actStatus.textContent = 'Cambios locales en selección (pendientes de guardar/sincronizar)';
      } else if (confirmed && confirmed.version > 0) {
        actStatus.textContent = `✓ Selección recuperada de Google Sheets (v${confirmed.version})`;
      } else {
        actStatus.textContent = 'Selección local activa (pendiente de sincronizar con Google Sheets)';
      }
    }
  }

  /**
   * Recupera todas las actividades y clases existentes evitando duplicados
   * @returns {{ classes: Array, evaluations: Array }}
   */
  function getRawActivities() {
    const gs = (typeof getGlobalState === 'function')
      ? getGlobalState()
      : (typeof state !== 'undefined' ? state : {});

    let classes = (Array.isArray(gs.classes) && gs.classes.length > 0)
      ? gs.classes
      : ((Array.isArray(gs.activities) && gs.activities.length > 0)
          ? gs.activities
          : (Array.isArray(window.dailyState?.activities) ? window.dailyState.activities : []));
    let evaluations = (Array.isArray(gs.evaluations) && gs.evaluations.length > 0)
      ? gs.evaluations
      : (Array.isArray(window.dailyState?.evaluations) ? window.dailyState.evaluations : []);

    // Cero actividades ficticias en producción: si no hay actividades cargadas, permanece como arreglo vacío
    if (!Array.isArray(classes)) classes = [];
    if (!Array.isArray(evaluations)) evaluations = [];

    // Desduplicar estrictamente por id único
    const seen = new Set();
    const uniqueClasses = [];
    classes.forEach(c => {
      if (!c || c.id === undefined || c.id === null) return;
      const sId = String(c.id);
      if (!seen.has(sId)) {
        seen.add(sId);
        uniqueClasses.push(c);
      }
    });

    return { classes: uniqueClasses, evaluations };
  }

  /**
   * Comprueba si una actividad pertenece al rango de fechas del trimestre indicado
   */
  function isActivityInPeriod(act, trimester = evalState.trimester) {
    const p = evalState.config?.periodos?.[trimester];
    const actDate = normalizeIsoDate(act?.fecha);
    if (!p || !p.inicio || !p.fin || !actDate) return true;
    return actDate >= p.inicio && actDate <= p.fin;
  }

  /**
   * Resuelve el número de lista oficial del alumno evitando índices artificiales
   * @param {Object} student 
   * @returns {number|string}
   */
  function resolveOfficialListNumber(student) {
    if (!student) return '—';
    if (typeof window.getStudentOfficialNumber === 'function') {
      const official = window.getStudentOfficialNumber(student);
      if (official !== null && official !== undefined && official > 0) return official;
    }
    const raw = student.numeroLista ?? student.numero;
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
      const parsed = parseInt(String(raw).trim(), 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    if (typeof state !== 'undefined' && state.directory && Array.isArray(state.directory.rows)) {
      const row = state.directory.rows.find(r => String(r.student?.id) === String(student.id));
      if (row?.student?.numeroLista) {
        const parsed = parseInt(String(row.student.numeroLista).trim(), 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    return '—';
  }

  /**
   * Obtiene y ordena a los alumnos activos por su número oficial de lista
   */
  function getStudentsList() {
    let raw = (typeof state !== 'undefined' && Array.isArray(state.students) && state.students.length > 0)
      ? state.students
      : [];
    const active = raw.filter(s => s && s.baja !== true && s.activo !== false);

    return active.slice().sort((a, b) => {
      const numA = resolveOfficialListNumber(a);
      const numB = resolveOfficialListNumber(b);

      if (typeof numA === 'number' && typeof numB === 'number') {
        return numA - numB;
      }
      if (typeof numA === 'number') return -1;
      if (typeof numB === 'number') return 1;

      const nameA = String(typeof fullName === 'function' ? fullName(a) : (a.nombreCompleto || a.nombres || '')).trim();
      const nameB = String(typeof fullName === 'function' ? fullName(b) : (b.nombreCompleto || b.nombres || '')).trim();
      return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' });
    });
  }

  /**
   * TÍTULO: Carga autenticada de fuentes académicas (padrón, actividades, evaluaciones y asistencia)
   * NOMBRE TÉCNICO: ensureAcademicSourcesLoaded
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Consulta de manera autenticada y en solo lectura las fuentes reales existentes del backend
   *   ('getBootstrapDataLite', 'getDailyActivities' y, cuando aplica, 'getInitialData') para
   *   garantizar que el padrón real de alumnos, las actividades y los registros de entregas,
   *   conducta y participación estén disponibles en todas las pestañas de Evaluaciones Trimestrales.
   *   Distingue explícitamente entre carga en curso, error de recuperación y ausencia real de datos.
   *
   * PARÁMETROS:
   *   @param {boolean} [force=false] Si es true, fuerza la recarga desde el servidor.
   * RESULTADO:
   *   @return {Promise<boolean>} true si las fuentes quedaron disponibles; false si hubo error o sesión cambió.
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  let _academicSourcesInFlight = null;
  async function ensureAcademicSourcesLoaded(force = false) {
    const requestUser = getAuthenticatedUser();
    const requestGen = getActiveSessionGeneration();
    const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) ||
      (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
    const canCallServer = Boolean(
      requestUser &&
      hasSession &&
      typeof window.server === 'function' &&
      ((typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10))
    );

    const hasStudentsNow = getStudentsList().length > 0;
    const rawNow = getRawActivities();
    const hasActivitiesNow = rawNow.classes.length > 0 || rawNow.evaluations.length > 0;

    if (!canCallServer) {
      evalState.sourcesState.students = hasStudentsNow ? 'loaded' : 'idle';
      evalState.sourcesState.activities = hasActivitiesNow ? 'loaded' : 'idle';
      return hasStudentsNow;
    }

    const needStudents = force || !hasStudentsNow;
    const needActivities = force || (!hasActivitiesNow && evalState.sourcesState.activities !== 'loaded');
    const t = evalState.trimester || determineCurrentTrimester(evalState.config);
    // 01/01/2027 · Etapa J (P3) · ensureAttendanceForTrimester ya consulta las cuadrículas
    // mensuales/trimestrales completas en paralelo; omitir getInitialData ahorra 1 RPC completo (~5 s).
    const needAttendance = false;

    if (!needStudents && !needActivities && !needAttendance) {
      evalState.sourcesState.students = 'loaded';
      evalState.sourcesState.activities = 'loaded';
      return true;
    }

    if (_academicSourcesInFlight && !force) {
      return _academicSourcesInFlight;
    }

    if (needStudents) evalState.sourcesState.students = 'loading';
    if (needActivities) evalState.sourcesState.activities = 'loading';
    evalState.sourcesState.errorMessage = null;

    renderTrackingPanel();
    renderActivitiesTab();

    const task = (async () => {
      try {
        const gs = (typeof state !== 'undefined' && state) ? state : (window.state || {});

        const tasks = [];

        if (needStudents) {
          tasks.push((async () => {
            const bootData = await window.server('getBootstrapDataLite');
            if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return;
            if (bootData && Array.isArray(bootData.students)) {
              gs.students = bootData.students;
              if (bootData.config && typeof bootData.config === 'object') {
                gs.config = Object.assign({}, gs.config || {}, bootData.config);
              }
              if (Array.isArray(bootData.subjects)) gs.subjects = bootData.subjects;
              if (Array.isArray(bootData.projects)) gs.projects = bootData.projects;
            }
            evalState.sourcesState.students = 'loaded';
          })());
        } else {
          evalState.sourcesState.students = 'loaded';
        }

        if (needActivities) {
          tasks.push((async () => {
            const dailyResp = await window.server('getDailyActivities');
            if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return;
            if (dailyResp && Array.isArray(dailyResp.classes)) {
              gs.classes = dailyResp.classes;
              gs.activities = dailyResp.classes;
              gs.evaluations = Array.isArray(dailyResp.evaluations) ? dailyResp.evaluations : [];
              if (window.dailyState && typeof window.dailyState === 'object') {
                window.dailyState.activities = gs.classes;
                window.dailyState.evaluations = gs.evaluations;
              }
              evalState.sourcesState.activities = 'loaded';
            } else {
              throw new Error('La respuesta de actividades del servidor no es válida.');
            }
          })());
        } else {
          evalState.sourcesState.activities = 'loaded';
        }

        if (needAttendance) {
          tasks.push((async () => {
            try {
              const attResp = await window.server('getInitialData');
              if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return;
              if (attResp && typeof attResp === 'object') gs.attendance = attResp;
            } catch (attErr) {
              console.warn('[EvaluacionesTrimestrales] Aviso al cargar asistencia:', attErr?.message || attErr);
            }
          })());
        }

        if (tasks.length) {
          const settled = await Promise.allSettled(tasks);
          const firstRej = settled.find(r => r.status === 'rejected');
          if (firstRej) throw firstRej.reason;
        }

        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return false;

        renderTrimesterSelector();
        renderTrackingPanel();
        renderActivitiesTab();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
        if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        if(force)ensureAttendanceForTrimester(t, true);
        return true;
      } catch (err) {
        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return false;
        const msg = err && err.message ? err.message : 'Error de comunicación con Google Sheets';
        evalState.sourcesState.errorMessage = msg;
        if (evalState.sourcesState.students === 'loading') evalState.sourcesState.students = 'error';
        if (evalState.sourcesState.activities === 'loading') evalState.sourcesState.activities = 'error';
        renderTrackingPanel();
        renderActivitiesTab();
        console.warn('[EvaluacionesTrimestrales] Error recuperando fuentes académicas:', msg);
        return false;
      } finally {
        _academicSourcesInFlight = null;
      }
    })();

    _academicSourcesInFlight = task;
    return task;
  }

  /**
   * TÍTULO: Generación de claves de mes YYYY-MM cubiertas por un trimestre escolar
   * NOMBRE TÉCNICO: getTrimesterMonthKeys
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE: Devuelve los meses (YYYY-MM) comprendidos entre las fechas de inicio y fin del trimestre.
   * PARA QUÉ SIRVE: Consultar únicamente los meses reales del periodo en Pase de lista.
   * POR QUÉ SE CREÓ: Evitar consultas fuera de rango al recuperar asistencia trimestral.
   * PARÁMETROS: @param {number} trimester Número de trimestre (1, 2 o 3).
   * RESULTADO: @return {string[]} Lista ordenada de claves YYYY-MM.
   * DEPENDENCIAS: evalState, normalizeIsoDate.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getTrimesterMonthKeys(trimester = evalState.trimester) {
    const p = evalState.config?.periodos?.[Number(trimester) || 1];
    const startIso = normalizeIsoDate(p?.inicio);
    const endIso = normalizeIsoDate(p?.fin);
    if (!startIso || !endIso || startIso > endIso) return [];
    const [sy, sm] = startIso.split('-').map(Number);
    const [ey, em] = endIso.split('-').map(Number);
    const months = [];
    let y = sy;
    let m = sm;
    let guard = 0;
    while ((y < ey || (y === ey && m <= em)) && guard < 18) {
      months.push(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) { m = 1; y += 1; }
      guard += 1;
    }
    return months;
  }

  /**
   * TÍTULO: Carga autenticada en solo lectura de registros mensuales de asistencia para el trimestre
   * NOMBRE TÉCNICO: ensureAttendanceForTrimester
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Recupera y almacena en caché local de sesión los registros de Pase de lista ('getMonthAttendanceGrid')
   *   de los meses del trimestre seleccionado, sin ejecutar escrituras y descartando respuestas si cambia sesión.
   * PARA QUÉ SIRVE:
   *   Alimentar en tiempo real las estadísticas de asistencia del Panel de seguimiento y los rubros dinámicos
   *   de Asistencia y Puntualidad cuando tengan ponderación > 0%.
   * POR QUÉ SE CREÓ:
   *   Reutilizar el endpoint existente getMonthAttendanceGrid sin modificar Google Apps Script ni el esquema.
   * PARÁMETROS:
   *   @param {number} [trimester=evalState.trimester] Trimestre objetivo.
   *   @param {boolean} [force=false] Forzar recarga desde servidor.
   * RESULTADO: @return {Promise<boolean>} true si se consultó correctamente o ya existían registros.
   * DEPENDENCIAS: getTrimesterMonthKeys, getAuthenticatedUser, getActiveSessionGeneration, window.server.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  const _attendanceTrimesterInFlight = {};
  if (typeof window !== 'undefined' && !window._evalAttendanceInvalidationBound) {
    window._evalAttendanceInvalidationBound = true;
    window.addEventListener('attendance-updated', (evt) => {
      const mk = String(evt?.detail?.month || '').slice(0, 7);
      if (mk && evalState.attendanceMonthlyCache && evalState.attendanceMonthlyCache[mk]) {
        delete evalState.attendanceMonthlyCache[mk];
      } else {
        evalState.attendanceMonthlyCache = {};
      }
      evalState.attendanceLoadState = { 1: 'idle', 2: 'idle', 3: 'idle' };
    });
  }
  async function ensureAttendanceForTrimester(trimester = evalState.trimester, force = false) {
    const t = Number(trimester) || 1;
    const gsScope = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const cycleStartYm = String(gsScope?.config?.cycleStart || gsScope?.attendance?.config?.cycleStart || '2026-08-01').slice(0, 7);
    const cycleEndYm = String(gsScope?.config?.cycleEnd || gsScope?.attendance?.config?.cycleEnd || '2027-07-31').slice(0, 7);
    const months = getTrimesterMonthKeys(t).filter(m => m >= cycleStartYm && m <= cycleEndYm);
    if (!months.length) {evalState.attendanceLoadState[t]='partial';return false;}

    const requestUser = getAuthenticatedUser();
    const requestGen = getActiveSessionGeneration();
    const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) ||
      (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
    const canCallServer = Boolean(
      requestUser &&
      hasSession &&
      typeof window.server === 'function' &&
      ((typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10))
    );

    const gs = gsScope;
    if (!force && gs.attendanceMonthlyGrids && typeof gs.attendanceMonthlyGrids === 'object') {
      Object.entries(gs.attendanceMonthlyGrids).forEach(([mk, grid]) => {
        if (grid && typeof grid === 'object') evalState.attendanceMonthlyCache[mk] = grid;
      });
    }
    if (!force && typeof window !== 'undefined' && window.PortafolioRamCache) {
      months.forEach((mk) => {
        if (evalState.attendanceMonthlyCache[mk]) return;
        const fullHit = window.PortafolioRamCache.get('attendanceMonth', mk);
        if (fullHit.hit && fullHit.value && fullHit.value.ok === true) {
          evalState.attendanceMonthlyCache[mk] = fullHit.value;
          return;
        }
        const roHit = window.PortafolioRamCache.get('attendanceMonthReadOnly', mk);
        if (roHit.hit && roHit.value && roHit.value.ok === true) {
          evalState.attendanceMonthlyCache[mk] = roHit.value;
        }
      });
    }

    const missingMonths = force
      ? months
      : months.filter(mk => !evalState.attendanceMonthlyCache[mk]);

    window.CarpetaPerfCenter?.countJ?.('cacheHits', months.length-missingMonths.length);
    window.CarpetaPerfCenter?.countJ?.('cacheMisses', missingMonths.length);
    if(missingMonths.length && !canCallServer){evalState.attendanceLoadState[t]='partial';return false;}
    if (!missingMonths.length) {
      evalState.attendanceLoadState[t] = 'loaded';
      window.CarpetaPerfCenter?.markVisitCacheHit?.('evaluaciones-trimestrales');
      return true;
    }

    if (_attendanceTrimesterInFlight[t] && !force) {
      return _attendanceTrimesterInFlight[t];
    }

    evalState.attendanceLoadState[t] = 'loading';
    const promise = (async () => {
      await Promise.resolve();
      if(getActiveSessionGeneration()!==requestGen)return false;
      try {
        let anyMonthFailed = false;
        let usedTrimesterEndpoint = false;
        const knownUnsupportedTrim = Boolean(window.CarpetaSyncState?.isActionUnsupported?.('getTrimesterAttendanceGrid'));
        if (!knownUnsupportedTrim) {
          try {
            // 14/12/2026 · Separar meses por grupo físico autorizado incluso al editar un límite.
            // Se preserva el mes entero para compartirlo. El cálculo filtra por fechas exactas.
            const groups=new Map();
            for(const mk of missingMonths){
              const mm = Number(String(mk).slice(5, 7));
              const key = (mm >= 8 && mm <= 11) ? 1 : (mm === 12 || (mm >= 1 && mm <= 3)) ? 2 : 3;
              if(!groups.has(key))groups.set(key,[]);
              groups.get(key).push(mk);
            }
            const trimResp={ok:true,months:{}};
            for(const [key,keys] of groups){
              const result=await window.server('getTrimesterAttendanceGrid',{trimester:key,months:keys});
              if(getActiveSessionGeneration()!==requestGen)return false;
              if(result?.ok!==true || !result.months)throw Error('Respuesta de asistencia incompleta');
              for(const mk of keys)trimResp.months[mk]=result.months[mk];
            }
            if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return false;
            if (trimResp && trimResp.ok === true && trimResp.months && typeof trimResp.months === 'object') {
              usedTrimesterEndpoint = true;
              missingMonths.forEach((mk) => {
                const mGrid = trimResp.months[mk];
                if (mGrid && mGrid.ok === true && Array.isArray(mGrid.days) && mGrid.records && typeof mGrid.records === 'object') {
                  evalState.attendanceMonthlyCache[mk] = mGrid;
                  window.PortafolioRamCache?.set?.('attendanceMonthReadOnly', mk, mGrid, { ttlMs: 180000 });
                } else {
                  anyMonthFailed = true;
                }
              });
            }
          } catch (trimErr) {
            const errMsg = String(trimErr?.message || trimErr || '');
            const isUnsupportedAction = /acción.*no.*(reconocida|soportada|válida|disponible|permitida)|unknown action|unsupported action/i.test(errMsg);
            if (!isUnsupportedAction) {
              anyMonthFailed = true;
              console.warn('[EvaluacionesTrimestrales] Error en getTrimesterAttendanceGrid (sin fallback):', errMsg);
            } else {
              console.warn('[EvaluacionesTrimestrales] Fallback a getMonthAttendanceGrid (v49):', errMsg);
            }
            if (isUnsupportedAction) {
              // Solo activar fallback mensual ante ausencia confirmada de la ruta en v49
              usedTrimesterEndpoint = false;
            } else {
              usedTrimesterEndpoint = true;
            }
          }
        }

        if (!usedTrimesterEndpoint) {
          await Promise.allSettled(missingMonths.map(async (month) => {
            try {
              const resp = await window.server('getMonthAttendanceGrid', { month });
              if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return;
              if (resp && resp.ok === true && Array.isArray(resp.days) && resp.records && typeof resp.records === 'object') {
                evalState.attendanceMonthlyCache[month] = resp;
                gs.attendanceMonthlyGrids = gs.attendanceMonthlyGrids || {};
                gs.attendanceMonthlyGrids[month] = resp;
                window.PortafolioRamCache?.set?.('attendanceMonth', month, resp, { ttlMs: 180000 });
              } else {
                anyMonthFailed = true;
              }
            } catch (monthErr) {
              anyMonthFailed = true;
              console.warn(`[EvaluacionesTrimestrales] Aviso al consultar asistencia de ${month}:`, monthErr?.message || monthErr);
            }
          }));
        }
        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) return false;
        evalState.attendanceLoadState[t] = anyMonthFailed ? 'partial' : 'loaded';
        if(anyMonthFailed && t===evalState.trimester && typeof toast==='function')toast('Asistencia incompleta. Actualiza antes de evaluar.',true);
        if (evalState.trimester === t) {
          if (evalState.activeTab === 'seguimiento') renderTrackingPanel();
          if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
          if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
          if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        }
        return !anyMonthFailed;
      } finally {
        if (_attendanceTrimesterInFlight[t]===promise)delete _attendanceTrimesterInFlight[t];
      }
    })();

    _attendanceTrimesterInFlight[t] = promise;
    return promise;
  }

  /**
   * Inicializa la vista principal de Evaluaciones Trimestrales
   */
  /** 14/12/2026 · Medir el trabajo inicial y esperar las fuentes antes de dar por terminada la consulta. */
  function loadViewJ(t,initial,start){
    const end=window.CarpetaPerfCenter?.measureJ?.(initial?'entrada':'trimestre',t,evalState.activeTab,start);
    const span=getTrimesterMonthKeys(t).join();
    const jobs=[ensureAttendanceForTrimester(t,false),hydrateTrimesterBundleFromServer(t)];
    if(initial)jobs.push(ensureAcademicSourcesLoaded(false));
    const gen=getActiveSessionGeneration();
    Promise.allSettled(jobs).then(async results=>{
      if(gen!==getActiveSessionGeneration() || t!==evalState.trimester)return;
      if(span!==getTrimesterMonthKeys(t).join())await ensureAttendanceForTrimester(t,false);
      end?.(results.every(r=>r.status==='fulfilled'&&r.value!==false)&&!!results[1].value&&evalState.attendanceLoadState[t]==='loaded');
    }).catch(()=>end?.(false));
  }
  function initEvaluacionesTrimestrales() {
    const startJ=performance.now();
    syncSessionState();
    const view = document.getElementById('evaluaciones-trimestrales');
    if (!view) return;

    syncEvalTopbarTitle();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => syncEvalTopbarTitle());
    }

    bindEventsOnce();
    ensureReorganizedModuleNavigation();

    // Determinar automáticamente el trimestre vigente según calendario si el usuario no eligió otro manualmente
    const currentActual = determineCurrentTrimester(evalState.config);
    if (!evalState.userSelectedTrimester || !evalState.trimester) {
      evalState.trimester = currentActual;
    }

    refreshTruthfulSyncIndicators();
    handleResponsiveCaptureAdaptation(true);

    renderTrimesterSelector();
    if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seguimiento') renderTrackingPanel();
    if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seleccion-actividades') renderActivitiesTab();
    if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='criterios') renderConfigTab();
    if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
    if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
    if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();

    // Recuperar fuentes reales autenticadas (padrón, actividades, evaluaciones, asistencia) y estado del trimestre
    loadViewJ(evalState.trimester,true,startJ);
  }

  /**
   * Asignación de escuchadores de eventos
   */
  let _eventsBound = false;
  function bindEventsOnce() {
    if (_eventsBound) return;

    // Búsqueda y filtro de seguimiento de alumnos
    const searchInput = document.getElementById('evalStudentSearch');
    const statusSelect = document.getElementById('evalStatusFilter');

    searchInput?.addEventListener('input', e => {
      evalState.searchQuery = (e.target.value || '').trim().toLowerCase();
      renderTrackingTable();
    });

    statusSelect?.addEventListener('change', e => {
      evalState.statusFilter = e.target.value || '';
      renderTrackingTable();
    });

    // Filtros de Selección de Actividades
    const actSearch = document.getElementById('evalActivitySearch');
    const actField = document.getElementById('evalActivityFieldFilter');
    const actType = document.getElementById('evalActivityTypeFilter');
    const actStatus = document.getElementById('evalActivityStatusFilter');

    actSearch?.addEventListener('input', e => {
      evalState.activityFilters.search = (e.target.value || '').trim().toLowerCase();
      renderActivitiesTable();
    });

    actField?.addEventListener('change', e => {
      evalState.activityFilters.field = e.target.value || '';
      renderActivitiesTable();
    });

    actType?.addEventListener('change', e => {
      evalState.activityFilters.type = e.target.value || '';
      renderActivitiesTable();
    });

    actStatus?.addEventListener('change', e => {
      evalState.activityFilters.status = e.target.value || 'all';
      renderActivitiesTable();
    });

    const actDateStart = document.getElementById('evalActivityDateStart');
    const actDateEnd = document.getElementById('evalActivityDateEnd');
    actDateStart?.addEventListener('change', e => {
      evalState.activityFilters.dateStart = e.target.value || '';
      renderActivitiesTable();
    });
    actDateEnd?.addEventListener('change', e => {
      evalState.activityFilters.dateEnd = e.target.value || '';
      renderActivitiesTable();
    });

    // Filtros y controles de Cálculo Preliminar (Etapa 4)
    const calcStudent = document.getElementById('evalCalcStudentSelect');
    const calcSubject = document.getElementById('evalCalcSubjectSelect');
    const calcMode = document.getElementById('evalCalcModeSelect');

    calcStudent?.addEventListener('change', e => {
      evalState.selectedStudentId = e.target.value || null;
      renderCalculoPreliminar();
    });
    calcSubject?.addEventListener('change', e => {
      evalState.selectedSubject = e.target.value || 'Lenguajes';
      renderCalculoPreliminar();
    });
    calcMode?.addEventListener('change', e => {
      evalState.calcMode = e.target.value || 'mixta';
      renderCalculoPreliminar();
    });

    // Checkbox seleccionar todos los visibles en tabla de actividades
    const selectAllVisibleCb = document.getElementById('evalSelectAllVisibleCheckbox');
    selectAllVisibleCb?.addEventListener('change', e => {
      toggleAllVisibleActivities(e.target.checked);
    });

    // Criterios y Periodos
    const criteriaTrimesterSelect = document.getElementById('evalCriteriaTrimesterSelect');
    criteriaTrimesterSelect?.addEventListener('change', e => {
      evalState.configTrimesterTab = Number(e.target.value) || 1;
      renderCriteriaInputs();
      updateCriteriaSumDisplay();
    });

    const periodModeSelect = document.getElementById('evalPeriodModeSelect');
    const manualChoiceSelect = document.getElementById('evalManualTrimesterChoice');
    periodModeSelect?.addEventListener('change', e => {
      const isManual = e.target.value === 'manual';
      const overrideRow = document.getElementById('evalManualOverrideRow');
      if (overrideRow) overrideRow.style.display = isManual ? 'flex' : 'none';
      evalState.config.modoPeriodo = isManual ? 'manual' : 'auto';
      markUnsavedChanges();
      validatePeriods();
    });

    manualChoiceSelect?.addEventListener('change', e => {
      evalState.config.ajusteManualTrimester = Number(e.target.value) || 1;
      markUnsavedChanges();
      renderTrimesterSelector();
    });

    // Escuchar fechas de periodos
    [1, 2, 3].forEach(t => {
      const startInput = document.getElementById(`evalDateStart${t}`);
      const endInput = document.getElementById(`evalDateEnd${t}`);
      const statusSelectT = document.getElementById(`evalStatusSelect${t}`);

      startInput?.addEventListener('change', () => {
        if (evalState.config.periodos[t]) evalState.config.periodos[t].inicio = startInput.value;
        evalState.calendarDatesPendingEdit = true;
        markUnsavedChanges();
        validatePeriods();
      });

      endInput?.addEventListener('change', () => {
        if (evalState.config.periodos[t]) evalState.config.periodos[t].fin = endInput.value;
        evalState.calendarDatesPendingEdit = true;
        markUnsavedChanges();
        validatePeriods();
      });

      statusSelectT?.addEventListener('change', () => {
        if (evalState.config.periodos[t]) evalState.config.periodos[t].estado = statusSelectT.value;
        markUnsavedChanges();
        renderTrimesterSelector();
      });
    });

    // Ciclo escolar
    const cicloInput = document.getElementById('evalCfgCiclo');
    cicloInput?.addEventListener('input', () => {
      evalState.config.cicloEscolar = cicloInput.value.trim();
      markUnsavedChanges();
    });

    // Valores de tareas, conducta y participación
    const bindValInput = (id, objPath, key) => {
      const el = document.getElementById(id);
      el?.addEventListener('input', () => {
        const val = Number(el.value);
        if (!isNaN(val)) {
          evalState.config[objPath][key] = Math.max(0, Math.min(100, val));
          markUnsavedChanges();
        }
      });
    };

    bindValInput('evalValTaskEntregada', 'valoresTareas', 'entregada');
    bindValInput('evalValTaskIncompleta', 'valoresTareas', 'incompleta');
    bindValInput('evalValTaskTarde', 'valoresTareas', 'tarde');
    bindValInput('evalValTaskNoEntregada', 'valoresTareas', 'noEntregada');

    bindValInput('evalValConductaExcelente', 'valoresConducta', 'excelente');
    bindValInput('evalValConductaAdecuada', 'valoresConducta', 'adecuada');
    bindValInput('evalValConductaApoyo', 'valoresConducta', 'requiereApoyo');

    bindValInput('evalValPartAlta', 'valoresParticipacion', 'alta');
    bindValInput('evalValPartMedia', 'valoresParticipacion', 'media');
    bindValInput('evalValPartNula', 'valoresParticipacion', 'nula');

    // Adaptación automática Captura grupal <-> Captura individual al cambiar ancho u orientación sin perder avances
    let _resizeTimer = null;
    const onViewportAdapt = () => {
      clearTimeout(_resizeTimer);
      _resizeTimer = setTimeout(() => {
        if (document.getElementById('evaluaciones-trimestrales')?.classList.contains('active')) {
          handleResponsiveCaptureAdaptation(false);
        }
      }, 120);
    };
    window.addEventListener('resize', onViewportAdapt);
    window.addEventListener('orientationchange', onViewportAdapt);

    // Advertencia de navegación
    window.addEventListener('beforeunload', e => {
      if (evalState.hasUnsavedChanges || evalState.hasUnsavedActivityChanges || evalState.hasUnsavedCaptura || evalState.hasUnsavedDesempeno || evalState.hasUnsavedMensajes) {
        e.preventDefault();
        e.returnValue = 'Tienes cambios sin guardar en Evaluaciones Trimestrales.';
      }
    });

    // Filtros y controles de Captura Grupal e Individual (Etapa 5 y 6)
    const grupalSearch = document.getElementById('evalGrupalSearch');
    const grupalStatus = document.getElementById('evalGrupalStatusFilter');
    const grupalSubject = document.getElementById('evalGrupalSubjectSelect');
    const grupalMode = document.getElementById('evalGrupalModeSelect');
    const indStudentSelect = document.getElementById('evalIndStudentSelect');

    grupalSearch?.addEventListener('input', e => {
      evalState.grupalSearch = (e.target.value || '').trim().toLowerCase();
      renderCapturaGrupal();
    });
    grupalStatus?.addEventListener('change', e => {
      evalState.grupalStatusFilter = e.target.value || 'all';
      renderCapturaGrupal();
    });
    grupalSubject?.addEventListener('change', e => {
      evalState.grupalSubject = e.target.value || 'Lenguajes';
      renderCapturaGrupal();
    });
    grupalMode?.addEventListener('change', e => {
      evalState.grupalMode = e.target.value || 'all';
      renderCapturaGrupal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && evalState.isExpandedMode) {
        const activeTag = (document.activeElement?.tagName || '').toUpperCase();
        const isEditingCell = document.activeElement?.classList?.contains('eval-cell-input') && document.activeElement?.dataset?.editing === 'true';
        if (!isEditingCell && activeTag !== 'SELECT' && activeTag !== 'TEXTAREA') {
          toggleEvalExpandedMode(false);
        }
      }
    });
    indStudentSelect?.addEventListener('change', e => {
      evalState.indStudentId = e.target.value || null;
      renderCapturaIndividual();
    });

    // Controles de Desempeño Integral y Mensajes (Etapa 6)
    const desempCatSelect = document.getElementById('evalGrupalDesempenoCategorySelect');
    const desempIndSelect = document.getElementById('evalGrupalDesempenoIndicatorSelect');
    const desempLvlSelect = document.getElementById('evalGrupalDesempenoLevelSelect');

    desempCatSelect?.addEventListener('change', e => {
      evalState.desempenoCategoryFilter = e.target.value || 'all';
      // Actualizar el selector de indicadores específicos dependientes
      if (desempIndSelect) {
        const cat = e.target.value;
        const available = cat === 'all' 
          ? INDICADORES_DESEMPENO 
          : INDICADORES_DESEMPENO.filter(i => i.categoria === cat);
        desempIndSelect.innerHTML = '<option value="all">Todos los indicadores de la categoría</option>' +
          available.map(i => `<option value="${i.id}">${i.numero}. ${i.nombre}</option>`).join('');
      }
      renderCapturaGrupal();
    });

    desempIndSelect?.addEventListener('change', e => {
      evalState.desempenoIndicatorFilter = e.target.value || 'all';
      renderCapturaGrupal();
    });

    desempLvlSelect?.addEventListener('change', e => {
      evalState.desempenoLevelFilter = e.target.value || 'all';
      renderCapturaGrupal();
    });

    // Textarea de mensaje personalizado individual (conteo reactivo y validación)
    const msgTextarea = document.getElementById('evalIndMessageTextarea');
    msgTextarea?.addEventListener('input', e => {
      const text = e.target.value || '';
      const valRes = DesempenoEngine.validateMessageText(text);
      const countEl = document.getElementById('evalIndMessageCharCount');
      const alertEl = document.getElementById('evalIndMessageOverLimitAlert');
      const saveBtn = document.getElementById('evalBtnSaveMessage');

      if (countEl) {
        countEl.textContent = `${text.length} / 245 caracteres`;
        countEl.className = 'eval-char-count' + (valRes.isOverLimit ? ' error' : (text.length > 220 ? ' warning' : ''));
      }
      if (alertEl) {
        alertEl.style.display = valRes.isOverLimit ? 'inline-block' : 'none';
      }
      if (saveBtn) {
        saveBtn.disabled = valRes.isOverLimit;
      }

      if (evalState.indStudentId) {
        DesempenoEngine.setStudentMessage(evalState.indStudentId, text, evalState.trimester);
      }
    });

    // Filtros del Banco de Recomendaciones
    const bankSearch = document.getElementById('evalBankSearchInput');
    const bankCat = document.getElementById('evalBankCategorySelect');
    const bankLvl = document.getElementById('evalBankLevelSelect');

    bankSearch?.addEventListener('input', e => {
      evalState.bancoSearch = (e.target.value || '').trim().toLowerCase();
      renderBancoMensajesModal();
    });
    bankCat?.addEventListener('change', e => {
      evalState.bancoCategory = e.target.value || 'all';
      renderBancoMensajesModal();
    });
    bankLvl?.addEventListener('change', e => {
      evalState.bancoLevel = e.target.value || 'all';
      renderBancoMensajesModal();
    });

    // Formulario de nueva recomendación
    const newRecText = document.getElementById('evalNewRecText');
    newRecText?.addEventListener('input', e => {
      const len = (e.target.value || '').length;
      const countEl = document.getElementById('evalNewRecCharCount');
      if (countEl) countEl.textContent = `${len} / 245 caracteres`;
    });

    _eventsBound = true;
  }

  function markUnsavedChanges() {
    evalState.hasUnsavedChanges = true;
    const badge = document.getElementById('evalUnsavedNotice');
    if (badge) badge.style.display = 'inline-flex';
    const status = document.getElementById('evalPersistStatus');
    if (status) status.textContent = 'Borrador modificado localmente (pendiente de sincronizar)';
    refreshTruthfulSyncIndicators();
  }

  function markUnsavedActivityChanges() {
    evalState.hasUnsavedActivityChanges = true;
    const actKey = getTrimesterKey(evalState.trimester);
    if (evalState.activitySelections && evalState.activitySelections[actKey]) {
      evalState.activitySelections[actKey].isDirty = true;
    }
    const badge = document.getElementById('evalActUnsavedNotice');
    if (badge) badge.style.display = 'inline-flex';
    const status = document.getElementById('evalActPersistStatus');
    if (status) status.textContent = 'Selección modificada localmente (pendiente de sincronizar)';
    refreshTruthfulSyncIndicators();
  }

  /**
   * TÍTULO: Hidratación autoritativa del paquete trimestral desde el servidor
   * NOMBRE TÉCNICO: hydrateTrimesterBundleFromServer
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   *
   * QUÉ HACE:
   *   Consulta 'getTrimesterEvaluationBundle' en el servidor e hidrata en memoria (sin persistir
   *   innecesariamente datos consolidados en localStorage): calificaciones, ajustes, estados de cierre,
   *   los 23 indicadores de desempeño, mensajes familiares, configuración de ponderaciones y la
   *   selección exacta de actividades (sustituyendo selecciones vacías o exclusiones eliminadas salvo
   *   borrador pendiente legítimo). Descarta respuestas tardías o de sesiones anteriores.
   *
   * PARA QUÉ SIRVE:
   *   Mantener al servidor como fuente única de la verdad institucional sin fugas entre sesiones.
   *
   * POR QUÉ SE CREÓ:
   *   Asegurar recuperación exacta y trazable del estado consolidado escolar (Etapas 7B.1–7B.3).
   *
   * PARÁMETROS:
   *   @param {number} [trimester=evalState.trimester] Trimestre a hidratar (1, 2 o 3).
   *
   * RESULTADO:
   *   @return {Promise<Object|null>} Paquete consolidado o null si se descarta/falla.
   *
   * DEPENDENCIAS: syncSessionState, getAuthenticatedUser, window.server, getTrimesterKey.
   *
   * HISTORIAL DE MODIFICACIONES:
   *   - 27/11/2026: Creación y ajustes de aislamiento por ámbito y secuencia.
   *   - 04/12/2026 (Modificación funcional - Etapa 7B.3 Últimos Ajustes Bloqueantes):
   *     * Sustitución exacta de selecciones, pesos y exclusiones (incluyendo selecciones vacías y
   *       exclusiones eliminadas) respetando únicamente borradores locales pendientes legítimos.
   *     * Eliminación de persistencia innecesaria en localStorage de datos consolidados del servidor.
   *   - 12/12/2026 (Modificación funcional - Etapa 9.2.D.2 Filtros y respuesta compacta):
   *     * Solicitud de 'compact: true' en 'getTrimesterEvaluationBundle' (retrocompatible con v48,
   *       que ignora el indicador y responde el contrato completo) y normalización exacta de 'slot'
   *       base-1 (1..3) y 'slotIndex' base-0 (0..2) al hidratar mensajes compactos (1, 2 o 3 filas).
   *   - 12/12/2026 (Modificación funcional - Etapa 9.2.D.5 Reutilización segura en cliente):
   *     * Reutilización en RAM por ámbito/sesión/ciclo/grupo/trimestre con TTL proporcional al
   *       estado del trimestre, deduplicación de solicitudes concurrentes, actualización explícita
   *       ({ force: true }), protección contra invalidación en vuelo y preservación estricta de
   *       borradores locales (isDirty). Sin persistencia en localStorage/sessionStorage/IndexedDB/SW.
   */
  async function hydrateTrimesterBundleFromServer(trimester = evalState.trimester, options = {}) {
    syncSessionState();
    const opts = (options && typeof options === 'object') ? options : {};
    const forceRefresh = opts.force === true;
    const t = Number(trimester) || 1;
    const scope = getNormalizedAcademicScope();
    const ciclo = scope.cicloEscolar;
    const grupo = scope.grupo;
    const requestUser = getAuthenticatedUser();
    const requestGen = getActiveSessionGeneration();
    if (!requestUser) return null;

    const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
    const canCallServer = (typeof window.server === 'function' && hasSession && ((typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10)));

    if (!canCallServer) return null;

    const scopeKey = `${ciclo}_${grupo}_T${t}`;
    const cacheKey = buildEvalBundleCacheKey(requestUser, requestGen, ciclo, grupo, t);
    evalState.bundleCacheByScope = evalState.bundleCacheByScope || {};
    evalState.latestHydrationSeqByScope = evalState.latestHydrationSeqByScope || {};

    // 1. Verificar caché RAM vigente por sesión, ámbito, ciclo, grupo y trimestre (salvo force: true)
    const cachedEntry = !forceRefresh ? evalState.bundleCacheByScope[cacheKey] : null;
    if (
      cachedEntry &&
      cachedEntry.user === requestUser &&
      cachedEntry.sessionGen === requestGen &&
      cachedEntry.ciclo === ciclo &&
      cachedEntry.grupo === grupo &&
      cachedEntry.trimester === t &&
      Date.now() < cachedEntry.expiresAt &&
      cachedEntry.bundle
    ) {
      if (window.carpetaPerf && typeof window.carpetaPerf.recordCacheEvent === 'function') {
        window.carpetaPerf.recordCacheEvent('eval-bundle', true);
      }
      window.CarpetaPerfCenter?.countJ?.('cacheHits',1);
      window.CarpetaPerfCenter?.markVisitCacheHit?.('evaluaciones-trimestrales');
      evalState.sourcesState.bundle = 'loaded';
      const hitSeq = ++activeHydrationSequence;
      evalState.latestHydrationSeqByScope[scopeKey] = hitSeq;
      applyHydratedTrimesterBundle(cachedEntry.bundle, t, ciclo, grupo, scopeKey, requestUser, requestGen, hitSeq);
      return cachedEntry.bundle;
    }

    // 2. Deduplicar solicitudes concurrentes para exactamente el mismo ámbito y sesión (salvo force: true)
    if (!forceRefresh && evalBundleInFlightByKey.has(cacheKey)) {
      window.CarpetaPerfCenter?.countJ?.('deduped',1);
      return evalBundleInFlightByKey.get(cacheKey);
    }

    if (window.carpetaPerf && typeof window.carpetaPerf.recordCacheEvent === 'function') {
      window.carpetaPerf.recordCacheEvent('eval-bundle', false);
    }

    const currentSeq = ++activeHydrationSequence;
    window.CarpetaPerfCenter?.countJ?.('cacheMisses',1);
    const startEpoch = evalBundleInvalidationEpoch;
    evalState.latestHydrationSeqByScope[scopeKey] = currentSeq;
    evalState.sourcesState.bundle = 'loading';
    if (evalState.trimester === t && typeof EvalSyncEngine !== 'undefined' && !EvalSyncEngine.inFlight) {
      const hasPendingLocal = Boolean(evalState.hasUnsavedChanges || evalState.hasUnsavedActivityChanges || evalState.hasUnsavedCaptura || evalState.hasUnsavedDesempeno || evalState.hasUnsavedMensajes);
      if (!hasPendingLocal) {
        EvalSyncEngine.setSyncStatus('cargando', 'Recuperando datos de Google Sheets…');
      }
    }

    const fetchPromise = (async () => {
      try {
        const res = await window.server('getTrimesterEvaluationBundle', {
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          compact: true,
          includeHistory: false
        });

        // Descartar si el usuario cambió, cerró sesión o inició una nueva generación de sesión durante la solicitud
        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
          console.warn(`[hydrateTrimesterBundleFromServer] Respuesta descartada para ${scopeKey}: la sesión cambió o venció durante la solicitud.`);
          return null;
        }

        // VALIDACIÓN DE VIGENCIA: Descartar inmediatamente respuestas obsoletas/tardías o invalidadas en vuelo
        if (currentSeq < evalState.latestHydrationSeqByScope[scopeKey] || startEpoch !== evalBundleInvalidationEpoch) {
          console.warn(`[hydrateTrimesterBundleFromServer] Respuesta tardía/invalidada descartada para ${scopeKey} (secuencia ${currentSeq})`);
          return null;
        }

        if (res && res.ok === true && res.data) {
          const bundle = res.data;
          const ttlInfo = resolveEvalBundleTtlInfo(bundle);
          const nowMs = Date.now();
          evalState.bundleCacheByScope[cacheKey] = {
            bundle,
            version: typeof bundle.version === 'number' ? bundle.version : 0,
            batchId: bundle.batchIdVigente || null,
            trimesterState: ttlInfo.state,
            fetchedAt: nowMs,
            expiresAt: nowMs + ttlInfo.ttlMs,
            ttlMs: ttlInfo.ttlMs,
            user: requestUser,
            sessionGen: requestGen,
            ciclo,
            grupo,
            trimester: t,
            seq: currentSeq
          };
          applyHydratedTrimesterBundle(bundle, t, ciclo, grupo, scopeKey, requestUser, requestGen, currentSeq);
          return bundle;
        }
        evalState.sourcesState.bundle = 'error';
        return null;
      } catch (err) {
        evalState.sourcesState.bundle = 'error';
        if (evalState.trimester === t && typeof EvalSyncEngine !== 'undefined' && !EvalSyncEngine.inFlight) {
          EvalSyncEngine.setSyncStatus('error_sync', 'Error de sincronización: borrador conservado');
        }
        console.warn('[EvaluacionesTrimestrales] No se pudo hidratar bundle desde servidor:', err);
        return null;
      } finally {
        if (evalBundleInFlightByKey.get(cacheKey) === fetchPromise) {
          evalBundleInFlightByKey.delete(cacheKey);
        }
      }
    })();

    evalBundleInFlightByKey.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  /**
   * Aplica a evalState un bundle trimestral consolidado (proveniente del servidor o de caché RAM vigente),
   * preservando siempre los borradores locales pendientes (isDirty / hasUnsaved*).
   */
  function applyHydratedTrimesterBundle(bundle, t, ciclo, grupo, scopeKey, requestUser, requestGen, currentSeq) {

        // Aislar versiones estrictamente por ciclo, grupo y trimestre (solo versiones válidas numéricas)
        evalState.syncVersions = evalState.syncVersions || {};
        if (typeof bundle.version === 'number') {
          evalState.syncVersions[scopeKey] = bundle.version;
        }
        if (evalState.trimester === t) {
          evalState.syncVersion = (typeof evalState.syncVersions[scopeKey] === 'number') ? evalState.syncVersions[scopeKey] : 0;
        }

        if (!evalState.closureStore[t]) evalState.closureStore[t] = {};

        // 1. Recuperar calificaciones, modalidades, ajustes, autorizaciones, estados y desgloses consolidados
        if (Array.isArray(bundle.calificaciones)) {
          evalState.capturaStore = evalState.capturaStore || {};
          evalState.manualAdjustments = evalState.manualAdjustments || {};
          evalState.evaluations = evalState.evaluations || {};

          const califsByStudent = {};
          bundle.calificaciones.forEach(c => {
            if (!c || !c.alumnoId) return;
            const sId = String(c.alumnoId);
            if (!califsByStudent[sId]) califsByStudent[sId] = [];
            califsByStudent[sId].push(c);

            // Adaptar a estructura real utilizada por capturaStore (respetando borradores locales pendientes)
            const capKey = getCapturaItemKey(sId, c.campoFormativo, t);
            const existingCapMatch = findScopedSubjectEntry(evalState.capturaStore, sId, c.campoFormativo, t);
            const existingCap = existingCapMatch.value;
            if (!existingCap || !existingCap.isDirty) {
              let desgloseAuto = {};
              try { desgloseAuto = typeof c.desgloseAutoJson === 'string' ? JSON.parse(c.desgloseAutoJson) : (c.desgloseAuto || {}); } catch(e) {}
              let desgloseManual = {};
              try { desgloseManual = typeof c.desgloseManualJson === 'string' ? JSON.parse(c.desgloseManualJson) : (c.desgloseManual || {}); } catch(e) {}
              let configAplicada = {};
              try { configAplicada = typeof c.configAplicadaJson === 'string' ? JSON.parse(c.configAplicadaJson) : (c.configAplicada || {}); } catch(e) {}
              let actividadesRef = [];
              try { actividadesRef = typeof c.actividadesRefJson === 'string' ? JSON.parse(c.actividadesRefJson) : (c.actividadesRef || []); } catch(e) {}

              const exactMeta = (configAplicada && typeof configAplicada.exactPrecision === 'object' && configAplicada.exactPrecision)
                ? configAplicada.exactPrecision
                : {};
              const restoredManualRubrics = {};
              if (desgloseManual && typeof desgloseManual === 'object') {
                Object.entries(desgloseManual).forEach(([rk, rv]) => {
                  if (rv && typeof rv === 'object' && rv.grade10 !== null && rv.grade10 !== undefined && !isNaN(Number(rv.grade10))) {
                    restoredManualRubrics[rk] = Number(rv.grade10);
                  }
                });
              }
              const restoredAuthOfficial = (c.authorizedGrade !== null && c.authorizedGrade !== undefined && c.authorizedGrade !== '')
                ? Number(c.authorizedGrade)
                : null;
              const restoredExactAuth = (exactMeta.exactAuthorizedGrade !== null && exactMeta.exactAuthorizedGrade !== undefined && exactMeta.exactAuthorizedGrade !== '')
                ? Number(exactMeta.exactAuthorizedGrade)
                : ((c.calcGradePreliminar !== null && c.calcGradePreliminar !== undefined && c.calcGradePreliminar !== '')
                  ? Number(c.calcGradePreliminar)
                  : restoredAuthOfficial);

              evalState.capturaStore[capKey] = {
                mode: c.modalidad || 'asistida',
                manualExam: (c.examenGrade !== null && c.examenGrade !== undefined && c.examenGrade !== '') ? Number(c.examenGrade) : null,
                manualGrade: (c.modalidad === 'manual' && Object.keys(restoredManualRubrics).length === 0 && restoredExactAuth !== null) ? restoredExactAuth : null,
                manualRubrics: restoredManualRubrics,
                adjustedGrade: (c.ajusteManual !== null && c.ajusteManual !== undefined && c.ajusteManual !== '') ? Number(c.ajusteManual) : null,
                adjustmentReason: c.motivoAjuste || '',
                exactAuthorizedGrade: (c.status === 'AUTORIZADA' || c.status === 'CERRADA' || c.status === 'PUBLICADA') ? restoredExactAuth : null,
                authorizedGrade: restoredAuthOfficial,
                officialGrade: restoredAuthOfficial,
                isAuthorized: (c.status === 'AUTORIZADA' || c.status === 'CERRADA' || c.status === 'PUBLICADA'),
                authorizedAt: c.authorizedAt || null,
                authorizedBy: c.authorizedPor || null,
                desgloseAuto: desgloseAuto,
                desgloseManual: desgloseManual,
                configAplicada: configAplicada,
                actividadesRef: actividadesRef,
                calcGradeOriginal: (c.calcGradeOriginal !== null && c.calcGradeOriginal !== undefined && c.calcGradeOriginal !== '') ? Number(c.calcGradeOriginal) : null,
                calcGradePreliminar: (c.calcGradePreliminar !== null && c.calcGradePreliminar !== undefined && c.calcGradePreliminar !== '') ? Number(c.calcGradePreliminar) : null,
                status: c.status || 'PENDIENTE',
                needsReauthorization: false,
                isDirty: false
              };
            }

            // Adaptar ajustes manuales a manualAdjustments (respetando borradores locales pendientes)
            if (c.ajusteManual !== null && c.ajusteManual !== undefined && c.ajusteManual !== '') {
              const adjKey = getAdjustmentKey(sId, c.campoFormativo, t);
              const existingAdjMatch = findScopedSubjectEntry(evalState.manualAdjustments, sId, c.campoFormativo, t);
              if (!existingAdjMatch.value || !existingAdjMatch.value.isDirty) {
                evalState.manualAdjustments[adjKey] = {
                  adjustedGrade: Number(c.ajusteManual),
                  reason: c.motivoAjuste || '',
                  isDirty: false
                };
              }
            }
          });

          // Limpiar estados locales obsoletos para alumnos sin registros consolidados
          for (const sId in evalState.closureStore[t]) {
            if (!califsByStudent[sId]) {
              delete evalState.closureStore[t][sId];
            }
          }

          for (const sId in califsByStudent) {
            const list = califsByStudent[sId];
            const isPublished = list.length > 0 && list.every(c => c.status === 'PUBLICADA');
            const isClosed = list.length > 0 && list.every(c => c.status === 'CERRADA' || c.status === 'PUBLICADA');
            const isCorrection = list.some(c => c.status === 'EN_CORRECCION');
            const evalKey = `${ciclo}_${grupo}_T${t}_${sId}`;

            if (isPublished) {
              evalState.closureStore[t][sId] = { status: 'PUBLICADA', publicada: true, version: evalState.syncVersions[scopeKey] || 0 };
              if (!evalState.evaluations[evalKey]) evalState.evaluations[evalKey] = { modalidad: 'Mixta' };
              evalState.evaluations[evalKey].estado = 'publicada';
            } else if (isClosed) {
              evalState.closureStore[t][sId] = { status: 'CERRADA', version: evalState.syncVersions[scopeKey] || 0 };
              if (!evalState.evaluations[evalKey]) evalState.evaluations[evalKey] = { modalidad: 'Mixta' };
              evalState.evaluations[evalKey].estado = 'cerrada';
            } else if (isCorrection) {
              evalState.closureStore[t][sId] = { status: 'EN_CORRECCION', version: evalState.syncVersions[scopeKey] || 0 };
              if (!evalState.evaluations[evalKey]) evalState.evaluations[evalKey] = { modalidad: 'Mixta' };
              evalState.evaluations[evalKey].estado = 'en_correccion';
            } else {
              delete evalState.closureStore[t][sId];
              if (evalState.evaluations[evalKey]) evalState.evaluations[evalKey].estado = 'abierta';
            }
          }
          // Datos consolidados del servidor se mantienen únicamente en memoria (sin duplicar en localStorage)
        }

        // 2. Reconstruir correctamente los 23 indicadores agrupando por alumno e indicadorId
        // Jamás interpretar una valoración individual E/B/R/A como un objeto JSON
        if (Array.isArray(bundle.desempeno)) {
          if (!evalState.desempenoStore) evalState.desempenoStore = {};
          if (!evalState.desempenoStore[t]) evalState.desempenoStore[t] = {};

          const groupedDesemp = {};
          bundle.desempeno.forEach(d => {
            if (!d || !d.alumnoId) return;
            const sId = String(d.alumnoId);
            if (!groupedDesemp[sId]) {
              groupedDesemp[sId] = {
                ratings: {},
                isReviewed: false,
                updatedAt: d.actualizadoEn || d.creadoEn || new Date().toISOString()
              };
            }
            const grp = groupedDesemp[sId];
            if (d.estadoRevision === 'revisado') grp.isReviewed = true;
            if (d.actualizadoEn) grp.updatedAt = d.actualizadoEn;

            // Procesar valoración: puede ser fila individual (indicadorId -> valoracion) o lote JSON
            if (d.indicadorId && d.indicadorId !== '23_INDICADORES_COMPLETOS' && typeof d.valoracion === 'string' && d.valoracion.length <= 2) {
              // Valoración individual directa: 'E', 'B', 'R', 'A' (sin intentar JSON.parse)
              grp.ratings[d.indicadorId] = d.valoracion.trim().toUpperCase();
            } else if (typeof d.valoracion === 'string' && d.valoracion.trim().startsWith('{')) {
              try {
                const parsed = JSON.parse(d.valoracion);
                if (parsed && typeof parsed === 'object') Object.assign(grp.ratings, parsed);
              } catch (e) {}
            } else if (typeof d.valoracion === 'object' && d.valoracion !== null && !Array.isArray(d.valoracion)) {
              Object.assign(grp.ratings, d.valoracion);
            } else if (d.indicadorId && d.valoracion) {
              grp.ratings[d.indicadorId] = String(d.valoracion).trim().toUpperCase();
            }
          });

          for (const sId in groupedDesemp) {
            if (!evalState.desempenoStore[t][sId] || !evalState.desempenoStore[t][sId].isDirty) {
              const grp = groupedDesemp[sId];
              evalState.desempenoStore[t][sId] = {
                ratings: grp.ratings,
                isReviewed: grp.isReviewed,
                requiresReview: !grp.isReviewed,
                updatedAt: grp.updatedAt,
                isDirty: false
              };
            }
          }
        }

        // 3. Hidratar mensajes familiares consolidados en memoria (soporta 3 mensajes y retrocompatibilidad con 1 campo)
        if (Array.isArray(bundle.mensajes)) {
          if (!evalState.mensajesStore) evalState.mensajesStore = {};
          if (!evalState.mensajesStore[t]) evalState.mensajesStore[t] = {};
          const groupedByStudent = {};
          bundle.mensajes.forEach(m => {
            if (!m || !m.alumnoId) return;
            const sId = String(m.alumnoId);
            if (!groupedByStudent[sId]) groupedByStudent[sId] = [];
            groupedByStudent[sId].push(m);
          });
          Object.entries(groupedByStudent).forEach(([sId, rows]) => {
            const existing = evalState.mensajesStore[t][sId];
            if (existing && existing.isDirty) return;
            const lastRow = rows[rows.length - 1];
            let slots = null;
            if (Array.isArray(lastRow.mensajes) || Array.isArray(lastRow.messages)) {
              const arr = Array.isArray(lastRow.mensajes) ? lastRow.mensajes : lastRow.messages;
              slots = [String(arr[0] || ''), String(arr[1] || ''), String(arr[2] || '')];
            } else if (typeof lastRow.mensajesJson === 'string' && lastRow.mensajesJson.trim().startsWith('[')) {
              try {
                const parsed = JSON.parse(lastRow.mensajesJson);
                if (Array.isArray(parsed)) slots = [String(parsed[0] || ''), String(parsed[1] || ''), String(parsed[2] || '')];
              } catch (_) {}
            } else if (rows.some(r => r.slot !== undefined || r.slotIndex !== undefined || /_M[123]$/.test(String(r.id || '')))) {
              slots = ['', '', ''];
              rows.forEach(r => {
                const mMatch = String(r.id || '').match(/_M([123])$/);
                let idx = 0;
                if (r.slotIndex !== undefined && r.slotIndex !== null && r.slotIndex !== '') {
                  idx = Number(r.slotIndex);
                } else if (r.slot !== undefined && r.slot !== null && r.slot !== '') {
                  const sNum = Number(r.slot);
                  idx = (sNum >= 1 && sNum <= 3) ? (sNum - 1) : sNum;
                } else if (mMatch) {
                  idx = Number(mMatch[1]) - 1;
                }
                if (idx >= 0 && idx <= 2) slots[idx] = String(r.mensaje || r.message || '');
              });
            } else {
              const msgTxt = String(lastRow.mensaje || lastRow.message || '');
              const prevSlots = Array.isArray(existing?.messages) ? existing.messages : ['', '', ''];
              slots = [msgTxt, String(prevSlots[1] || ''), String(prevSlots[2] || '')];
            }
            const primaryTxt = slots[0].trim() ? slots[0] : (slots.find(x => x.trim()) || '');
            evalState.mensajesStore[t][sId] = {
              message: primaryTxt,
              mensaje: primaryTxt,
              messages: slots,
              templateId: lastRow.templateId || null,
              isReviewed: (lastRow.estadoRevision === 'revisado' || lastRow.isReviewed === true),
              estadoRevision: lastRow.estadoRevision || (lastRow.isReviewed === true ? 'revisado' : 'pendiente'),
              updatedAt: lastRow.actualizadoEn || lastRow.creadoEn || new Date().toISOString(),
              isDirty: false
            };
          });
        }

        // 4. Hidratar exactamente selecciones, pesos y exclusiones consolidados
        // Una selección vacía o una exclusión eliminada sustituye íntegramente el estado anterior,
        // salvo que exista un borrador pendiente legítimo.
        const actKey = getTrimesterKey(t);
        const existingActMatch = findScopedTrimesterEntry(evalState.activitySelections, t);
        const hasPendingActivityDraft = Boolean(
          evalState.hasUnsavedActivityChanges ||
          existingActMatch.value?.isDirty === true
        );
        if (!hasPendingActivityDraft) {
          evalState.activitySelections = evalState.activitySelections || {};
          if (Array.isArray(bundle.actividades)) {
            const selectedIds = [];
            const customWeights = {};
            const exclusions = {};
            let hasCustomWeight = false;

            bundle.actividades.forEach(a => {
              if (!a || typeof a !== 'object') return;
              const aId = String(a.actividadId || a.id || '').trim();
              if (!aId) return;

              const isSelected = !(a.seleccionada === false || a.seleccionada === 'false');
              if (isSelected && !selectedIds.includes(aId)) {
                selectedIds.push(aId);
              }

              if (a.peso !== undefined && a.peso !== null && a.peso !== '') {
                const pNum = Number(a.peso);
                if (!isNaN(pNum) && isFinite(pNum) && pNum > 0) {
                  customWeights[aId] = pNum;
                  if (pNum !== 1.0) hasCustomWeight = true;
                }
              }

              const rawExcl = a.exclusionesAlumnos !== undefined
                ? a.exclusionesAlumnos
                : (a.exclusionesAlumnosJson !== undefined ? a.exclusionesAlumnosJson : a.exclusions);
              if (rawExcl !== undefined && rawExcl !== null) {
                let parsedExcl = rawExcl;
                if (typeof rawExcl === 'string') {
                  try { parsedExcl = JSON.parse(rawExcl); } catch (e) { parsedExcl = []; }
                }
                if (Array.isArray(parsedExcl) && parsedExcl.length > 0) {
                  exclusions[aId] = parsedExcl.map(String);
                }
              }
            });

            evalState.activitySelections[actKey] = {
              weightMode: hasCustomWeight ? 'custom' : 'uniform',
              selectedIds: selectedIds,
              customWeights: hasCustomWeight ? customWeights : {},
              exclusions: exclusions,
              isDirty: false,
              updatedAt: new Date().toISOString()
            };
          } else if (bundle.actividades && typeof bundle.actividades === 'object') {
            const src = bundle.actividades;
            const rawWeights = (src.customWeights && typeof src.customWeights === 'object')
              ? Object.assign({}, src.customWeights)
              : {};
            const rawExcl = (src.exclusions && typeof src.exclusions === 'object')
              ? src.exclusions
              : {};
            const cleanExcl = {};
            for (const [k, v] of Object.entries(rawExcl)) {
              if (Array.isArray(v) && v.length > 0) cleanExcl[k] = v.map(String);
            }
            const weightMode = src.weightMode === 'custom' ? 'custom' : 'uniform';
            evalState.activitySelections[actKey] = {
              weightMode: weightMode,
              selectedIds: Array.isArray(src.selectedIds) ? src.selectedIds.map(String) : [],
              customWeights: weightMode === 'custom' ? rawWeights : {},
              exclusions: cleanExcl,
              hasExplicitSelection: true,
              isDirty: false,
              updatedAt: src.updatedAt || new Date().toISOString()
            };
          }
        }

        // 5. Hidratar configuración consolidada en memoria (ponderaciones y demás valores institucionales)
        if (bundle.config && typeof bundle.config === 'object' && !evalState.hasUnsavedChanges) {
          evalState.config = evalState.config || {};

          // Adaptar ponderaciones y porcentajes bidireccionalmente
          const incomingWeights = bundle.config.ponderaciones || bundle.config.porcentajes;
          if (incomingWeights && typeof incomingWeights === 'object') {
            evalState.config.porcentajes = evalState.config.porcentajes || {};
            evalState.config.porcentajes[t] = Object.assign({}, incomingWeights);

            evalState.config.ponderaciones = evalState.config.ponderaciones || {};
            evalState.config.ponderaciones[t] = Object.assign({}, incomingWeights);
          }

          // Recuperar demás valores institucionales
          if (bundle.config.valoresTareas && typeof bundle.config.valoresTareas === 'object') {
            evalState.config.valoresTareas = Object.assign({}, evalState.config.valoresTareas || {}, bundle.config.valoresTareas);
          }
          if (bundle.config.valoresConducta && typeof bundle.config.valoresConducta === 'object') {
            evalState.config.valoresConducta = Object.assign({}, evalState.config.valoresConducta || {}, bundle.config.valoresConducta);
          }
          if (bundle.config.valoresParticipacion && typeof bundle.config.valoresParticipacion === 'object') {
            evalState.config.valoresParticipacion = Object.assign({}, evalState.config.valoresParticipacion || {}, bundle.config.valoresParticipacion);
          }
          if (bundle.config.configAsistencia && typeof bundle.config.configAsistencia === 'object') {
            evalState.config.configAsistencia = Object.assign({}, evalState.config.configAsistencia || {}, bundle.config.configAsistencia);
          }
          if (bundle.config.ajustesAdmin && typeof bundle.config.ajustesAdmin === 'object') {
            evalState.config.ajustesAdmin = Object.assign({}, evalState.config.ajustesAdmin || {}, bundle.config.ajustesAdmin);
          }
          // Etapa 8.3: Hidratar fechas institucionales válidas sin sobrescribir con cadenas vacías ni destruir cambios locales sin guardar
          const srvStart = normalizeIsoDate(bundle.config.fechaInicio || bundle.config.inicio);
          const srvEnd = normalizeIsoDate(bundle.config.fechaFin || bundle.config.fin);
          if (!evalState.hasUnsavedChanges && evalState.config?.periodos?.[t]) {
            if (srvStart) evalState.config.periodos[t].inicio = srvStart;
            if (srvEnd) evalState.config.periodos[t].fin = srvEnd;
          }
          if (bundle.config.estadoPeriodo === 'publicado' && evalState.config?.periodos?.[t]) {
            evalState.config.periodos[t].estado = 'published';
          } else if (bundle.config.estadoPeriodo === 'cerrado' && evalState.config?.periodos?.[t]) {
            evalState.config.periodos[t].estado = 'completed';
          }
        }

        // Etapa 8.3: Hidratar calendario institucional completo (T1, T2, T3) y sello temporal desde el servidor
        if (bundle.periodosInstitucionales && !evalState.config.calendarDraftJ) {
          evalState.calendarBaseActualizadoEn = String(bundle.periodosInstitucionales.calendarActualizadoEn || '').trim();
          evalState.serverCalendarConfigured = Boolean(bundle.periodosInstitucionales.calendarConfigured);
        }
        if (!evalState.hasUnsavedChanges && !evalState.calendarDatesPendingEdit && bundle.periodosInstitucionales?.periods && evalState.config?.periodos) {
          [1, 2, 3].forEach(pNum => {
            const pSrv = bundle.periodosInstitucionales.periods[pNum];
            if (!pSrv || !evalState.config.periodos[pNum]) return;
            const pS = normalizeIsoDate(pSrv.fechaInicio);
            const pE = normalizeIsoDate(pSrv.fechaFin);
            if (pS) evalState.config.periodos[pNum].inicio = pS;
            if (pE) evalState.config.periodos[pNum].fin = pE;
          });
        }

        // 5.1. Hidratar metadatos de publicación grupal vigente (Etapa 7C) e historial
        evalState.publicationStore = evalState.publicationStore || { 1: null, 2: null, 3: null };
        if (bundle.publicacionVigente && bundle.publicacionVigente.publicada) {
          evalState.publicationStore[t] = Object.assign({}, bundle.publicacionVigente);
        } else {
          evalState.publicationStore[t] = null;
        }
        evalState.historyMetaByScope = evalState.historyMetaByScope || {};
        const historyAllKey = `${scopeKey}_ALL`;
        if (Array.isArray(bundle.historial)) {
          evalState.historyStore = bundle.historial.slice();
          evalState.historyMetaByScope[historyAllKey] = {
            status: bundle.historial.length > 0 ? 'loaded' : 'empty',
            count: bundle.historial.length,
            items: bundle.historial.slice(),
            error: null,
            user: requestUser,
            sessionGen: requestGen,
            seq: (evalState.historyMetaByScope[historyAllKey]?.seq || 0) + 1,
            inFlightPromise: null
          };
        } else if (bundle.historialDeferred === true) {
          const histCount = Number.isFinite(Number(bundle.historialCount)) ? Number(bundle.historialCount) : null;
          if (evalState.trimester === t) evalState.historyStore = [];
          evalState.historyMetaByScope[historyAllKey] = {
            status: histCount === 0 ? 'empty' : 'idle',
            count: histCount,
            items: histCount === 0 ? [] : null,
            error: null,
            user: requestUser,
            sessionGen: requestGen,
            seq: (evalState.historyMetaByScope[historyAllKey]?.seq || 0) + 1,
            inFlightPromise: null
          };
        }

        // 6. Independencia de solicitudes entre trimestres y estado veraz de sincronización
        evalState.sourcesState.bundle = 'loaded';
        evalState.serverConfirmedBundleByScope = evalState.serverConfirmedBundleByScope || {};
        evalState.serverConfirmedBundleByScope[scopeKey] = {
          version: (typeof bundle.version === 'number') ? bundle.version : 0,
          hydratedAt: new Date().toISOString()
        };

        if (currentSeq === activeHydrationSequence && evalState.trimester === t) {
          refreshTruthfulSyncIndicators();
          if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seguimiento') renderTrackingPanel();
          renderTrimesterSelector();
          if (evalState.activeTab === 'seleccion-actividades') {
            if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seleccion-actividades') renderActivitiesTab();
          } else if (evalState.activeTab === 'criterios') {
            if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='criterios') renderConfigTab();
          } else if (evalState.activeTab === 'resumen-general') {
            renderResumenGeneralTab();
          } else if (evalState.activeTab === 'captura-grupal') {
            renderCapturaGrupal();
          } else if (evalState.activeTab === 'captura-individual') {
            renderCapturaIndividual();
          }
        }
  }

  /**
   * TÍTULO: Resolución automática del modo de captura según el ancho útil de pantalla
   * NOMBRE TÉCNICO: resolveAdaptiveCaptureMode
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Determina si el espacio disponible en pantalla favorece Captura grupal (computadora y tableta
   *   en orientación amplia >= 900 px) o Captura individual (celular y tableta vertical < 900 px).
   * PARA QUÉ SIRVE:
   *   Mostrar exclusivamente una interfaz de captura en el menú principal adaptada al dispositivo real.
   * POR QUÉ SE CREÓ:
   *   Eliminar la duplicidad simultánea de Captura grupal e individual y evitar depender de user-agent.
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {'captura-grupal'|'captura-individual'}
   * DEPENDENCIAS: window.innerWidth.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B Multidispositivo): Creación inicial.
   */
  const EVAL_GRUPAL_MIN_WIDTH = 900;
  function resolveAdaptiveCaptureMode() {
    const w = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1280;
    return w >= EVAL_GRUPAL_MIN_WIDTH ? 'captura-grupal' : 'captura-individual';
  }

  /**
   * TÍTULO: Reorganización del menú principal y creación del contenedor de Resumen general independiente
   * NOMBRE TÉCNICO: ensureReorganizedModuleNavigation
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Retira visualmente la pestaña «Cálculo preliminar» del menú principal sin eliminar el motor interno,
   *   crea la pestaña principal única «Resumen general» antes de «Criterios y periodos» junto con su
   *   contenedor #evalTabResumenGeneral, y retira la subpestaña «Resumen de evaluación» de Captura individual.
   * PARA QUÉ SIRVE:
   *   Consolidar la navegación en 5 apartados claros sin modificar index.html (archivo núcleo protegido).
   * POR QUÉ SE CREÓ:
   *   Cumplir las reglas de arquitectura blindada de GEMINI.md y la simplificación funcional de Etapa 7B.
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: DOM de #evaluaciones-trimestrales.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B Multidispositivo): Creación inicial.
   */
  function ensureReorganizedModuleNavigation() {
    const view = document.getElementById('evaluaciones-trimestrales');
    const moduleTabs = view?.querySelector('.eval-module-tabs');
    if (!view || !moduleTabs) return;

    // 1. Retirar visualmente «Cálculo preliminar» del menú principal (conservando motor interno)
    const calcBtn = moduleTabs.querySelector('.eval-tab-btn[data-tab="calculo-preliminar"]');
    if (calcBtn) {
      calcBtn.style.display = 'none';
      calcBtn.setAttribute('aria-hidden', 'true');
      calcBtn.tabIndex = -1;
    }

    // 2. Incorporar «Resumen general» como pestaña principal única antes de «Criterios y periodos»
    if (!moduleTabs.querySelector('.eval-tab-btn[data-tab="resumen-general"]')) {
      const resumenBtn = document.createElement('button');
      resumenBtn.type = 'button';
      resumenBtn.className = 'eval-tab-btn';
      resumenBtn.dataset.action = 'eval-switch-tab';
      resumenBtn.dataset.tab = 'resumen-general';
      resumenBtn.setAttribute('role', 'tab');
      resumenBtn.setAttribute('aria-selected', 'false');
      resumenBtn.innerHTML = `
        <svg class="eval-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10"/><path d="M7 13h6"/><path d="M7 17h4"/></svg>
        Resumen general
      `;
      const criteriosBtn = moduleTabs.querySelector('.eval-tab-btn[data-tab="criterios"]');
      if (criteriosBtn) {
        moduleTabs.insertBefore(resumenBtn, criteriosBtn);
      } else {
        moduleTabs.appendChild(resumenBtn);
      }
    }

    // 3. Crear el contenedor #evalTabResumenGeneral si aún no existe
    if (!document.getElementById('evalTabResumenGeneral')) {
      const tabResumen = document.createElement('div');
      tabResumen.id = 'evalTabResumenGeneral';
      tabResumen.className = 'eval-tab-content hidden-tab';
      const indTab = document.getElementById('evalTabCapturaIndividual');
      if (indTab && indTab.parentNode) {
        indTab.insertAdjacentElement('afterend', tabResumen);
      } else {
        view.appendChild(tabResumen);
      }
    }

    // 4. Ocultar subpestaña duplicada «Resumen de evaluación» dentro de Captura individual
    const indResumenBtn = document.querySelector('#evalTabCapturaIndividual .eval-ind-subtab-btn[data-subtab="resumen"]');
    if (indResumenBtn) {
      indResumenBtn.style.display = 'none';
      indResumenBtn.setAttribute('aria-hidden', 'true');
    }
    // Renombrar limpiamente las 3 subpestañas de Captura individual sin numeración redundante
    const indSubtabLabels = {
      academicas: '📊 Calificaciones por campo',
      desempeno: '⭐ Desempeño integral',
      mensaje: '💬 Mensajes familiares'
    };
    Object.entries(indSubtabLabels).forEach(([key, label]) => {
      const b = document.querySelector(`#evalTabCapturaIndividual .eval-ind-subtab-btn[data-subtab="${key}"]`);
      if (b) b.textContent = label;
    });
  }

  /**
   * TÍTULO: Adaptación automática de pestañas y estado al cambiar el ancho u orientación del dispositivo
   * NOMBRE TÉCNICO: handleResponsiveCaptureAdaptation
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Muestra exclusivamente «Captura grupal» (>= 900 px) o «Captura individual» (< 900 px) en la barra
   *   de navegación principal. Si el docente se encuentra capturando al rotar o redimensionar la pantalla,
   *   migra suavemente entre ambas interfaces conservando trimestre, alumno, campo, sección y borradores locales.
   * PARA QUÉ SIRVE:
   *   Garantizar continuidad de trabajo sin pérdida de capturas en computadora, tableta y celular.
   * POR QUÉ SE CREÓ:
   *   Cumplir la adaptación automática por ancho/orientación sin mostrar ambas capturas a la vez.
   * PARÁMETROS: @param {boolean} [isInit=false] Indica si se ejecuta durante la inicialización.
   * RESULTADO: @return {'captura-grupal'|'captura-individual'} Modo de captura activo para el ancho actual.
   * DEPENDENCIAS: resolveAdaptiveCaptureMode, ensureReorganizedModuleNavigation, switchEvalTab, evalState.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B Multidispositivo): Creación inicial.
   */
  function handleResponsiveCaptureAdaptation(isInit = false) {
    ensureReorganizedModuleNavigation();
    const desiredMode = resolveAdaptiveCaptureMode();
    const prevMode = evalState.lastAdaptiveCaptureMode;
    evalState.lastAdaptiveCaptureMode = desiredMode;

    const moduleTabs = document.querySelector('#evaluaciones-trimestrales .eval-module-tabs');
    if (moduleTabs) {
      const btnGrupal = moduleTabs.querySelector('.eval-tab-btn[data-tab="captura-grupal"]');
      const btnIndiv = moduleTabs.querySelector('.eval-tab-btn[data-tab="captura-individual"]');
      if (btnGrupal) {
        const showG = (desiredMode === 'captura-grupal');
        btnGrupal.style.display = showG ? '' : 'none';
        btnGrupal.setAttribute('aria-hidden', showG ? 'false' : 'true');
      }
      if (btnIndiv) {
        const showI = (desiredMode === 'captura-individual');
        btnIndiv.style.display = showI ? '' : 'none';
        btnIndiv.setAttribute('aria-hidden', showI ? 'false' : 'true');
      }
    }

    // Si estaba en captura-grupal y pasó a pantalla reducida -> migrar a captura-individual conservando contexto y borradores
    if (evalState.activeTab === 'captura-grupal' && desiredMode === 'captura-individual') {
      if (evalState.isExpandedMode) toggleEvalExpandedMode(false);
      // Preservar borradores en curso
      if (evalState.hasUnsavedCaptura) saveCapturaStore();
      if (evalState.hasUnsavedDesempeno) saveDesempenoStore();
      if (evalState.hasUnsavedMensajes) saveMensajesStore();

      const mapSub = { criterios: 'academicas', desempeno: 'desempeno', mensajes: 'mensaje' };
      evalState.indSubtab = mapSub[evalState.grupalSubview] || 'academicas';
      if (evalState.grupalSubject) evalState.indFieldFilter = evalState.grupalSubject;
      if (!evalState.indStudentId) {
        const st = getStudentsList();
        if (st && st.length) evalState.indStudentId = st[0].id;
      }
      switchEvalTab('captura-individual', { allowAdaptiveBypass: true });
      return desiredMode;
    }

    // Si estaba en captura-individual y pasó a pantalla amplia -> migrar a captura-grupal conservando contexto y borradores
    if (evalState.activeTab === 'captura-individual' && desiredMode === 'captura-grupal' && (!isInit || prevMode !== null)) {
      if (evalState.hasUnsavedCaptura) saveCapturaStore();
      if (evalState.hasUnsavedDesempeno) saveDesempenoStore();
      if (evalState.hasUnsavedMensajes) saveMensajesStore();

      const mapSub = { academicas: 'criterios', desempeno: 'desempeno', mensaje: 'mensajes' };
      evalState.grupalSubview = mapSub[evalState.indSubtab] || 'criterios';
      if (evalState.indFieldFilter && evalState.indFieldFilter !== 'all') {
        evalState.grupalSubject = evalState.indFieldFilter;
      }
      if (evalState.indStudentId) evalState.pendingFocusStudentId = evalState.indStudentId;
      switchEvalTab('captura-grupal', { allowAdaptiveBypass: true });
      return desiredMode;
    }

    return desiredMode;
  }

  /**
   * Cambia de trimestre seleccionado en la barra superior
   * @param {number} trimesterNum 
   */
  function selectEvalTrimester(trimesterNum) {
    const startJ=performance.now();
    const num = Number(trimesterNum) || 1;
    if (!evalState.config.periodos[num]) return;

    evalState.trimester = num;
    evalState.userSelectedTrimester = true;
    refreshTruthfulSyncIndicators();
    renderTrimesterSelector();
    if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seguimiento') renderTrackingPanel();
    if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='seleccion-actividades') renderActivitiesTab();
    if (evalState.activeTab === 'resumen-general') {
      renderResumenGeneralTab();
    } else if (evalState.activeTab === 'captura-grupal') {
      renderCapturaGrupal();
    } else if (evalState.activeTab === 'captura-individual') {
      renderCapturaIndividual();
    } else if (evalState.activeTab === 'criterios') {
      if(window.CarpetaPerfCenter?.optJ?.()!==true || evalState.activeTab==='criterios') renderConfigTab();
    }

    // Hidratar en segundo plano desde el servidor si hay sesión activa
    loadViewJ(num,false,startJ);

    if (typeof toast === 'function') {
      toast(`Trabajando en ${evalState.config.periodos[num].nombre}.`);
    }
  }

  /**
   * TÍTULO: Cambio controlado de pestaña principal del módulo Evaluaciones Trimestrales
   * NOMBRE TÉCNICO: switchEvalTab
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Activa la pestaña solicitada dentro de las 5 opciones vigentes (seguimiento, seleccion-actividades,
   *   captura-grupal o captura-individual según dispositivo, resumen-general, criterios), redirigiendo
   *   referencias heredadas de 'calculo-preliminar' a 'resumen-general' y conservando borradores locales.
   * PARA QUÉ SIRVE:
   *   Coordinar la navegación principal de forma segura y responsiva.
   * POR QUÉ SE CREÓ:
   *   Integrar Resumen general como pestaña principal y retirar Cálculo preliminar del menú principal.
   * PARÁMETROS:
   *   @param {string} tabId Identificador de pestaña destino.
   *   @param {Object} [opts] Opciones internas ({ allowAdaptiveBypass }).
   * RESULTADO: @return {void}
   * DEPENDENCIAS: ensureReorganizedModuleNavigation, resolveAdaptiveCaptureMode, evalState.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Multidispositivo): Soporte de 'resumen-general',
   *     retiro de 'calculo-preliminar' del menú y adaptación automática grupal/individual.
   */
  function switchEvalTab(tabId, opts = {}) {
    const startJ=performance.now();
    ensureReorganizedModuleNavigation();
    let requested = tabId;
    if (requested === 'calculo-preliminar') requested = 'resumen-general';

    const validTabs = ['seguimiento', 'seleccion-actividades', 'captura-grupal', 'captura-individual', 'resumen-general', 'criterios'];
    let targetTab = validTabs.includes(requested) ? requested : 'seguimiento';

    if (evalState.hasUnsavedChanges && evalState.activeTab === 'criterios' && targetTab !== 'criterios') {
      saveConfigDraftSilently();
    }
    if (evalState.hasUnsavedActivityChanges && evalState.activeTab === 'seleccion-actividades' && targetTab !== 'seleccion-actividades') {
      saveActivityDraftSilently();
    }
    if (evalState.hasUnsavedCaptura && (evalState.activeTab === 'captura-grupal' || evalState.activeTab === 'captura-individual') && targetTab !== 'captura-grupal' && targetTab !== 'captura-individual') {
      saveCapturaStore();
    }
    if (evalState.hasUnsavedDesempeno && (evalState.activeTab === 'captura-grupal' || evalState.activeTab === 'captura-individual') && targetTab !== 'captura-grupal' && targetTab !== 'captura-individual') {
      saveDesempenoStore();
    }
    if (evalState.hasUnsavedMensajes && (evalState.activeTab === 'captura-grupal' || evalState.activeTab === 'captura-individual') && targetTab !== 'captura-grupal' && targetTab !== 'captura-individual') {
      saveMensajesStore();
    }

    if (evalState.isExpandedMode && targetTab !== 'captura-grupal') {
      toggleEvalExpandedMode(false);
    }

    evalState.activeTab = targetTab;
    syncEvalTopbarTitle();

    document.querySelectorAll('.eval-tab-btn').forEach(btn => {
      const isCurrent = btn.dataset.tab === targetTab;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });

    const tabContents = {
      'seguimiento': document.getElementById('evalTabSeguimiento'),
      'seleccion-actividades': document.getElementById('evalTabSeleccionActividades'),
      'calculo-preliminar': document.getElementById('evalTabCalculoPreliminar'),
      'captura-grupal': document.getElementById('evalTabCapturaGrupal'),
      'captura-individual': document.getElementById('evalTabCapturaIndividual'),
      'resumen-general': document.getElementById('evalTabResumenGeneral'),
      'criterios': document.getElementById('evalTabCriterios')
    };

    Object.entries(tabContents).forEach(([tabKey, el]) => {
      if (!el) return;
      const isVisible = tabKey === targetTab;
      el.classList.toggle('active', isVisible);
      el.classList.toggle('hidden-tab', !isVisible);
    });

    if (targetTab === 'seleccion-actividades') {
      renderActivitiesTab();
    } else if (targetTab === 'resumen-general') {
      renderResumenGeneralTab();
    } else if (targetTab === 'captura-grupal') {
      renderCapturaGrupal();
    } else if (targetTab === 'captura-individual') {
      renderCapturaIndividual();
    } else if (targetTab === 'criterios') {
      renderConfigTab();
    } else if (targetTab === 'seguimiento') {
      renderTrackingPanel();
    }
    window.CarpetaPerfCenter?.measureJ?.('pestaña',evalState.trimester,targetTab,startJ)?.(true);
  }

  /**
   * TÍTULO: Sincronización de botones compactos de trimestre T1 | T2 | T3
   * NOMBRE TÉCNICO: syncCompactTrimesterButtons
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Actualiza los botones compactos T1, T2 y T3 en todas las barras visibles (navegación
   *   principal y fila unificada de Captura Grupal), indicando claramente el trimestre seleccionado
   *   y el trimestre vigente por calendario mediante un indicador discreto y ayuda contextual.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evalState, determineCurrentTrimester, getCalendarPeriodStatus, getTrimesterClosureSummary.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
   */
  function syncCompactTrimesterButtons() {
    const cfg = evalState.config;
    if (!cfg || !cfg.periodos) return;
    const currentActual = determineCurrentTrimester(cfg);
    const workingTrimester = evalState.trimester || currentActual;

    // Montar selector compacto T1|T2|T3 en la barra de pestañas del módulo para pestañas fuera de Captura Grupal
    const moduleTabs = document.querySelector('#evaluaciones-trimestrales .eval-module-tabs');
    if (moduleTabs && !document.getElementById('evalModuleCompactTrimesterGroup')) {
      const grp = document.createElement('div');
      grp.id = 'evalModuleCompactTrimesterGroup';
      grp.className = 'eval-compact-trimester-group eval-module-trimester-group';
      grp.setAttribute('role', 'tablist');
      grp.setAttribute('aria-label', 'Selector rápido de trimestre');
      grp.innerHTML = [1, 2, 3].map(t => `
        <button type="button" class="eval-t-pill" data-action="eval-select-trimester" data-trimester="${t}" role="tab">
          <span class="eval-t-label">T${t}</span>
          <span class="eval-t-cal-dot" aria-hidden="true"></span>
        </button>
      `).join('');
      moduleTabs.appendChild(grp);
    }

    // Actualizar todos los botones compactos T1|T2|T3 presentes en el DOM
    document.querySelectorAll('.eval-t-pill[data-trimester]').forEach(btn => {
      const t = Number(btn.dataset.trimester);
      const p = cfg.periodos[t];
      if (!p) return;
      const calSt = getCalendarPeriodStatus(t, cfg);
      const closureSum = getTrimesterClosureSummary(t);
      const isSelected = (t === workingTrimester);
      const isCalendarCurrent = (t === currentActual);
      btn.classList.toggle('active', isSelected);
      btn.classList.toggle('is-calendar-current', isCalendarCurrent);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      const calNote = isCalendarCurrent
        ? 'Vigente por calendario'
        : (calSt.code === 'ended' ? 'Concluido por calendario (editable mientras no esté cerrado)' : 'Próximo por calendario');
      btn.title = `${p.nombre} (${p.inicio} a ${p.fin}) · ${calNote} · Cierre: ${closureSum.closureLabel}`;
    });
  }

  function renderTrimesterSelector() {
    const cfg = evalState.config;
    const currentActual = determineCurrentTrimester(cfg);
    const workingTrimester = evalState.trimester || currentActual;
    evalState.trimester = workingTrimester;
    const selectedTrim = cfg.periodos[workingTrimester] || cfg.periodos[currentActual] || cfg.periodos[1];
    const selectedCal = getCalendarPeriodStatus(workingTrimester, cfg);
    const selectedClosure = getTrimesterClosureSummary(workingTrimester);
    const currentTrimObj = cfg.periodos[currentActual];

    const titleEl = document.getElementById('evalCurrentPeriodTitle');
    const datesEl = document.getElementById('evalCurrentPeriodDates');
    const statusBadge = document.getElementById('evalPeriodStatusBadge');
    const officialBadge = document.getElementById('evalOfficialCurrentBadge');

    if (titleEl) {
      titleEl.textContent = `${selectedTrim.nombre} · ${selectedCal.label}`;
    }
    if (datesEl) {
      const calActualTxt = currentTrimObj ? `Vigente por calendario: ${currentTrimObj.nombre}` : '';
      datesEl.textContent = `${selectedTrim.inicio} – ${selectedTrim.fin} · Cierre: ${selectedClosure.closureLabel} · Publicación: ${selectedClosure.publicationLabel}${workingTrimester !== currentActual && calActualTxt ? ' · ' + calActualTxt : ''}`;
    }
    if (statusBadge) {
      statusBadge.className = `eval-status-pill status-${selectedCal.cssStatus}`;
      statusBadge.textContent = selectedCal.label;
    }
    if (officialBadge) {
      const isActual = workingTrimester === currentActual;
      officialBadge.style.display = 'inline-block';
      if (isActual) {
        officialBadge.textContent = cfg.modoPeriodo === 'manual'
          ? 'Trimestre activo (Ajuste administrativo)'
          : 'Vigente por calendario · Seleccionado';
      } else {
        officialBadge.textContent = `Trabajando en T${workingTrimester} (Vigente por calendario: T${currentActual})`;
      }
    }

    [1, 2, 3].forEach(t => {
      const btn = document.querySelector(`.eval-trimester-btn[data-trimester="${t}"]`);
      if (!btn) return;
      const p = cfg.periodos[t];
      const calSt = getCalendarPeriodStatus(t, cfg);
      const isActive = t === workingTrimester;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');

      const nameEl = btn.querySelector('.eval-trim-name');
      const datesSpan = btn.querySelector('.eval-trim-dates');
      const statusSpan = btn.querySelector('.eval-trim-status');

      if (nameEl) nameEl.textContent = p.nombre;
      if (datesSpan) datesSpan.textContent = `${p.inicio.slice(5)} a ${p.fin.slice(5)}`;
      if (statusSpan) {
        statusSpan.className = `eval-trim-status status-${calSt.cssStatus}`;
        statusSpan.textContent = calSt.code === 'in-progress'
          ? 'En curso'
          : (calSt.code === 'ended' ? 'Concluido' : 'Próximo');
      }
    });

    syncCompactTrimesterButtons();
  }

  /**
   * Garantiza que la barra de herramientas táctil de acciones de cierre esté presente en el DOM
   */
  function ensureTrackingToolbarInDom() {
    const tableContainer = document.getElementById('evalStudentsTableBody')?.closest('.card') || document.querySelector('.eval-table-container');
    if (!tableContainer) return;
    let toolbar = document.getElementById('evalTrackingToolbarContainer');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.id = 'evalTrackingToolbarContainer';
      toolbar.className = 'eval-tracking-toolbar';
      tableContainer.parentNode.insertBefore(toolbar, tableContainer);
    }

    const t = evalState.trimester;
    const isTrimesterClosed = (evalState.config?.periodos?.[t]?.estado === 'completed' || evalState.config?.periodos?.[t]?.estado === 'cerrado');

    toolbar.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 13px; font-weight: 800; color: var(--navy);">Gestión de Cierre · Trimestre ${t}:</span>
        ${isTrimesterClosed ? '<span class="eval-student-locked-badge">🔒 Trimestre Cerrado Oficialmente</span>' : ''}
      </div>
      <div class="eval-tracking-actions-group">
        <button type="button" class="btn eval-btn-tactile" data-action="eval-open-pending-modal" title="Consultar requisitos pendientes de los alumnos">
          📋 Consultar Pendientes
        </button>
        <button type="button" class="btn primary eval-btn-tactile" data-action="eval-open-group-close-modal" title="Abrir asistente de cierre grupal con vista previa">
          ⚙️ Cierre Grupal
        </button>
        <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-view-trimester-history" title="Consultar historial inmutable de auditoría del trimestre">
          📜 Historial
        </button>
      </div>
    `;
  }

  /**
   * TÍTULO: Cálculo integral de estadísticas grupales del trimestre para el Panel de seguimiento
   * NOMBRE TÉCNICO: computeTrimesterGroupStatistics
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Agrega exclusivamente para el trimestre seleccionado:
   *   - 8 indicadores generales (alumnos, promedio general, % asistencia, inasistencias F+J,
   *     retardos R, tareas, actividades en clase y días efectivos de clase).
   *   - Rendimiento académico por los 4 campos formativos + promedio general al final (sin convertir faltantes en 0).
   *   - Asistencia general, desglose mensual real (sin inventar 0% en meses vacíos) y Top 10 mayores inasistencias (F+J).
   *   - Tabla de posiciones Top 10 basada en HonorRollEngine exacto.
   *   - Tareas y actividades centradas en alumnos únicos (umbrales autorizados: >=80% Verde, 1%-79.9% Amarillo, 0% Rojo).
   *   - Conducta y participación clasificadas por alumno único según puntos medios de valores institucionales.
   *   - Top 10 de alumnos que requieren mayor seguimiento (promedio equitativo de dimensiones con registro real).
   * PARA QUÉ SIRVE:
   *   Sustentar el Panel de seguimiento como un tablero estadístico claro, compacto y sin duplicidades.
   * POR QUÉ SE CREÓ:
   *   Proporcionar métricas accionables al docente respetando la integridad de los registros originales.
   * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre escolar.
   * RESULTADO: @return {Object} Estructura estadística completa del trimestre.
   * DEPENDENCIAS: getStudentsList, calculateStudentFullEvaluation, HonorRollEngine, EvaluacionEngine, getRawActivities, getTrimesterMonthKeys.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Panel Estadístico): Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Optimización Panel): Incorporación de asistencia mensual,
   *     Top 10 inasistencias (F+J), clasificación de alumnos únicos en Tareas/Conducta/Participación y Top 10 seguimiento.
   */
  const EVAL_MONTH_NAMES_ES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  function computeTrimesterGroupStatistics(trimester = evalState.trimester) {
    const t = Number(trimester) || 1;
    const students = [...(getStudentsList() || [])].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const totalStudents = students.length;
    const activeIds = new Set(students.map(s => String(s.id)));

    // 1. Rendimiento académico por campo formativo y general (jamás convertir faltantes en 0)
    const fieldStats = {};
    EVAL_FIELDS.forEach(f => {
      fieldStats[f] = { sumExact: 0, sumOfficial: 0, count: 0, authorizedCount: 0, closedCount: 0, averageExact: null, averageOfficial: null, isDefinitive: false };
    });

    let groupSumExact = 0;
    let groupValidStudents = 0;
    let allStudentsAuthorizedAndClosed = totalStudents > 0;

    students.forEach(s => {
      const ev = calculateStudentFullEvaluation(s.id, t);
      const cSt = getStudentClosureStatus(s.id, t);
      if (!cSt?.isClosed || !ev?.isAllAuthorized) allStudentsAuthorizedAndClosed = false;

      let stuSum = 0;
      let stuCount = 0;
      EVAL_FIELDS.forEach(f => {
        const sub = ev?.subjects?.[f];
        if (!sub) return;
        const valExact = (sub.isAuthorized && sub.exactAuthorizedGrade !== null && sub.exactAuthorizedGrade !== undefined)
          ? Number(sub.exactAuthorizedGrade)
          : (sub.isComplete ? Number(sub.isAdjusted ? sub.manualAdjustment?.adjustedGrade : sub.calculatedGrade) : null);
        if (valExact !== null && !isNaN(valExact) && isFinite(valExact)) {
          fieldStats[f].sumExact += valExact;
          fieldStats[f].count++;
          stuSum += valExact;
          stuCount++;
        }
        if (sub.isAuthorized && sub.officialGrade !== null && !isNaN(Number(sub.officialGrade))) {
          fieldStats[f].sumOfficial += Number(sub.officialGrade);
          fieldStats[f].authorizedCount++;
        }
        if (cSt?.isClosed) fieldStats[f].closedCount++;
      });

      if (stuCount === EVAL_FIELDS.length) {
        groupSumExact += (stuSum / EVAL_FIELDS.length);
        groupValidStudents++;
      }
    });

    EVAL_FIELDS.forEach(f => {
      const fs = fieldStats[f];
      fs.averageExact = fs.count > 0 ? (fs.sumExact / fs.count) : null;
      fs.averageOfficial = fs.authorizedCount > 0 ? (fs.sumOfficial / fs.authorizedCount) : null;
      fs.isDefinitive = Boolean(totalStudents > 0 && fs.authorizedCount === totalStudents && fs.closedCount === totalStudents);
    });

    const groupAverageExact = groupValidStudents > 0 ? (groupSumExact / groupValidStudents) : null;
    const isAcademicDefinitive = Boolean(allStudentsAuthorizedAndClosed && groupValidStudents === totalStudents && totalStudents > 0);

    // 2. Cuadro de Honor y tabla de posiciones Top 10 (usa HonorRollEngine exacto)
    const honorRoll = HonorRollEngine.calculate(t);
    const rankedRows = [];
    let currentRank = 1;
    let i = 0;
    const elig = honorRoll.eligible || [];
    while (i < elig.length) {
      let j = i + 1;
      while (j < elig.length && Math.abs(elig[j].exactAverage - elig[i].exactAverage) <= HonorRollEngine.TIE_TOLERANCE) {
        j++;
      }
      const groupSize = j - i;
      const isRealTie = groupSize > 1;
      for (let k = i; k < j; k++) {
        rankedRows.push({
          rank: currentRank,
          isRealTie,
          medal: currentRank === 1 ? '🥇' : (currentRank === 2 ? '🥈' : (currentRank === 3 ? '🥉' : '')),
          tierClass: currentRank === 1 ? 'gold' : (currentRank === 2 ? 'silver' : (currentRank === 3 ? 'bronze' : '')),
          student: elig[k]
        });
      }
      currentRank += groupSize;
      i = j;
    }

    // 3. Asistencia general, desglose por mes del trimestre y Top 10 de mayores inasistencias (F + J; jamás R)
    const attDataset = EvaluacionEngine.getTrimesterAttendanceDataset(t);
    const attendance = EvaluacionEngine.calculateGroupAttendanceStats(t);
    const monthKeys = getTrimesterMonthKeys(t);
    const monthBuckets = {};
    monthKeys.forEach(mk => {
      const parts = mk.split('-');
      const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
      monthBuckets[mk] = { monthKey: mk, label: EVAL_MONTH_NAMES_ES[mIdx] || mk, attended: 0, absent: 0, total: 0, pct: null };
    });

    const absenceRows = [];
    students.forEach(s => {
      const sId = String(s.id);
      const stuAtt = EvaluacionEngine.calculateStudentAttendanceStats(sId, t, attDataset);
      const dateMap = attDataset.byStudent[sId] || {};
      Object.entries(dateMap).forEach(([iso, st]) => {
        const mk = iso.slice(0, 7);
        const mb = monthBuckets[mk];
        if (!mb) return;
        if (st === 'A' || st === 'R') mb.attended++;
        else if (st === 'F' || st === 'J') mb.absent++;
      });
      const totalInas = stuAtt.F + stuAtt.J; // Faltas ordinarias + justificadas; retardos excluidos
      if (totalInas > 0) {
        absenceRows.push({
          studentId: sId,
          listNumber: resolveOfficialListNumber(s),
          name: resolveStudentDisplayName(s),
          absences: totalInas,
          F: stuAtt.F,
          J: stuAtt.J
        });
      }
    });

    const monthlyAttendance = monthKeys.map(mk => {
      const mb = monthBuckets[mk];
      mb.total = mb.attended + mb.absent;
      mb.pct = mb.total > 0 ? (mb.attended / mb.total) * 100 : null;
      return mb;
    });

    absenceRows.sort((a, b) => (b.absences - a.absences) || (a.listNumber - b.listNumber));
    const topAbsences = absenceRows.slice(0, 10).map((row, idx) => ({
      rank: idx + 1,
      ...row
    }));

    // 4. Tareas y actividades académicas centradas en alumnos únicos (deduplicando alumno|actividad)
    const raw = getRawActivities();
    const periodItems = (raw.classes || []).filter(a => isActivityInPeriod(a, t));
    const taskItems = periodItems.filter(a => a.tipoActividad !== 'ACTIVIDAD');
    const classActivityItems = periodItems.filter(a => a.tipoActividad === 'ACTIVIDAD');
    const taskIdSet = new Set(taskItems.map(a => String(a.id)));
    const allPeriodActIdSet = new Set(periodItems.map(a => String(a.id)));
    const cfgTasks = evalState.config?.valoresTareas || { entregada: 100, incompleta: 50, tarde: 80, noEntregada: 0 };

    const latestTaskEvalByPair = new Map();
    const rawEvals = raw.evaluations || [];
    rawEvals.forEach(ev => {
      if (!ev) return;
      const actId = String(ev.claseId || ev.activityId || ev.actividadId || '');
      const sId = String(ev.alumnoId || ev.studentId || '');
      if (!actId || !sId) return;
      if (activeIds.size > 0 && !activeIds.has(sId)) return;
      if (taskIdSet.has(actId)) {
        latestTaskEvalByPair.set(`${sId}|${actId}`, ev);
      }
    });

    const classifyTaskEval = (ev) => {
      const trabajo = String(ev?.trabajo || ev?.estadoEntrega || '').trim().toLowerCase();
      if (!trabajo || trabajo.includes('pendiente') || trabajo.includes('sin revisar')) return 'pendiente';
      if (trabajo.includes('incomplet')) return 'incompleta';
      if (trabajo.includes('tarde') || trabajo.includes('fuera') || trabajo.includes('retraso')) return 'tarde';
      if (trabajo.includes('no entreg') || trabajo === 'no' || trabajo === '0' || trabajo.includes('falta')) return 'noEntregada';
      if (trabajo.includes('entreg') || trabajo.includes('complet') || trabajo.includes('sí') || trabajo === 'si') return 'entregada';
      return 'pendiente';
    };

    const taskDeliveryCounts = {
      entregadas: 0,
      incompletas: 0,
      tarde: 0,
      noEntregadas: 0,
      pendientes: 0,
      totalEvaluadas: 0,
      totalEntregasRegistradas: 0
    };
    let groupTaskWeightedSum = 0;

    // Agrupar evaluaciones revisadas por alumno único
    const perStudentTask = {};
    students.forEach(s => {
      perStudentTask[String(s.id)] = { evaluated: 0, weightedSum: 0, deliveredCount: 0, pendingCount: 0, pct: null, bucket: 'sin_revisadas' };
    });

    latestTaskEvalByPair.forEach((ev, pairKey) => {
      const sId = pairKey.split('|')[0];
      const kind = classifyTaskEval(ev);
      const stuObj = perStudentTask[sId];
      if (kind === 'pendiente') {
        taskDeliveryCounts.pendientes++;
        if (stuObj) stuObj.pendingCount++;
        return;
      }
      const weightVal = kind === 'entregada' ? Number(cfgTasks.entregada ?? 100)
        : (kind === 'tarde' ? Number(cfgTasks.tarde ?? 80)
          : (kind === 'incompleta' ? Number(cfgTasks.incompleta ?? 50) : Number(cfgTasks.noEntregada ?? 0)));

      if (kind === 'entregada') { taskDeliveryCounts.entregadas++; taskDeliveryCounts.totalEntregasRegistradas++; }
      else if (kind === 'tarde') { taskDeliveryCounts.tarde++; taskDeliveryCounts.totalEntregasRegistradas++; }
      else if (kind === 'incompleta') { taskDeliveryCounts.incompletas++; taskDeliveryCounts.totalEntregasRegistradas++; }
      else if (kind === 'noEntregada') { taskDeliveryCounts.noEntregadas++; }

      taskDeliveryCounts.totalEvaluadas++;
      groupTaskWeightedSum += weightVal;

      if (stuObj) {
        stuObj.evaluated++;
        stuObj.weightedSum += weightVal;
        if (kind !== 'noEntregada') stuObj.deliveredCount++;
      }
    });

    const unrecordedTaskPairs = Math.max(0, (taskItems.length * totalStudents) - latestTaskEvalByPair.size);
    taskDeliveryCounts.pendientes += unrecordedTaskPairs;

    // Clasificación única de alumnos por cumplimiento (regla autorizada: >=80% Verde, 1%-79.9% Amarillo, 0% Rojo; sin tareas revisadas aparte)
    const taskStudentBuckets = { cumplen: 0, pocasEntregas: 0, sinEntregas: 0, sinRevisadas: 0, conRevisadas: 0 };
    students.forEach(s => {
      const stuObj = perStudentTask[String(s.id)];
      if (!stuObj || stuObj.evaluated === 0) {
        if (stuObj) { stuObj.pct = null; stuObj.bucket = 'sin_revisadas'; }
        taskStudentBuckets.sinRevisadas++;
      } else {
        const pct = stuObj.weightedSum / stuObj.evaluated;
        stuObj.pct = pct;
        taskStudentBuckets.conRevisadas++;
        if (pct >= 80) {
          stuObj.bucket = 'cumplen';
          taskStudentBuckets.cumplen++;
        } else if (pct > 0) {
          stuObj.bucket = 'pocas';
          taskStudentBuckets.pocasEntregas++;
        } else {
          stuObj.bucket = 'sin_entregas';
          taskStudentBuckets.sinEntregas++;
        }
      }
    });

    const taskCompliancePct = taskDeliveryCounts.totalEvaluadas > 0
      ? (groupTaskWeightedSum / taskDeliveryCounts.totalEvaluadas)
      : null;

    // 5. Conducta y participación por alumno único (sin duplicar alumnos en múltiples categorías; sin registros aparte)
    const pInfo = evalState.config?.periodos?.[t];
    const pStart = normalizeIsoDate(pInfo?.inicio);
    const pEnd = normalizeIsoDate(pInfo?.fin);
    const periodEvals = rawEvals.filter(ev => {
      if (!ev) return false;
      const sId = String(ev.alumnoId || ev.studentId || '');
      if (activeIds.size > 0 && sId && !activeIds.has(sId)) return false;
      const cId = String(ev.claseId || ev.activityId || ev.actividadId || '');
      if (cId && allPeriodActIdSet.has(cId)) return true;
      if (ev.fecha && pStart && pEnd) {
        const fIso = normalizeIsoDate(ev.fecha);
        if (fIso) return fIso >= pStart && fIso <= pEnd;
      }
      return false;
    });

    // Deduplicar registros de conducta/participación por (alumnoId, claseId || fecha) para evitar doble conteo
    const dedupPeriodEvalByKey = new Map();
    periodEvals.forEach((ev, idx) => {
      const sId = String(ev.alumnoId || ev.studentId || '');
      if (!sId) return;
      const refId = String(ev.claseId || ev.activityId || ev.actividadId || ev.fecha || idx);
      dedupPeriodEvalByKey.set(`${sId}|${refId}`, ev);
    });

    const cfgConduct = evalState.config?.valoresConducta || { excelente: 100, adecuada: 80, requiereApoyo: 60 };
    const cfgPart = evalState.config?.valoresParticipacion || { alta: 100, media: 75, nula: 0 };
    const cValExc = Number(cfgConduct.excelente ?? 100);
    const cValAde = Number(cfgConduct.adecuada ?? 80);
    const cValApo = Number(cfgConduct.requiereApoyo ?? 60);
    const cMidHigh = (cValExc + cValAde) / 2; // 90 por defecto
    const cMidLow = (cValAde + cValApo) / 2;  // 70 por defecto

    const pValAlt = Number(cfgPart.alta ?? 100);
    const pValMed = Number(cfgPart.media ?? 75);
    const pValNul = Number(cfgPart.nula ?? 0);
    const pMidHigh = (pValAlt + pValMed) / 2; // 87.5 por defecto
    const pMidLow = (pValMed + pValNul) / 2;  // 37.5 por defecto

    const perStudentCP = {};
    students.forEach(s => {
      perStudentCP[String(s.id)] = {
        cSum: 0, cCount: 0, cAvg: null, cCat: 'sin_registros', cLabel: 'Sin registros',
        pSum: 0, pCount: 0, pAvg: null, pCat: 'sin_registros', pLabel: 'Sin registros'
      };
    });

    dedupPeriodEvalByKey.forEach(ev => {
      if (ev.ausente === true || String(ev.trabajo || '').toLowerCase() === 'falta') return;
      const sId = String(ev.alumnoId || ev.studentId || '');
      const rec = perStudentCP[sId];
      if (!rec) return;

      if (ev.conducta) {
        const c = String(ev.conducta).trim().toLowerCase();
        if (c.includes('excelente') || c.includes('buen')) { rec.cSum += cValExc; rec.cCount++; }
        else if (c.includes('adecuad') || c.includes('regular')) { rec.cSum += cValAde; rec.cCount++; }
        else if (c.includes('apoyo') || c.includes('atenci')) { rec.cSum += cValApo; rec.cCount++; }
      }
      if (ev.participacion) {
        const p = String(ev.participacion).trim().toLowerCase();
        if (p.includes('alta') || p.includes('activ') || p.includes('excelente')) { rec.pSum += pValAlt; rec.pCount++; }
        else if (p.includes('media') || p.includes('moderad') || p.includes('regular')) { rec.pSum += pValMed; rec.pCount++; }
        else if (p.includes('nula') || p.includes('baja') || p.includes('sin')) { rec.pSum += pValNul; rec.pCount++; }
      }
    });

    const conductStudentCounts = { excelente: 0, adecuada: 0, requiereApoyo: 0, sinRegistros: 0, conRegistros: 0 };
    const partStudentCounts = { alta: 0, media: 0, nula: 0, sinRegistros: 0, conRegistros: 0 };

    students.forEach(s => {
      const rec = perStudentCP[String(s.id)];
      if (!rec) return;
      if (rec.cCount > 0) {
        rec.cAvg = rec.cSum / rec.cCount;
        conductStudentCounts.conRegistros++;
        if (rec.cAvg >= cMidHigh) { rec.cCat = 'excelente'; rec.cLabel = 'Excelente'; conductStudentCounts.excelente++; }
        else if (rec.cAvg >= cMidLow) { rec.cCat = 'adecuada'; rec.cLabel = 'Adecuada'; conductStudentCounts.adecuada++; }
        else { rec.cCat = 'requiereApoyo'; rec.cLabel = 'Requiere apoyo'; conductStudentCounts.requiereApoyo++; }
      } else {
        conductStudentCounts.sinRegistros++;
      }

      if (rec.pCount > 0) {
        rec.pAvg = rec.pSum / rec.pCount;
        partStudentCounts.conRegistros++;
        if (rec.pAvg >= pMidHigh) { rec.pCat = 'alta'; rec.pLabel = 'Alta'; partStudentCounts.alta++; }
        else if (rec.pAvg >= pMidLow) { rec.pCat = 'media'; rec.pLabel = 'Media'; partStudentCounts.media++; }
        else { rec.pCat = 'nula'; rec.pLabel = 'Nula'; partStudentCounts.nula++; }
      } else {
        partStudentCounts.sinRegistros++;
      }
    });

    // 6. Top 10 de alumnos que requieren mayor seguimiento (regla autorizada: promedio equitativo solo de dimensiones con registro)
    const followUpCandidates = [];
    students.forEach(s => {
      const sId = String(s.id);
      const tInfo = perStudentTask[sId];
      const cpInfo = perStudentCP[sId];
      const dims = [];
      if (tInfo && tInfo.pct !== null) dims.push({ key: 'tareas', label: 'Entrega de tareas', pct: tInfo.pct });
      if (cpInfo && cpInfo.cAvg !== null) dims.push({ key: 'conducta', label: 'Conducta', pct: cpInfo.cAvg });
      if (cpInfo && cpInfo.pAvg !== null) dims.push({ key: 'participacion', label: 'Participación', pct: cpInfo.pAvg });

      // Jamás incluir alumnos sin registros en ninguna dimensión ni interpretar ausencia como bajo rendimiento
      if (dims.length === 0) return;

      const avgScore = dims.reduce((acc, d) => acc + d.pct, 0) / dims.length;
      const sortedDims = [...dims].sort((a, b) => a.pct - b.pct);
      const lowestDim = sortedDims[0];

      followUpCandidates.push({
        studentId: sId,
        listNumber: resolveOfficialListNumber(s),
        name: resolveStudentDisplayName(s),
        taskPct: tInfo?.pct ?? null,
        taskBucket: tInfo?.bucket || 'sin_revisadas',
        conductAvg: cpInfo?.cAvg ?? null,
        conductCat: cpInfo?.cCat || 'sin_registros',
        conductLabel: cpInfo?.cLabel || 'Sin registros',
        partAvg: cpInfo?.pAvg ?? null,
        partCat: cpInfo?.pCat || 'sin_registros',
        partLabel: cpInfo?.pLabel || 'Sin registros',
        followUpScore: avgScore,
        lowestPct: lowestDim.pct,
        principalAspect: lowestDim.label,
        principalKey: lowestDim.key
      });
    });

    followUpCandidates.sort((a, b) =>
      (a.followUpScore - b.followUpScore) ||
      (a.lowestPct - b.lowestPct) ||
      (a.listNumber - b.listNumber)
    );

    const topFollowUp = followUpCandidates.slice(0, 10).map((row, idx) => ({
      rank: idx + 1,
      ...row
    }));

    return {
      trimester: t,
      totalStudents,
      groupAverageExact,
      groupValidStudents,
      isAcademicDefinitive,
      fieldStats,
      honorRoll,
      rankedRows,
      top10Ranking: rankedRows.slice(0, 10),
      attendance: {
        ...attendance,
        monthly: monthlyAttendance,
        topAbsences
      },
      tasks: {
        registeredTasks: taskItems.length,
        registeredActivities: classActivityItems.length,
        ...taskDeliveryCounts,
        compliancePct: taskCompliancePct,
        students: taskStudentBuckets
      },
      conduct: {
        ...conductStudentCounts,
        total: conductStudentCounts.conRegistros
      },
      participation: {
        ...partStudentCounts,
        total: partStudentCounts.conRegistros
      },
      topFollowUp
    };
  }

  /**
   * TÍTULO: Renderizado optimizado del Panel de seguimiento (8 KPIs, 3 columnas, alumnos únicos y Top 10 seguimiento)
   * NOMBRE TÉCNICO: renderSeguimientoStatisticalReport
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Renderiza el Panel de seguimiento optimizado sin encabezado redundante:
   *   - Fila superior compacta de 8 indicadores del trimestre (incluyendo Días efectivos).
   *   - Fila principal en 3 columnas (Izquierda: Rendimiento académico compacto con Promedio general al final;
   *     Centro: Asistencia general, mensual y Top 10 inasistencias F+J; Derecha: Tabla de posiciones Top 10).
   *   - Segunda fila: Tareas y actividades (alumnos únicos Verde/Amarillo/Rojo) + Conducta y participación (alumnos únicos).
   *   - Tercera fila: Top 10 de alumnos que requieren mayor seguimiento (informativo, sin alterar calificaciones).
   * PARA QUÉ SIRVE:
   *   Maximizar la densidad informativa y claridad estadística en computadora, tableta y celular.
   * POR QUÉ SE CREÓ:
   *   Atender la optimización visual y estadística solicitada por el docente en la Etapa 7B.
   * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre escolar.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: computeTrimesterGroupStatistics, EvaluacionEngine, escapeHtml.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Panel Estadístico): Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Optimización Panel): Rediseño a 8 KPIs, 3 columnas,
   *     retiro de cabecera redundante, asistencia mensual, Top 10 inasistencias y Top 10 seguimiento.
   */
  function renderSeguimientoStatisticalReport(trimester = evalState.trimester) {
    const tabSeguimiento = document.getElementById('evalTabSeguimiento');
    if (!tabSeguimiento) return;

    let root = document.getElementById('evalSeguimientoReportRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'evalSeguimientoReportRoot';
      root.className = 'eval-seg-report-root';
      tabSeguimiento.prepend(root);
    }

    const stats = computeTrimesterGroupStatistics(trimester);
    const fmtNum = (n, dec = 2) => (n !== null && n !== undefined && !isNaN(n)) ? EvaluacionEngine.formatGradeTrim(n, dec) : '—';
    const fmtPct = (n) => (n !== null && n !== undefined && !isNaN(n)) ? `${EvaluacionEngine.formatGradeTrim(n, 1)}%` : 'Sin registros';

    const loadingStudents = stats.totalStudents === 0 && evalState.sourcesState?.students === 'loading';
    const totalStudentsText = loadingStudents ? '…' : String(stats.totalStudents);
    const groupAvgText = stats.groupAverageExact !== null ? fmtNum(stats.groupAverageExact, 2) : '—';

    // Columna Izquierda: Rendimiento académico compacto (4 campos en orden oficial + Promedio general AL FINAL)
    const shortAcademicLabels = {
      'Lenguajes': 'Lenguajes',
      'Saberes y Pensamiento Científico': 'Saberes y Pens. Científico',
      'Ética, Naturaleza y Sociedades': 'Ética, Nat. y Sociedades',
      'De lo Humano y lo Comunitario': 'De lo Humano y Com.'
    };
    const fieldBarRows = [
      ...EVAL_FIELDS.map(f => {
        const fs = stats.fieldStats[f];
        return {
          label: shortAcademicLabels[f] || f,
          fullLabel: f,
          val: fs.averageExact,
          countTxt: fs.count > 0 ? `${fs.count}/${stats.totalStudents}` : 'Sin datos',
          isGroup: false
        };
      }),
      {
        label: 'Promedio general del grupo',
        fullLabel: 'Promedio general del grupo',
        val: stats.groupAverageExact,
        countTxt: stats.groupValidStudents > 0 ? `${stats.groupValidStudents}/${stats.totalStudents}` : 'Sin datos',
        isGroup: true
      }
    ].map(row => {
      const pctW = row.val !== null ? Math.max(0, Math.min(100, (row.val / 10) * 100)) : 0;
      return `
        <div class="eval-seg-bar-row ${row.isGroup ? 'is-group-final-row' : ''}" title="${escapeHtml(row.fullLabel)} (${escapeHtml(row.countTxt)})">
          <div class="eval-seg-bar-head">
            <span class="eval-seg-bar-title">${escapeHtml(row.label)}</span>
            <span class="eval-seg-bar-val"><b>${row.val !== null ? fmtNum(row.val, 2) : '—'}</b></span>
          </div>
          <div class="eval-seg-bar-track eval-seg-bar-track-compact">
            <div class="eval-seg-bar-fill ${row.isGroup ? 'is-navy' : 'is-teal'}" style="width: ${pctW.toFixed(1)}%;"></div>
          </div>
        </div>
      `;
    }).join('');

    // Columna Centro: Asistencia y puntualidad (únicamente 3 bloques: A General, B Por mes, C Top 10 inasistencias F+J)
    const att = stats.attendance;
    const attPctNum = att.hasData ? att.attendancePct : null;
    const monthlyHtml = (att.monthly || []).map(m => `
      <div class="eval-seg-month-pill ${m.pct === null ? 'is-empty' : ''}">
        <span class="eval-seg-month-name">${escapeHtml(m.label)}</span>
        <b class="eval-seg-month-val">${m.pct !== null ? `${EvaluacionEngine.formatGradeTrim(m.pct, 1)}%` : 'Sin registros'}</b>
      </div>
    `).join('');

    const topAbsencesHtml = (att.topAbsences || []).length > 0
      ? att.topAbsences.map(row => {
          const numTxt = row.listNumber < 10 ? `0${row.listNumber}` : String(row.listNumber);
          return `
            <tr title="${row.F} faltas ordinarias + ${row.J} justificadas (retardos excluidos)">
              <td style="text-align: center; font-weight: 800;">${row.rank}°</td>
              <td style="text-align: center; font-weight: 700;">${numTxt}</td>
              <td class="eval-seg-name-cell">${escapeHtml(row.name)}</td>
              <td style="text-align: center; font-weight: 800; color: #b91c1c;">${row.absences}</td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="4" class="muted" style="text-align: center; padding: 10px; font-size: 11.5px;">Sin inasistencias registradas en este trimestre.</td></tr>`;

    // Columna Derecha: Tabla de posiciones — Top 10 (vertical compacta sin tarjetas grandes de podio)
    const hr = stats.honorRoll;
    const useHighPrec = Boolean(evalState.honorRollHighPrecision || hr.hasVisualTieResolvedByPrecision);
    const fmtHr = (st) => useHighPrec ? st.exactDisplay4 : EvaluacionEngine.formatGradeTrim(st.exactAverage, 3);
    const top10RowsHtml = (stats.top10Ranking || []).length > 0
      ? stats.top10Ranking.map(r => {
          const st = r.student;
          const numTxt = st.listNumber < 10 ? `0${st.listNumber}` : String(st.listNumber);
          return `
            <tr class="${r.tierClass ? 'eval-tr-honor-' + r.tierClass : ''}" title="Oficial: ${EvaluacionEngine.formatGradeTrim(st.officialAverage, 2)} · Precisión interna: ${st.exactDisplay6}">
              <td style="text-align: center; font-weight: 800; white-space: nowrap;">${r.medal ? `${r.medal} ` : ''}${r.rank}°${r.isRealTie ? ' <span class="eval-seg-tie-chip">Empate</span>' : ''}</td>
              <td style="text-align: center; font-weight: 700;">${numTxt}</td>
              <td class="eval-seg-name-cell">${escapeHtml(st.name)}</td>
              <td style="text-align: center; font-weight: 800; color: var(--navy);">${fmtHr(st)}</td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="4" class="muted" style="text-align: center; padding: 14px; font-size: 11.5px;">Sin alumnos elegibles aún (requiere 4 campos autorizados).</td></tr>`;

    // Segunda fila izquierda: Tareas y actividades académicas (alumnos únicos)
    const tsk = stats.tasks;
    const tStu = tsk.students;
    const pctOf = (count, denom) => denom > 0 ? `${Math.round((count / denom) * 100)}%` : '0%';
    const tDenom = tStu.conRevisadas;

    // Segunda fila derecha: Conducta y participación (alumnos únicos por dimensión)
    const cond = stats.conduct;
    const part = stats.participation;

    // Tercera fila: Top 10 de alumnos que requieren mayor seguimiento
    const followUpRowsHtml = (stats.topFollowUp || []).length > 0
      ? stats.topFollowUp.map(row => {
          const numTxt = row.listNumber < 10 ? `0${row.listNumber}` : String(row.listNumber);
          const tCls = row.taskPct === null ? 'is-neutral' : (row.taskPct >= 80 ? 'is-good' : (row.taskPct > 0 ? 'is-mid' : 'is-bad'));
          const cCls = row.conductCat === 'sin_registros' ? 'is-neutral' : (row.conductCat === 'excelente' ? 'is-good' : (row.conductCat === 'adecuada' ? 'is-mid' : 'is-bad'));
          const pCls = row.partCat === 'sin_registros' ? 'is-neutral' : (row.partCat === 'alta' ? 'is-good' : (row.partCat === 'media' ? 'is-mid' : 'is-bad'));
          return `
            <tr>
              <td style="text-align: center; font-weight: 800;">${row.rank}°</td>
              <td style="text-align: center; font-weight: 700;">${numTxt}</td>
              <td class="eval-seg-name-cell">${escapeHtml(row.name)}</td>
              <td style="text-align: center;"><span class="eval-seg-fu-pill ${tCls}">${row.taskPct !== null ? `${EvaluacionEngine.formatGradeTrim(row.taskPct, 1)}%` : 'Sin reg.'}</span></td>
              <td style="text-align: center;"><span class="eval-seg-fu-pill ${cCls}">${escapeHtml(row.conductLabel)}${row.conductAvg !== null ? ` (${Math.round(row.conductAvg)}%)` : ''}</span></td>
              <td style="text-align: center;"><span class="eval-seg-fu-pill ${pCls}">${escapeHtml(row.partLabel)}${row.partAvg !== null ? ` (${Math.round(row.partAvg)}%)` : ''}</span></td>
              <td style="text-align: center;"><span class="eval-seg-aspect-chip">${escapeHtml(row.principalAspect)}</span></td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="7" class="muted" style="text-align: center; padding: 14px; font-size: 12px;">Sin registros suficientes de tareas, conducta o participación en este trimestre. La ausencia de registros no se interpreta como bajo rendimiento.</td></tr>`;

    root.innerHTML = `
      <!-- 1. Fila compacta superior de 8 indicadores del trimestre -->
      <div class="eval-seg-kpi-grid eval-seg-kpi-8" id="evalSegKpiGrid">
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Alumnos</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiTotal">${totalStudentsText}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Promedio general</span>
          <div class="eval-seg-kpi-inline">
            <b class="eval-seg-kpi-val text-teal" id="evalSegKpiAvg">${groupAvgText}</b>
            ${stats.groupAverageExact !== null ? `<span class="eval-seg-mini-tag ${stats.isAcademicDefinitive ? 'is-def' : 'is-prov'}">${stats.isAcademicDefinitive ? 'Def.' : 'Prov.'}</span>` : ''}
          </div>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">% Asistencia</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiAttPct">${attPctNum !== null ? `${EvaluacionEngine.formatGradeTrim(attPctNum, 1)}%` : '—'}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Inasistencias</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiAbsent" style="color:${att.hasData && att.totalAbsent > 0 ? '#b91c1c' : 'var(--navy)'};">${att.hasData ? att.totalAbsent : '—'}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Retardos</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiTardies">${att.hasData ? att.totalR : '—'}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Tareas</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiTasks">${tsk.registeredTasks}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Actividades</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiActs">${tsk.registeredActivities}</b>
        </div>
        <div class="eval-seg-kpi-card">
          <span class="eval-seg-kpi-label">Días efectivos</span>
          <b class="eval-seg-kpi-val" id="evalSegKpiEffDays">${att.effectiveDaysCount}</b>
        </div>
      </div>

      <!-- 2. Fila principal en 3 columnas: Rendimiento académico | Asistencia y puntualidad | Tabla de posiciones Top 10 -->
      <div class="eval-seg-three-col" id="evalSegMainThreeCol">
        <!-- Izquierda: Rendimiento académico compacto -->
        <article class="panel eval-seg-card eval-seg-academic-card" id="evalSegAcademicCard">
          <div class="eval-seg-card-head">
            <h3>📊 Rendimiento académico</h3>
            <span class="eval-seg-badge ${stats.isAcademicDefinitive ? 'is-definitive' : 'is-provisional'}">
              ${stats.isAcademicDefinitive ? 'Definitivo' : 'Provisional'}
            </span>
          </div>
          <div class="eval-seg-bars-list eval-seg-bars-compact">${fieldBarRows}</div>
        </article>

        <!-- Centro: Asistencia y puntualidad (A General, B Mensual, C Top 10 inasistencias F+J) -->
        <article class="panel eval-seg-card eval-seg-attendance-card" id="evalSegAttendanceCard">
          <div class="eval-seg-card-head">
            <h3>🗓️ Asistencia y puntualidad</h3>
            <span class="eval-seg-att-hero-val">${attPctNum !== null ? `${EvaluacionEngine.formatGradeTrim(attPctNum, 1)}%` : 'Sin registros'}</span>
          </div>
          <div class="eval-seg-bar-track" style="margin-bottom: 10px;">
            <div class="eval-seg-bar-fill is-teal" style="width: ${(attPctNum || 0).toFixed(1)}%;"></div>
          </div>

          <div class="eval-seg-subblock-title">Asistencia por mes</div>
          <div class="eval-seg-months-grid" id="evalSegMonthlyGrid">${monthlyHtml}</div>

          <div class="eval-seg-subblock-title" style="margin-top: 10px;">
            Top 10 · Mayores inasistencias <span class="muted" style="font-weight: 500;">(F + J)</span>
          </div>
          <div class="eval-seg-compact-table-wrap">
            <table class="eval-tracking-table eval-seg-ranking-table" id="evalSegTopAbsencesTable">
              <thead>
                <tr>
                  <th style="width: 46px; text-align: center;">Pos.</th>
                  <th style="width: 42px; text-align: center;">No.</th>
                  <th>Nombre del alumno</th>
                  <th style="width: 82px; text-align: center;">Inasist.</th>
                </tr>
              </thead>
              <tbody>${topAbsencesHtml}</tbody>
            </table>
          </div>
        </article>

        <!-- Derecha: Tabla de posiciones — Top 10 -->
        <article class="panel eval-seg-card eval-seg-ranking-card" id="evalSegHonorPanel">
          <div class="eval-seg-card-head">
            <h3>🏆 Tabla de posiciones · Top 10</h3>
            <div style="display:flex; align-items:center; gap:5px;">
              <span class="eval-seg-badge ${hr.status === 'definitivo' ? 'is-definitive' : 'is-provisional'}" title="${escapeHtml(hr.statusReason)}">${hr.statusLabel}</span>
              ${(hr.hasVisualTieResolvedByPrecision || hr.hasVisualTieAt3 || evalState.honorRollHighPrecision) ? `
                <button type="button" class="btn small" style="padding: 2px 7px; font-size: 10.5px; min-height: 24px;" data-action="eval-toggle-honor-precision" title="Alternar decimales exactos">
                  ${evalState.honorRollHighPrecision ? '3 dec.' : '4 dec.'}
                </button>
              ` : ''}
            </div>
          </div>
          <div class="eval-seg-compact-table-wrap eval-seg-top10-wrap">
            <table class="eval-tracking-table eval-seg-ranking-table" id="evalSegTop10Table">
              <thead>
                <tr>
                  <th style="width: 72px; text-align: center;">Pos.</th>
                  <th style="width: 42px; text-align: center;">No.</th>
                  <th>Nombre del alumno</th>
                  <th style="width: 78px; text-align: center;">Promedio</th>
                </tr>
              </thead>
              <tbody>${top10RowsHtml}</tbody>
            </table>
          </div>
        </article>
      </div>

      <!-- 3. Segunda fila: Tareas y actividades (alumnos únicos) + Conducta y participación (alumnos únicos) -->
      <div class="eval-seg-two-col" id="evalSegMidTwoCol">
        <article class="panel eval-seg-card" id="evalSegTasksCard">
          <div class="eval-seg-card-head">
            <h3>📝 Tareas y actividades académicas</h3>
            <span class="eval-seg-badge is-neutral">${tsk.compliancePct !== null ? `Cumplimiento ${fmtPct(tsk.compliancePct)}` : 'Sin revisadas'}</span>
          </div>
          <div class="eval-seg-mini-metrics eval-seg-tasks-summary-4">
            <div class="eval-seg-mini-box"><span>Tareas registradas</span><b>${tsk.registeredTasks}</b></div>
            <div class="eval-seg-mini-box"><span>Act. en clase</span><b>${tsk.registeredActivities}</b></div>
            <div class="eval-seg-mini-box"><span>Entregas registradas</span><b>${tsk.totalEntregasRegistradas}</b></div>
            <div class="eval-seg-mini-box"><span>% Cumplimiento</span><b class="text-teal">${fmtPct(tsk.compliancePct)}</b></div>
          </div>
          <div class="eval-seg-student-buckets" id="evalSegTaskStudentBuckets">
            <div class="eval-seg-bucket-row is-green">
              <span class="eval-seg-bucket-dot"></span>
              <span class="eval-seg-bucket-label">Cumplen con tareas <small>(≥ 80%)</small></span>
              <b class="eval-seg-bucket-val">${tStu.cumplen} alumnos <small>(${pctOf(tStu.cumplen, tDenom)})</small></b>
            </div>
            <div class="eval-seg-bucket-row is-amber">
              <span class="eval-seg-bucket-dot"></span>
              <span class="eval-seg-bucket-label">Entregan pocas tareas <small>(1%–79.9%)</small></span>
              <b class="eval-seg-bucket-val">${tStu.pocasEntregas} alumnos <small>(${pctOf(tStu.pocasEntregas, tDenom)})</small></b>
            </div>
            <div class="eval-seg-bucket-row is-red">
              <span class="eval-seg-bucket-dot"></span>
              <span class="eval-seg-bucket-label">No entregan tareas <small>(0%)</small></span>
              <b class="eval-seg-bucket-val">${tStu.sinEntregas} alumnos <small>(${pctOf(tStu.sinEntregas, tDenom)})</small></b>
            </div>
          </div>
          <div class="eval-seg-inline-notes">
            ${tStu.sinRevisadas > 0 ? `<span class="eval-seg-note-chip">Sin tareas revisadas: <b>${tStu.sinRevisadas}</b> alum.</span>` : ''}
            <span class="eval-seg-note-chip">Pend. revisión: <b>${tsk.pendientes}</b> · No entregadas: <b>${tsk.noEntregadas}</b></span>
          </div>
        </article>

        <article class="panel eval-seg-card" id="evalSegConductCard">
          <div class="eval-seg-card-head">
            <h3>🤝 Conducta y participación</h3>
            <span class="eval-seg-badge is-neutral">Alumnos únicos</span>
          </div>
          <div class="eval-seg-cp-grid eval-seg-cp-two-cols">
            <div class="eval-seg-cp-block">
              <div class="eval-seg-cp-head">
                <strong>Conducta</strong>
                <span class="muted" style="font-size: 11px;">${cond.conRegistros}/${stats.totalStudents} alum.</span>
              </div>
              <div class="eval-seg-cp-list">
                <div class="eval-seg-cp-line is-good"><span>Excelente</span><b>${cond.excelente} <small>(${pctOf(cond.excelente, cond.conRegistros)})</small></b></div>
                <div class="eval-seg-cp-line is-mid"><span>Adecuada</span><b>${cond.adecuada} <small>(${pctOf(cond.adecuada, cond.conRegistros)})</small></b></div>
                <div class="eval-seg-cp-line is-bad"><span>Requiere apoyo</span><b>${cond.requiereApoyo} <small>(${pctOf(cond.requiereApoyo, cond.conRegistros)})</small></b></div>
                ${cond.sinRegistros > 0 ? `<div class="eval-seg-cp-line is-neutral"><span>Sin registros</span><b>${cond.sinRegistros}</b></div>` : ''}
              </div>
            </div>
            <div class="eval-seg-cp-block">
              <div class="eval-seg-cp-head">
                <strong>Participación</strong>
                <span class="muted" style="font-size: 11px;">${part.conRegistros}/${stats.totalStudents} alum.</span>
              </div>
              <div class="eval-seg-cp-list">
                <div class="eval-seg-cp-line is-good"><span>Alta</span><b>${part.alta} <small>(${pctOf(part.alta, part.conRegistros)})</small></b></div>
                <div class="eval-seg-cp-line is-mid"><span>Media</span><b>${part.media} <small>(${pctOf(part.media, part.conRegistros)})</small></b></div>
                <div class="eval-seg-cp-line is-bad"><span>Nula</span><b>${part.nula} <small>(${pctOf(part.nula, part.conRegistros)})</small></b></div>
                ${part.sinRegistros > 0 ? `<div class="eval-seg-cp-line is-neutral"><span>Sin registros</span><b>${part.sinRegistros}</b></div>` : ''}
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- 4. Tercera fila: Top 10 de alumnos que requieren mayor seguimiento -->
      <article class="panel eval-seg-card" id="evalSegFollowUpCard">
        <div class="eval-seg-card-head">
          <div>
            <h3>🎯 Top 10 · Alumnos que requieren mayor seguimiento</h3>
            <span class="muted" style="font-size: 11px;">Informativo (no modifica calificaciones oficiales) · Ordenado por promedio equitativo de las dimensiones con registro real.</span>
          </div>
          <span class="eval-seg-badge is-neutral">${stats.topFollowUp.length} de ${stats.totalStudents}</span>
        </div>
        <div class="eval-seg-compact-table-wrap">
          <table class="eval-tracking-table eval-seg-ranking-table eval-seg-followup-table" id="evalSegFollowUpTable">
            <thead>
              <tr>
                <th style="width: 48px; text-align: center;">Pos.</th>
                <th style="width: 46px; text-align: center;">No.</th>
                <th>Nombre del alumno</th>
                <th style="width: 110px; text-align: center;">Tareas</th>
                <th style="width: 145px; text-align: center;">Conducta</th>
                <th style="width: 130px; text-align: center;">Participación</th>
                <th style="width: 165px; text-align: center;">Principal aspecto</th>
              </tr>
            </thead>
            <tbody>${followUpRowsHtml}</tbody>
          </table>
        </div>
      </article>
    `;
  }

  // 14/12/2026 · Compartir el cálculo solo durante un dibujo síncrono. Nunca entre sesiones o escrituras.
  let renderDataJ=null;
  function paintOnceJ(draw){
    if(renderDataJ || !window.CarpetaPerfCenter?.optJ?.())return draw();
    renderDataJ=new Map();
    try{return draw();}finally{renderDataJ=null;}
  }
  function renderTrackingPanel() {return paintOnceJ(renderTrackingPanelBodyJ);}
  function renderTrackingPanelBodyJ() {
    ensureClosureModalsInDom();
    renderSeguimientoStatisticalReport(evalState.trimester);
  }

  /**
   * TÍTULO: Motor del Cuadro de Honor trimestral basado en promedios exactos (solo uso docente)
   * NOMBRE TÉCNICO: HonorRollEngine
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Clasifica a los alumnos elegibles del grupo por el promedio aritmético exacto de sus cuatro
   *   calificaciones definitivas exactas autorizadas (antes del redondeo oficial a enteros),
   *   distinguiendo empates visuales (resueltos por precisión exacta) de empates reales (tolerancia
   *   1e-6, sin desempate arbitrario, incluyendo empates que afecten el tercer lugar).
   *
   * PARA QUÉ SIRVE:
   *   Determinar de manera justa, verificable y transparente los primeros tres lugares del grupo
   *   en el Panel de Seguimiento (uso exclusivo docente; nunca publicado al Portal Familiar).
   *
   * DEPENDENCIAS: getStudentsList, calculateStudentFullEvaluation, getStudentClosureStatus, EvaluacionEngine.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B Cuadro de Honor): Creación inicial.
   */
  const HonorRollEngine = {
    TIE_TOLERANCE: 1e-6,

    calculate(trimester = evalState.trimester) {
      const t = Number(trimester) || 1;
      const students = getStudentsList() || [];
      const totalStudents = students.length;
      const eligible = [];
      let closedCount = 0;
      let reopenedCount = 0;

      students.forEach(s => {
        const cStatus = getStudentClosureStatus(s.id, t);
        if (cStatus?.isClosed) closedCount++;
        if (cStatus?.isCorrection) reopenedCount++;

        const evalData = calculateStudentFullEvaluation(s.id, t);
        if (!evalData || !evalData.subjects) return;

        let allValid = true;
        let sumExact = 0;
        let sumOfficial = 0;
        const fieldGrades = {};

        for (const f of EVAL_FIELDS) {
          const sub = evalData.subjects[f];
          if (
            !sub ||
            sub.isAuthorized !== true ||
            sub.scaleReview?.requiresReview === true ||
            sub.exactAuthorizedGrade === null ||
            sub.exactAuthorizedGrade === undefined ||
            isNaN(Number(sub.exactAuthorizedGrade)) ||
            sub.officialGrade === null ||
            sub.officialGrade === undefined ||
            !Number.isInteger(Number(sub.officialGrade)) ||
            Number(sub.officialGrade) < 5 ||
            Number(sub.officialGrade) > 10
          ) {
            allValid = false;
            break;
          }
          // Tampoco incluir si existen criterios obligatorios pendientes (salvo evaluación oficialmente cerrada)
          if (!cStatus?.isClosed && (sub.hasPending || sub.hasMissingInfo)) {
            allValid = false;
            break;
          }
          const exactVal = Number(sub.exactAuthorizedGrade);
          const offVal = Number(sub.officialGrade);
          sumExact += exactVal;
          sumOfficial += offVal;
          fieldGrades[f] = { exact: exactVal, official: offVal };
        }

        if (!allValid) return;

        // Promedio aritmético exacto sin redondeos intermedios
        const exactAverage = sumExact / 4;
        const officialAverage = sumOfficial / 4;

        eligible.push({
          studentId: String(s.id),
          listNumber: resolveOfficialListNumber(s),
          name: resolveStudentDisplayName(s),
          exactAverage,
          officialAverage,
          exactDisplay2: EvaluacionEngine.formatGrade(exactAverage, 2),
          exactDisplay3: EvaluacionEngine.formatGrade(exactAverage, 3),
          exactDisplay4: EvaluacionEngine.formatGrade(exactAverage, 4),
          exactDisplay6: EvaluacionEngine.formatGrade(exactAverage, 6),
          officialDisplay2: EvaluacionEngine.formatGrade(officialAverage, 2),
          isClosed: Boolean(cStatus?.isClosed),
          fieldGrades
        });
      });

      // Ordenar exclusivamente por promedio exacto descendente (jamás desempatar por nombre ni número de lista)
      eligible.sort((a, b) => {
        const diff = b.exactAverage - a.exactAverage;
        if (Math.abs(diff) <= this.TIE_TOLERANCE) return 0;
        return diff > 0 ? 1 : -1;
      });

      // Agrupar empates reales usando tolerancia numérica (1e-6)
      const groups = [];
      for (const item of eligible) {
        const lastGroup = groups[groups.length - 1];
        if (lastGroup && Math.abs(lastGroup.exactAverage - item.exactAverage) <= this.TIE_TOLERANCE) {
          lastGroup.students.push(item);
        } else {
          groups.push({
            exactAverage: item.exactAverage,
            students: [item]
          });
        }
      }

      // Asignar posiciones de competencia (1, 2, 3) conservando TODOS los involucrados en empates del Top 3
      const places = [];
      let currentRank = 1;
      let hasUnresolvedTop3Tie = false;
      let hasVisualTieResolvedByPrecision = false;

      for (const grp of groups) {
        if (currentRank > 3) break;
        const isRealTie = grp.students.length > 1;
        if (isRealTie) hasUnresolvedTop3Tie = true;
        places.push({
          rank: currentRank,
          medal: currentRank === 1 ? '🥇' : (currentRank === 2 ? '🥈' : '🥉'),
          label: currentRank === 1 ? '1.er lugar' : (currentRank === 2 ? '2.° lugar' : '3.er lugar'),
          tierClass: currentRank === 1 ? 'gold' : (currentRank === 2 ? 'silver' : 'bronze'),
          exactAverage: grp.exactAverage,
          isRealTie,
          students: grp.students
        });
        currentRank += grp.students.length;
      }

      // Detectar empates visuales a 2 o 3 decimales entre puestos distintos (resueltos por precisión exacta)
      const topStudentsFlat = [];
      places.forEach(p => p.students.forEach(st => topStudentsFlat.push({ rank: p.rank, st })));
      let hasVisualTieAt3 = false;
      // Incluir el siguiente alumno fuera del Top 3 si comparte promedio visible a 2 o 3 decimales con el 3.er lugar
      const firstOutside = eligible[topStudentsFlat.length] || null;
      if (firstOutside && topStudentsFlat.length > 0) {
        const lastTop = topStudentsFlat[topStudentsFlat.length - 1].st;
        if (Math.abs(lastTop.exactAverage - firstOutside.exactAverage) > this.TIE_TOLERANCE) {
          if (lastTop.exactDisplay2 === firstOutside.exactDisplay2) {
            hasVisualTieResolvedByPrecision = true;
            lastTop.visualTieResolved = true;
          }
          if (lastTop.exactDisplay3 === firstOutside.exactDisplay3) {
            hasVisualTieAt3 = true;
            lastTop.visualTieAt3 = true;
            firstOutside.visualTieAt3 = true;
          }
        }
      }
      for (let i = 0; i < topStudentsFlat.length - 1; i++) {
        const a = topStudentsFlat[i];
        const b = topStudentsFlat[i + 1];
        if (a.rank !== b.rank && Math.abs(a.st.exactAverage - b.st.exactAverage) > this.TIE_TOLERANCE) {
          if (a.st.exactDisplay2 === b.st.exactDisplay2) {
            hasVisualTieResolvedByPrecision = true;
            a.st.visualTieResolved = true;
            b.st.visualTieResolved = true;
          }
          if (a.st.exactDisplay3 === b.st.exactDisplay3) {
            hasVisualTieAt3 = true;
            a.st.visualTieAt3 = true;
            b.st.visualTieAt3 = true;
          }
        }
      }

      const isDefinitive = Boolean(
        totalStudents > 0 &&
        closedCount === totalStudents &&
        eligible.length === totalStudents &&
        reopenedCount === 0 &&
        !hasUnresolvedTop3Tie
      );

      let statusReason = 'Definitivo · Evaluaciones del grupo cerradas sin empates pendientes';
      if (!isDefinitive) {
        const reasons = [];
        if (totalStudents === 0) reasons.push('sin padrón cargado');
        else {
          if (eligible.length < totalStudents) reasons.push(`${eligible.length} de ${totalStudents} alumnos con 4 campos autorizados`);
          if (closedCount < totalStudents) reasons.push(`${closedCount} de ${totalStudents} cerrados`);
          if (reopenedCount > 0) reasons.push(`${reopenedCount} evaluación(es) reabierta(s)`);
          if (hasUnresolvedTop3Tie) reasons.push('empate real pendiente de resolución docente');
        }
        statusReason = `Provisional · ${reasons.join(' · ')}`;
      }

      return {
        trimester: t,
        totalStudents,
        eligibleCount: eligible.length,
        closedCount,
        reopenedCount,
        status: isDefinitive ? 'definitivo' : 'provisional',
        statusLabel: isDefinitive ? 'Definitivo' : 'Provisional',
        statusReason,
        hasUnresolvedTop3Tie,
        hasVisualTieResolvedByPrecision,
        hasVisualTieAt3,
        places,
        eligible
      };
    }
  };

  /**
   * TÍTULO: Renderizado del apartado compacto Cuadro de Honor dentro del Panel de Seguimiento
   * NOMBRE TÉCNICO: renderHonorRollSection
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Inserta o actualiza la tarjeta contraíble del Cuadro de Honor trimestral dentro de
   *   #evalTabSeguimiento, mostrando 1.er, 2.° y 3.er lugar con medallas de oro, plata y bronce,
   *   promedios exacto y oficial, alertas de empate real y estado Provisional/Definitivo.
   *
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function renderHonorRollSection() {
    const tabSeguimiento = document.getElementById('evalTabSeguimiento');
    if (!tabSeguimiento) return;

    let card = document.getElementById('evalHonorRollCard');
    if (!card) {
      card = document.createElement('section');
      card.id = 'evalHonorRollCard';
      card.className = 'panel eval-honor-roll-panel';
      const statsGrid = tabSeguimiento.querySelector('.eval-stats-grid');
      if (statsGrid && statsGrid.parentNode) {
        statsGrid.insertAdjacentElement('afterend', card);
      } else {
        tabSeguimiento.prepend(card);
      }
    }

    const hr = HonorRollEngine.calculate(evalState.trimester);
    const collapsed = Boolean(evalState.honorRollCollapsed);
    const useHighPrecision = Boolean(evalState.honorRollHighPrecision || hr.hasVisualTieResolvedByPrecision);
    const fmtExact = (st) => useHighPrecision ? st.exactDisplay4 : st.exactDisplay2;

    const slotsHtml = [1, 2, 3].map(targetRank => {
      const place = hr.places.find(p => p.rank === targetRank);
      const medal = targetRank === 1 ? '🥇' : (targetRank === 2 ? '🥈' : '🥉');
      const label = targetRank === 1 ? '1.er lugar' : (targetRank === 2 ? '2.° lugar' : '3.er lugar');
      const tierClass = targetRank === 1 ? 'gold' : (targetRank === 2 ? 'silver' : 'bronze');

      if (!place) {
        // Comprobar si este lugar fue desplazado por un empate en un puesto superior
        const absorbedByTie = hr.places.some(p => p.rank < targetRank && (p.rank + p.students.length - 1) >= targetRank);
        return `
          <div class="eval-honor-slot ${tierClass} is-empty">
            <div class="eval-honor-slot-head">
              <span class="eval-honor-medal">${medal}</span>
              <b>${label}</b>
            </div>
            <p class="muted" style="margin: 6px 0 0; font-size: 12px;">
              ${absorbedByTie ? 'Posición cubierta por empate en lugar superior.' : 'Pendiente de alumnos con 4 campos autorizados.'}
            </p>
          </div>
        `;
      }

      return `
        <div class="eval-honor-slot ${tierClass} ${place.isRealTie ? 'is-tie' : ''}">
          <div class="eval-honor-slot-head">
            <span class="eval-honor-medal">${medal}</span>
            <b>${label}</b>
            ${place.isRealTie ? '<span class="eval-honor-tie-badge">⚠️ Empate real</span>' : ''}
          </div>
          <div class="eval-honor-students-list">
            ${place.students.map(st => {
              const numTxt = st.listNumber < 10 ? `0${st.listNumber}` : String(st.listNumber);
              return `
                <div class="eval-honor-student-item">
                  <div class="eval-honor-student-name">
                    <span class="eval-honor-list-num">#${numTxt}</span>
                    <b>${escapeHtml(st.name)}</b>
                  </div>
                  <div class="eval-honor-metrics">
                    <span title="Promedio exacto de las 4 calificaciones definitivas exactas autorizadas">
                      Exacto: <b>${fmtExact(st)}</b>
                    </span>
                    <span title="Promedio aritmético de las 4 calificaciones oficiales enteras">
                      Oficial: <b>${st.officialDisplay2}</b>
                    </span>
                  </div>
                  ${st.visualTieResolved ? '<div class="eval-honor-precision-note">Diferenciado por precisión exacta</div>' : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${place.isRealTie ? '<div class="eval-honor-tie-footer">Empate real: pendiente de resolución docente (sin desempate automático).</div>' : ''}
        </div>
      `;
    }).join('');

    card.innerHTML = `
      <div class="eval-honor-head">
        <div class="eval-honor-title-group">
          <span style="font-size: 18px;">🏆</span>
          <div>
            <h3 style="margin: 0; font-size: 15px; color: var(--navy);">Cuadro de honor · Trimestre ${hr.trimester}</h3>
            <span class="muted" style="font-size: 11px;">${escapeHtml(hr.statusReason)}</span>
          </div>
        </div>
        <div class="eval-honor-actions">
          <span class="eval-status-pill ${hr.status === 'definitivo' ? 'status-completed' : 'status-review'}" style="font-size: 11px;">
            ${hr.statusLabel}
          </span>
          <span class="badge" style="font-size: 10px;">Uso docente</span>
          ${!collapsed ? `
            <button type="button" class="btn small" data-action="eval-toggle-honor-precision" title="Alternar visualización de 2 o 4 decimales en promedios exactos">
              ${evalState.honorRollHighPrecision ? '2 dec.' : '4 dec.'}
            </button>
          ` : ''}
          <button type="button" class="btn small" data-action="eval-toggle-honor-roll" aria-expanded="${!collapsed}">
            ${collapsed ? 'Expandir ▾' : 'Contraer ▴'}
          </button>
        </div>
      </div>
      ${!collapsed ? `
        <div class="eval-honor-body">
          <div class="eval-honor-grid">${slotsHtml}</div>
          <div class="eval-honor-meta-bar">
            <span>Participan <b>${hr.eligibleCount}</b> de <b>${hr.totalStudents}</b> alumnos elegibles (<b>${hr.closedCount}</b> cerrados) · Clasificación por promedio exacto antes del redondeo oficial.</span>
            ${hr.hasUnresolvedTop3Tie ? '<span style="color:#9a3412; font-weight:700;">⚠️ Existe un empate real en el Top 3 pendiente de resolución docente.</span>' : ''}
          </div>
        </div>
      ` : ''}
    `;
  }

  function updateTrackingStats() {
    const students = getStudentsList();
    const total = students.length;

    let cerradas = 0;
    let enCorreccion = 0;
    let listas = 0;
    let incompletas = 0;
    let pendientes = 0;

    const t = evalState.trimester;

    students.forEach(s => {
      const cStatus = getStudentClosureStatus(s.id, t);
      if (cStatus.isClosed) {
        cerradas++;
      } else if (cStatus.isCorrection) {
        enCorreccion++;
      } else {
        const overall = DesempenoEngine.getStudentOverallStatus(s.id, t);
        if (overall.isReadyToClose) {
          listas++;
        } else if (overall.code === 'incompleta') {
          incompletas++;
        } else {
          pendientes++;
        }
      }
    });

    const pct = total > 0 ? Math.round((cerradas / total) * 100) : 0;

    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setTxt('evalStatTotal', (total === 0 && evalState.sourcesState?.students === 'loading') ? '…' : total);
    setTxt('evalStatEvaluados', cerradas);
    setTxt('evalStatEvaluadosPct', `${pct}% cerradas`);
    setTxt('evalStatPendientes', pendientes);
    setTxt('evalStatIncompletas', incompletas);
    setTxt('evalStatListas', listas);
    setTxt('evalStatPublicadas', enCorreccion);

    setTxt('evalProgressText', `${pct}%`);
    const progressFill = document.getElementById('evalProgressBarFill');
    if (progressFill) progressFill.style.width = `${pct}%`;
  }

  function renderTrackingTable() {
    const tbody = document.getElementById('evalStudentsTableBody');
    if (!tbody) return;

    const students = getStudentsList();
    const q = evalState.searchQuery;
    const filter = evalState.statusFilter;

    const t = evalState.trimester;
    const ciclo = evalState.config?.cicloEscolar || '2026-2027';
    const grupo = evalState.config?.grupo || '4A';

    const filtered = students.filter(s => {
      const name = (typeof fullName === 'function' ? fullName(s) : (s.nombreCompleto || s.nombres || '')).toLowerCase();
      const num = String(resolveOfficialListNumber(s));
      if (q && !name.includes(q) && num !== q) return false;

      const cStatus = getStudentClosureStatus(s.id, t);
      const overall = DesempenoEngine.getStudentOverallStatus(s.id, t);
      let resolvedStatus = 'pendiente';
      if (cStatus.isClosed) resolvedStatus = 'cerrada';
      else if (cStatus.isCorrection) resolvedStatus = 'en_correccion';
      else if (overall.isReadyToClose) resolvedStatus = 'lista';
      else if (overall.code === 'incompleta') resolvedStatus = 'borrador';

      if (filter && resolvedStatus !== filter) return false;
      return true;
    });

    if (!filtered.length) {
      let emptyMsg = 'No se encontraron alumnos con los filtros seleccionados.';
      if (students.length === 0) {
        if (evalState.sourcesState?.students === 'loading') {
          emptyMsg = '⏳ Cargando padrón oficial de alumnos desde Google Sheets…';
        } else if (evalState.sourcesState?.students === 'error') {
          emptyMsg = `⚠️ No fue posible recuperar el padrón de alumnos (${escapeHtml(evalState.sourcesState.errorMessage || 'Error de conexión')}). Pulsa «Actualizar» para reintentar.`;
        } else {
          emptyMsg = 'No hay alumnos activos registrados en el grupo.';
        }
      }
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 32px; color: var(--muted);">
            ${emptyMsg}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(s => {
      const sName = resolveStudentDisplayName(s);
      const initials = (sName[0] || 'A').toUpperCase();
      const numLista = resolveOfficialListNumber(s);

      const cStatus = getStudentClosureStatus(s.id, t);
      const evalData = calculateStudentFullEvaluation(s.id, t);
      const desemp = DesempenoEngine.getStudentEvaluation(s.id, t);
      const msg = DesempenoEngine.getStudentMessage(s.id, t);
      const overall = DesempenoEngine.getStudentOverallStatus(s.id, t);

      let statusObj = { label: 'Pendiente', cls: 'status-pending' };
      if (cStatus.isClosed) {
        statusObj = { label: '🔒 Cerrada', cls: 'status-completed' };
      } else if (cStatus.isCorrection) {
        statusObj = { label: '⚠️ En corrección', cls: 'status-correction' };
      } else if (overall.isReadyToClose) {
        statusObj = { label: '✓ Lista para cerrar', cls: 'status-ready' };
      } else if (overall.code === 'incompleta') {
        statusObj = { label: 'Incompleta', cls: 'status-incomplete' };
      }

      const isL = Boolean(evalData?.subjects?.['Lenguajes']?.isAuthorized);
      const isS = Boolean(evalData?.subjects?.['Saberes y Pensamiento Científico']?.isAuthorized);
      const isE = Boolean(evalData?.subjects?.['Ética, Naturaleza y Sociedades']?.isAuthorized);
      const isH = Boolean(evalData?.subjects?.['De lo Humano y lo Comunitario']?.isAuthorized);

      const indicatorsDone = desemp ? desemp.completedCount : 0;
      const isIndicatorsReviewed = desemp ? (desemp.isReviewed !== false) : false;
      const isMsgWritten = Boolean(msg && !msg.isEmpty && msg.isValid);

      return `
        <tr data-student-id="${s.id}">
          <td style="font-weight: 800; color: var(--navy);">${numLista < 10 ? '0' + numLista : numLista}</td>
          <td>
            <div class="eval-student-cell">
              <span class="eval-student-avatar">${initials}</span>
              <div>
                <div class="eval-student-name">${typeof escapeHtml === 'function' ? escapeHtml(sName) : sName}</div>
                <div class="eval-student-id">${escapeHtml(resolveStudentMetaLabel(s))}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="badge" style="background: #f4f8fb; color: var(--navy); border: 1px solid var(--line); font-size: 11px;">
              ${evalData?.calcMode?.toUpperCase() || 'MIXTA'}
            </span>
          </td>
          <td>
            <div class="eval-fields-pills" title="L: Lenguajes · S: Saberes · E: Ética · H: De lo Humano">
              <span class="eval-field-pill ${isL ? 'completed' : ''}" title="Lenguajes: ${isL ? 'Autorizada' : 'Pendiente'}">L</span>
              <span class="eval-field-pill ${isS ? 'completed' : ''}" title="Saberes: ${isS ? 'Autorizada' : 'Pendiente'}">S</span>
              <span class="eval-field-pill ${isE ? 'completed' : ''}" title="Ética: ${isE ? 'Autorizada' : 'Pendiente'}">E</span>
              <span class="eval-field-pill ${isH ? 'completed' : ''}" title="De lo Humano: ${isH ? 'Autorizada' : 'Pendiente'}">H</span>
            </div>
          </td>
          <td>
            <span class="eval-indicators-count ${indicatorsDone === 23 && isIndicatorsReviewed ? 'complete' : ''}" 
                  title="${indicatorsDone} de 23 indicadores evaluados ${isIndicatorsReviewed ? '(Revisados)' : '(Pendiente revisión)'}">
              ${indicatorsDone} / 23 ${isIndicatorsReviewed ? '✓' : ''}
            </span>
          </td>
          <td>
            <span class="eval-msg-status ${isMsgWritten ? 'done' : ''}">
              ${isMsgWritten ? `✓ ${msg.charCount} car` : '— Pendiente'}
            </span>
          </td>
          <td>
            <span class="eval-status-pill ${statusObj.cls}" style="font-size: 11px; padding: 4px 8px;">
              ${statusObj.label}
            </span>
          </td>
          <td style="text-align: right;">
            <div style="display: flex; gap: 4px; justify-content: flex-end; flex-wrap: wrap;">
              <button class="btn small primary eval-btn-tactile" data-action="eval-open-student" data-id="${s.id}" title="Abrir captura del alumno">
                Evaluar
              </button>
              <button class="btn small eval-btn-tactile" data-action="eval-open-student-requirements" data-student-id="${s.id}" title="Ver requisitos institucionales">
                📋
              </button>
              ${cStatus.isClosed 
                ? `<button class="btn small eval-btn-tactile" data-action="eval-open-reopen-modal" data-student-id="${s.id}" title="Reabrir evaluación para corrección" style="color: #dc2626; border-color: #fca5a5;">
                     🔓 Reabrir
                   </button>` 
                : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ==========================================================================
  // ETAPA 3: GESTIÓN Y SELECCIÓN DE ACTIVIDADES
  // ==========================================================================

  /**
   * Renderiza el apartado completo de Selección de actividades
   */
  function renderActivitiesTab() {
    renderActivityStats();
    renderActivitiesTable();
    renderSecondaryRecords();
  }

  /**
   * Obtiene la lista filtrada de actividades para la tabla
   */
  function getFilteredActivities() {
    const raw = getRawActivities();
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    const f = evalState.activityFilters;

    return raw.classes.filter(a => {
      // 1. Filtrar por pertenencia al periodo del trimestre actual
      if (!isActivityInPeriod(a, t)) return false;

      // 2. Filtro de búsqueda por texto
      if (f.search) {
        const textToSearch = [
          a.actividad, a.materia, a.material, a.pdaTema, a.proyecto, a.tipoActividad
        ].filter(Boolean).join(' ').toLowerCase();
        if (!textToSearch.includes(f.search)) return false;
      }

      // 3. Filtro por campo formativo
      if (f.field && a.materia !== f.field) return false;

      // 4. Filtro por tipo de actividad
      if (f.type && a.tipoActividad !== f.type) return false;

      // 5. Filtro por estado de selección (all / selected / excluded)
      const isSelected = sel.selectedIds.includes(String(a.id));
      if (f.status === 'selected' && !isSelected) return false;
      if (f.status === 'excluded' && isSelected) return false;

      // 6. Filtro por rango de fechas personalizado
      if (f.dateStart && a.fecha && a.fecha < f.dateStart) return false;
      if (f.dateEnd && a.fecha && a.fecha > f.dateEnd) return false;

      return true;
    });
  }

  /**
   * Actualiza las tarjetas superiores de resumen de actividades
   */
  function renderActivityStats() {
    const raw = getRawActivities();
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    const activitiesInPeriod = raw.classes.filter(a => isActivityInPeriod(a, t));

    const totalInPeriod = activitiesInPeriod.length;
    const selectedCount = activitiesInPeriod.filter(a => sel.selectedIds.includes(String(a.id))).length;
    const excludedCount = totalInPeriod - selectedCount;

    // Calcular actividades con entregas pendientes de resolución
    const evals = raw.evaluations;
    let pendingCount = 0;
    activitiesInPeriod.forEach(a => {
      const relatedEvals = evals.filter(ev => String(ev.claseId) === String(a.id));
      const hasPending = relatedEvals.some(ev => ev.trabajo === 'Pendiente' || ev.estadoEntrega === 'Pendiente');
      if (hasPending) pendingCount++;
    });

    const pct = totalInPeriod > 0 ? Math.round((selectedCount / totalInPeriod) * 100) : 0;

    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('evalStatActTotal', totalInPeriod);
    setTxt('evalStatActSelected', selectedCount);
    setTxt('evalStatActSelectedPct', `${pct}% del catálogo`);
    setTxt('evalStatActExcluded', excludedCount);
    setTxt('evalStatActPending', pendingCount);

    const periodoLabel = document.getElementById('evalStatActPeriodoLabel');
    if (periodoLabel) {
      const p = evalState.config?.periodos?.[t];
      periodoLabel.textContent = p ? `${p.nombre}` : 'En el periodo escolar';
    }

    // Contadores de actividades seleccionadas por campo formativo
    const fieldsContainer = document.getElementById('evalFieldsSummaryBadges');
    if (fieldsContainer) {
      const fieldsMap = {
        'Lenguajes': 0,
        'Saberes y Pensamiento Científico': 0,
        'Ética, Naturaleza y Sociedades': 0,
        'De lo Humano y lo Comunitario': 0
      };

      activitiesInPeriod.forEach(a => {
        if (sel.selectedIds.includes(String(a.id))) {
          if (fieldsMap[a.materia] !== undefined) fieldsMap[a.materia]++;
          else fieldsMap['Lenguajes']++;
        }
      });

      fieldsContainer.innerHTML = Object.entries(fieldsMap).map(([fieldName, count]) => {
        const shortName = fieldName.split(' ')[0];
        return `
          <span class="eval-field-summary-pill" title="${fieldName}: ${count} seleccionadas">
            ${shortName}: <b>${count}</b>
          </span>
        `;
      }).join('');
    }

    // Actualizar botones de modo de ponderación
    const isUniform = (sel.weightMode || 'uniform') === 'uniform';
    document.getElementById('evalWeightModeUniformBtn')?.classList.toggle('primary', isUniform);
    document.getElementById('evalWeightModeCustomBtn')?.classList.toggle('primary', !isUniform);
  }

  /**
   * Renderiza la tabla de selección de actividades
   */
  function renderActivitiesTable() {
    const tbody = document.getElementById('evalActivitiesTableBody');
    if (!tbody) return;

    const filtered = getFilteredActivities();
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    const raw = getRawActivities();
    const students = getStudentsList();
    const totalStudents = students.length;
    const isUniform = (sel.weightMode || 'uniform') === 'uniform';

    if (!filtered.length) {
      let emptyActMsg = 'No se encontraron actividades que coincidan con los filtros en este periodo.';
      if (raw.classes.length === 0) {
        if (evalState.sourcesState?.activities === 'loading') {
          emptyActMsg = '⏳ Cargando actividades y registros desde Google Sheets…';
        } else if (evalState.sourcesState?.activities === 'error') {
          emptyActMsg = `⚠️ No fue posible recuperar las actividades (${escapeHtml(evalState.sourcesState.errorMessage || 'Error de conexión')}). Pulsa «Actualizar» para reintentar.`;
        } else {
          emptyActMsg = 'No hay actividades registradas para este trimestre en el historial.';
        }
      }
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 36px; color: var(--muted);">
            ${emptyActMsg}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(act => {
      const actId = String(act.id);
      const isSelected = sel.selectedIds.includes(actId);
      const weightVal = sel.customWeights?.[actId] !== undefined ? sel.customWeights[actId] : 1.0;

      // Calcular cobertura de alumnos y registros pendientes en esta actividad
      const evals = raw.evaluations.filter(ev => String(ev.claseId) === actId);
      const deliveredCount = evals.filter(ev => ev.trabajo && ev.trabajo !== 'Pendiente' && ev.trabajo !== 'Sin registro').length;
      const pendingCount = evals.filter(ev => ev.trabajo === 'Pendiente' || ev.estadoEntrega === 'Pendiente').length;
      const absentCount = evals.filter(ev => ev.trabajo === 'Falta' || ev.ausente === true).length;
      const unrecordedCount = Math.max(0, totalStudents - deliveredCount - absentCount - pendingCount);

      return `
        <tr data-activity-id="${actId}" class="${isSelected ? 'activity-selected' : 'activity-excluded'}">
          <td style="text-align: center;">
            <input type="checkbox" class="eval-act-checkbox" 
                   data-action="eval-toggle-activity" data-id="${actId}" 
                   ${isSelected ? 'checked' : ''} 
                   title="${isSelected ? 'Deseleccionar actividad' : 'Seleccionar actividad'}">
          </td>
          <td style="font-size: 12px; color: var(--muted); white-space: nowrap;">
            ${act.fecha || '—'}
          </td>
          <td>
            <div class="eval-activity-title">${typeof escapeHtml === 'function' ? escapeHtml(act.actividad || act.nombre || 'Actividad') : (act.actividad || 'Actividad')}</div>
            <div class="eval-activity-meta">${act.pdaTema ? 'PDA: ' + escapeHtml(act.pdaTema) : (act.material ? 'Material: ' + escapeHtml(act.material) : 'ID: ' + actId)}</div>
          </td>
          <td>
            <span class="badge" style="font-size: 11px; background: #eef8f8; color: var(--teal);">
              ${act.materia || 'Lenguajes'}
            </span>
          </td>
          <td>
            <span class="badge" style="font-size: 11px; background: #f4f8fb; color: var(--navy); border: 1px solid var(--line);">
              ${act.tipoActividad || 'ACTIVIDAD'}
            </span>
          </td>
          <td style="font-size: 12px;">
            <span title="Entregadas / Con registro" style="color: #1b7c4b; font-weight: 700;">✓ ${deliveredCount}</span>
            <span class="muted" title="Sin registros previos"> · ${unrecordedCount} sin reg.</span>
          </td>
          <td>
            ${pendingCount > 0 
              ? `<span class="badge" style="background: #fff8e6; color: #a46d00; font-size: 11px;">⚠️ ${pendingCount} pendiente(s)</span>`
              : `<span class="muted" style="font-size: 12px;">✓ Resueltas</span>`
            }
          </td>
          <td style="text-align: center;">
            <input type="number" step="0.1" min="0.1" max="10" 
                   class="input eval-activity-weight-input" 
                   data-act-weight-id="${actId}" 
                   value="${weightVal}" 
                   ${isUniform ? 'disabled title="Modo uniforme activo (peso 1.0)"' : 'title="Ponderación individual"'}>
          </td>
          <td style="text-align: right;">
            <span class="eval-status-pill ${isSelected ? 'status-completed' : 'status-pending'}" style="font-size: 11px; padding: 2px 7px;">
              ${isSelected ? 'Seleccionada' : 'Excluida'}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    // Escuchar cambios en los inputs de ponderación individual
    tbody.querySelectorAll('[data-act-weight-id]').forEach(input => {
      input.addEventListener('change', e => {
        const id = e.target.dataset.actWeightId;
        const val = Math.max(0.1, Math.min(10, Number(e.target.value) || 1.0));
        sel.customWeights[id] = val;
        markUnsavedActivityChanges();
      });
    });

    // Actualizar estado del checkbox principal de selección visible
    const selectAllCb = document.getElementById('evalSelectAllVisibleCheckbox');
    if (selectAllCb) {
      const allChecked = filtered.length > 0 && filtered.every(a => sel.selectedIds.includes(String(a.id)));
      selectAllCb.checked = allChecked;
    }
  }

  /**
   * Renderiza el resumen de los registros de Conducta, Participación y Asistencia del periodo
   */
  function renderSecondaryRecords() {
    const raw = getRawActivities();
    const t = evalState.trimester;
    const activitiesInPeriod = raw.classes.filter(a => isActivityInPeriod(a, t));
    const actIdsInPeriod = new Set(activitiesInPeriod.map(a => String(a.id)));
    const evalsInPeriod = raw.evaluations.filter(ev => actIdsInPeriod.has(String(ev.claseId)));

    // 1. Conducta
    let conductExcelente = 0;
    let conductAdecuada = 0;
    let conductApoyo = 0;

    evalsInPeriod.forEach(ev => {
      const c = String(ev.conducta || '').toLowerCase();
      if (c.includes('excelente')) conductExcelente++;
      else if (c.includes('adecuada') || c.includes('buena')) conductAdecuada++;
      else if (c.includes('apoyo') || c.includes('regular')) conductApoyo++;
    });

    const totalConduct = conductExcelente + conductAdecuada + conductApoyo;
    const conductBadge = document.getElementById('evalConductCountBadge');
    if (conductBadge) conductBadge.textContent = `${totalConduct} registros`;

    const conductContainer = document.getElementById('evalConductSummary');
    if (conductContainer) {
      conductContainer.innerHTML = `
        <div class="eval-record-stat-box"><span style="color:#1b7c4b;">Excelente</span><b>${conductExcelente}</b></div>
        <div class="eval-record-stat-box"><span style="color:#0d649d;">Adecuada</span><b>${conductAdecuada}</b></div>
        <div class="eval-record-stat-box"><span style="color:#a46d00;">Req. Apoyo</span><b>${conductApoyo}</b></div>
      `;
    }

    // 2. Participación
    let partAlta = 0;
    let partMedia = 0;
    let partNula = 0;

    evalsInPeriod.forEach(ev => {
      const p = String(ev.participacion || '').toLowerCase();
      if (p.includes('alta')) partAlta++;
      else if (p.includes('media')) partMedia++;
      else if (p.includes('nula')) partNula++;
    });

    const totalPart = partAlta + partMedia + partNula;
    const partBadge = document.getElementById('evalPartCountBadge');
    if (partBadge) partBadge.textContent = `${totalPart} registros`;

    const partContainer = document.getElementById('evalPartSummary');
    if (partContainer) {
      partContainer.innerHTML = `
        <div class="eval-record-stat-box"><span style="color:#1b7c4b;">Alta</span><b>${partAlta}</b></div>
        <div class="eval-record-stat-box"><span style="color:#0d649d;">Media</span><b>${partMedia}</b></div>
        <div class="eval-record-stat-box"><span style="color:#a32929;">Nula</span><b>${partNula}</b></div>
      `;
    }

    // 3. Asistencia y puntualidad
    const cfg = evalState.config;
    const pctAsistencia = cfg?.porcentajes?.[t]?.asistencia || 0;
    const pctPuntualidad = cfg?.porcentajes?.[t]?.puntualidad || 0;
    const isAttendanceActive = pctAsistencia > 0 || pctPuntualidad > 0;

    const attNotice = document.getElementById('evalAttendanceWeightNotice');
    if (attNotice) {
      attNotice.textContent = isAttendanceActive 
        ? `Asistencia: ${pctAsistencia}% · Puntualidad: ${pctPuntualidad}%`
        : '0% asignado (Inactivo)';
      attNotice.style.background = isAttendanceActive ? '#eaf8f0' : '#f4f8fb';
      attNotice.style.color = isAttendanceActive ? '#1b7c4b' : 'var(--muted)';
    }

    const attContainer = document.getElementById('evalAttendanceSummary');
    if (attContainer) {
      attContainer.innerHTML = isAttendanceActive
        ? `
          <div class="eval-record-stat-box"><span>Criterio activo</span><b>${pctAsistencia + pctPuntualidad}%</b></div>
          <div class="eval-record-stat-box"><span>Modo</span><b style="font-size:12px; margin-top:6px;">Pase de lista</b></div>
        `
        : `
          <div class="eval-record-stat-box" style="flex: 2; text-align: left; padding: 10px 14px;">
            <span style="font-size: 11px; text-transform: none; color: var(--muted);">
              Asistencia y puntualidad no están activas en los porcentajes de este trimestre. No influirán en la calificación académica.
            </span>
          </div>
        `;
    }
  }

  /**
   * Alterna la selección de una actividad individual
   */
  function toggleActivitySelection(actId) {
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    const sId = String(actId);

    const idx = sel.selectedIds.indexOf(sId);
    if (idx >= 0) {
      sel.selectedIds.splice(idx, 1);
    } else {
      sel.selectedIds.push(sId);
    }

    markUnsavedActivityChanges();
    renderActivityStats();
    renderActivitiesTable();
  }

  /**
   * Selecciona o deselecciona todas las actividades actualmente visibles por filtro
   */
  function toggleAllVisibleActivities(selectAll) {
    const filtered = getFilteredActivities();
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);

    filtered.forEach(act => {
      const sId = String(act.id);
      const idx = sel.selectedIds.indexOf(sId);
      if (selectAll && idx < 0) {
        sel.selectedIds.push(sId);
      } else if (!selectAll && idx >= 0) {
        sel.selectedIds.splice(idx, 1);
      }
    });

    markUnsavedActivityChanges();
    renderActivityStats();
    renderActivitiesTable();
  }

  /**
   * Establece el modo de ponderación (uniforme vs personalizado)
   */
  function setActivityWeightMode(mode) {
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    sel.weightMode = mode === 'custom' ? 'custom' : 'uniform';

    markUnsavedActivityChanges();
    renderActivityStats();
    renderActivitiesTable();

    if (typeof toast === 'function') {
      toast(sel.weightMode === 'custom' ? 'Modo de ponderación personalizada activado.' : 'Modo de valor uniforme activado.');
    }
  }

  /**
   * Restablece todas las ponderaciones de actividades a 1.0
   */
  function resetActivityWeights() {
    const t = evalState.trimester;
    const sel = getCurrentActivitySelection(t);
    sel.customWeights = {};
    sel.weightMode = 'uniform';

    markUnsavedActivityChanges();
    renderActivityStats();
    renderActivitiesTable();

    if (typeof toast === 'function') {
      toast('Ponderaciones de actividades restablecidas a valor uniforme.');
    }
  }

  /**
   * Guarda silenciosamente el borrador de actividades
   */
  function saveActivityDraftSilently() {
    try {
      setLocalStorageItem("activityDraft", JSON.stringify(evalState.activitySelections));
    } catch (e) {}
  }

  /**
   * Guarda explícitamente el borrador de selección de actividades
   */
  function saveActivityDraft() {
    try {
      setLocalStorageItem("activityDraft", JSON.stringify(evalState.activitySelections));
      const status = document.getElementById('evalActPersistStatus');
      if (status) status.textContent = '✓ Borrador de selección guardado en este dispositivo';
      if (typeof toast === 'function') {
        toast('Borrador de selección guardado localmente.');
      }
    } catch (e) {
      if (typeof toast === 'function') toast('Error al guardar el borrador.', true);
    }
  }

  /**
   * Guarda y confirma la selección de actividades para el trimestre
   */
  function saveActivitySelection() {
    try {
      const t = evalState.trimester;
      const key = getTrimesterKey(t);
      const sel = getCurrentActivitySelection(t);
      sel.updatedAt = new Date().toISOString();

      setLocalStorageItem("activitySelection", JSON.stringify(evalState.activitySelections));
      removeLocalStorageItem("activityDraft");

      evalState.hasUnsavedActivityChanges = false;

      const badge = document.getElementById('evalActUnsavedNotice');
      if (badge) badge.style.display = 'none';

      const status = document.getElementById('evalActPersistStatus');
      if (status) status.textContent = `Selección guardada localmente para T${t} (pendiente de sincronizar con Google Sheets)`;
      if (typeof EvalSyncEngine !== 'undefined') {
        EvalSyncEngine.setSyncStatus('pendiente_sync', 'Pendiente de sincronizar con Google Sheets');
      }

      renderActivityStats();
      renderActivitiesTable();

      if (typeof toast === 'function') {
        toast(`Selección de actividades guardada localmente para T${t}. Pulsa «Sincronizar» para guardarla en Google Sheets.`);
      }
      return true;
    } catch (err) {
      console.error('Error al guardar selección de actividades:', err);
      if (typeof toast === 'function') toast('No se pudo guardar la selección.', true);
      return false;
    }
  }

  /**
   * Restablece la selección de actividades guardada previamente
   */
  function restoreSavedActivities() {
    evalState.activitySelections = loadActivitySelections();
    evalState.hasUnsavedActivityChanges = false;

    const badge = document.getElementById('evalActUnsavedNotice');
    if (badge) badge.style.display = 'none';

    renderActivityStats();
    renderActivitiesTable();

    if (typeof toast === 'function') {
      toast('Se descartaron los cambios y se restauró la última selección confirmada.');
    }
  }

  // ==========================================================================
  // LÓGICA DE LA PESTAÑA CRITERIOS Y PERIODOS (ETAPA 2)
  // ==========================================================================

  function renderConfigTab() {
    const cfg = evalState.config;

    const cicloInput = document.getElementById('evalCfgCiclo');
    if (cicloInput) cicloInput.value = cfg.cicloEscolar || '2026-2027';

    const tzDisplay = document.getElementById('evalTimezoneDisplay');
    if (tzDisplay) {
      tzDisplay.textContent = `Quintana Roo (${cfg.zonaHoraria || 'America/Cancun'}) · ${getTodayCancunDate()}`;
    }

    const periodModeSelect = document.getElementById('evalPeriodModeSelect');
    if (periodModeSelect) periodModeSelect.value = cfg.modoPeriodo || 'auto';

    const overrideRow = document.getElementById('evalManualOverrideRow');
    if (overrideRow) overrideRow.style.display = cfg.modoPeriodo === 'manual' ? 'flex' : 'none';

    const manualChoiceSelect = document.getElementById('evalManualTrimesterChoice');
    if (manualChoiceSelect) manualChoiceSelect.value = String(cfg.ajusteManualTrimester || 1);

    const currentActual = determineCurrentTrimester(cfg);

    [1, 2, 3].forEach(t => {
      const p = cfg.periodos[t];
      if (!p) return;

      const card = document.getElementById(`evalPeriodCard${t}`);
      const startInput = document.getElementById(`evalDateStart${t}`);
      const endInput = document.getElementById(`evalDateEnd${t}`);
      const statusSelect = document.getElementById(`evalStatusSelect${t}`);
      const badge = document.getElementById(`evalCardBadge${t}`);
      const calSt = getCalendarPeriodStatus(t, cfg);
      const closureSummary = getTrimesterClosureSummary(t);

      if (startInput) startInput.value = p.inicio;
      if (endInput) endInput.value = p.fin;
      if (statusSelect) statusSelect.value = p.estado;

      if (card) {
        card.classList.toggle('is-current-active', t === currentActual);
      }
      if (badge) {
        badge.className = `eval-status-pill status-${calSt.cssStatus}`;
        badge.textContent = `${calSt.code === 'in-progress' ? 'En curso' : (calSt.code === 'ended' ? 'Concluido' : 'Próximo')} · ${closureSummary.closureLabel}`;
      }
    });

    validatePeriods();
    refreshTruthfulSyncIndicators();

    const criteriaTrimesterSelect = document.getElementById('evalCriteriaTrimesterSelect');
    if (criteriaTrimesterSelect) {
      criteriaTrimesterSelect.value = String(evalState.configTrimesterTab || 1);
    }
    renderCriteriaInputs();
    updateCriteriaSumDisplay();

    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== null && v !== undefined) el.value = v; };
    setVal('evalValTaskEntregada', cfg.valoresTareas?.entregada ?? 100);
    setVal('evalValTaskIncompleta', cfg.valoresTareas?.incompleta ?? 50);
    setVal('evalValTaskTarde', cfg.valoresTareas?.tarde ?? 80);
    setVal('evalValTaskNoEntregada', cfg.valoresTareas?.noEntregada ?? 0);

    setVal('evalValConductaExcelente', cfg.valoresConducta?.excelente ?? 100);
    setVal('evalValConductaAdecuada', cfg.valoresConducta?.adecuada ?? 80);
    setVal('evalValConductaApoyo', cfg.valoresConducta?.requiereApoyo ?? 60);

    setVal('evalValPartAlta', cfg.valoresParticipacion?.alta ?? 100);
    setVal('evalValPartMedia', cfg.valoresParticipacion?.media ?? 75);
    setVal('evalValPartNula', cfg.valoresParticipacion?.nula ?? 0);
  }

  function renderCriteriaInputs() {
    const container = document.getElementById('evalCriteriaListContainer');
    if (!container) return;

    const t = evalState.configTrimesterTab || 1;
    const currentPcts = evalState.config.porcentajes[t] || {};

    container.innerHTML = CRITERIOS_CATALOGO.map(crit => {
      const val = Number(currentPcts[crit.id] ?? crit.defaultPct);
      const isActive = val > 0;

      return `
        <div class="eval-criteria-row ${isActive ? 'is-active' : 'is-disabled'}" data-crit-id="${crit.id}">
          <div class="eval-criteria-info">
            <button type="button" class="eval-criteria-toggle-btn ${isActive ? 'checked' : ''}" 
                    data-action="eval-toggle-crit" data-crit="${crit.id}" 
                    title="${isActive ? 'Desactivar criterio (fijar en 0%)' : 'Activar criterio'}">
              ${isActive ? '✓' : ''}
            </button>
            <div>
              <div class="eval-criteria-name">${crit.nombre}</div>
              <div class="eval-criteria-desc">${crit.desc}</div>
            </div>
          </div>
          <div class="eval-criteria-input-box">
            <input type="number" min="0" max="100" step="1" 
                   class="input eval-pct-number-input" 
                   data-crit-input="${crit.id}" 
                   value="${val}">
            <span class="eval-pct-symbol">%</span>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-crit-input]').forEach(input => {
      input.addEventListener('input', e => {
        const critId = e.target.dataset.critInput;
        let numVal = Number(e.target.value);
        if (isNaN(numVal) || numVal < 0) numVal = 0;
        if (numVal > 100) numVal = 100;

        evalState.config.porcentajes[t][critId] = numVal;

        const row = container.querySelector(`.eval-criteria-row[data-crit-id="${critId}"]`);
        const toggleBtn = container.querySelector(`.eval-criteria-toggle-btn[data-crit="${critId}"]`);
        const isAct = numVal > 0;

        row?.classList.toggle('is-active', isAct);
        row?.classList.toggle('is-disabled', !isAct);
        toggleBtn?.classList.toggle('checked', isAct);
        if (toggleBtn) toggleBtn.textContent = isAct ? '✓' : '';

        markUnsavedChanges();
        updateCriteriaSumDisplay();
      });
    });
  }

  function toggleCriteria(critId) {
    const t = evalState.configTrimesterTab || 1;
    const current = Number(evalState.config.porcentajes[t][critId] || 0);

    if (current > 0) {
      evalState.config.porcentajes[t][critId] = 0;
    } else {
      const def = CRITERIOS_CATALOGO.find(c => c.id === critId);
      evalState.config.porcentajes[t][critId] = def ? (def.defaultPct || 10) : 10;
    }

    markUnsavedChanges();
    renderCriteriaInputs();
    updateCriteriaSumDisplay();
  }

  function updateCriteriaSumDisplay() {
    const t = evalState.configTrimesterTab || 1;
    const pcts = evalState.config.porcentajes[t] || {};
    const sum = Object.values(pcts).reduce((acc, v) => acc + (Number(v) || 0), 0);

    const badge = document.getElementById('evalSumBadge');
    const msg = document.getElementById('evalSumStatusMessage');
    const saveBtn = document.getElementById('evalBtnSaveConfig');

    const isValid = Math.abs(sum - 100) < 0.001;

    if (badge) {
      badge.textContent = `Total: ${sum}%`;
      badge.className = `eval-sum-badge ${isValid ? 'valid' : 'invalid'}`;
    }

    if (msg) {
      if (isValid) {
        msg.textContent = '✓ Configuración balanceada y lista para evaluar.';
        msg.style.color = '#1b7c4b';
      } else {
        const diff = 100 - sum;
        msg.textContent = diff > 0
          ? `⚠️ Falta asignar ${diff}% para completar el 100%.`
          : `⚠️ La suma supera el 100% por ${Math.abs(diff)}%. Debe ser exactamente 100%.`;
        msg.style.color = '#a32929';
      }
    }

    if (saveBtn) {
      saveBtn.disabled = !isValid;
      saveBtn.title = isValid ? 'Guardar y aplicar esta configuración' : 'La suma de porcentajes debe ser exactamente 100%';
    }

    return sum;
  }

  function validatePeriods() {
    const p1 = evalState.config.periodos[1];
    const p2 = evalState.config.periodos[2];
    const p3 = evalState.config.periodos[3];

    const isValidRealIsoDate = (iso) => {
      const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return false;
      const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
      const dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
      return !isNaN(dt.getTime()) && dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === mo && dt.getUTCDate() === d;
    };

    const alertBox = document.getElementById('evalDateValidationAlert');
    const setAlert = (type, text) => {
      if (alertBox) {
        alertBox.className = `eval-validation-alert ${type}`;
        alertBox.textContent = text;
      }
    };

    if (!p1?.inicio || !p1?.fin || !p2?.inicio || !p2?.fin || !p3?.inicio || !p3?.fin) {
      setAlert('danger', '⚠️ Todas las fechas de inicio y finalización de los trimestres son obligatorias.');
      return false;
    }

    if (!isValidRealIsoDate(p1.inicio) || !isValidRealIsoDate(p1.fin) ||
        !isValidRealIsoDate(p2.inicio) || !isValidRealIsoDate(p2.fin) ||
        !isValidRealIsoDate(p3.inicio) || !isValidRealIsoDate(p3.fin)) {
      setAlert('danger', '⚠️ Se detectó una fecha inválida en la configuración de los trimestres.');
      return false;
    }

    if (p1.inicio > p1.fin) {
      setAlert('danger', '⚠️ En el 1.er Trimestre la fecha de inicio no puede ser posterior a la de finalización.');
      return false;
    }

    if (p2.inicio > p2.fin) {
      setAlert('danger', '⚠️ En el 2.º Trimestre la fecha de inicio no puede ser posterior a la de finalización.');
      return false;
    }

    if (p3.inicio > p3.fin) {
      setAlert('danger', '⚠️ En el 3.er Trimestre la fecha de inicio no puede ser posterior a la de finalización.');
      return false;
    }

    if (p1.fin >= p2.inicio) {
      setAlert('danger', `⚠️ Superposición detectada: El 1.er Trimestre finaliza el ${p1.fin} y el 2.º Trimestre inicia el ${p2.inicio}.`);
      return false;
    }

    if (p2.fin >= p3.inicio) {
      setAlert('danger', `⚠️ Superposición detectada: El 2.º Trimestre finaliza el ${p2.fin} y el 3.er Trimestre inicia el ${p3.inicio}.`);
      return false;
    }

    setAlert('success', '✓ Las fechas respetan el orden cronológico escolar y no presentan superposición de periodos.');
    return true;
  }

  function saveConfigDraftSilently() {
    try {
      setLocalStorageItem("draft", JSON.stringify(evalState.config));
    } catch (e) {}
  }

  function saveConfigDraft() {
    try {
      setLocalStorageItem("draft", JSON.stringify(evalState.config));
      const status = document.getElementById('evalPersistStatus');
      if (status) status.textContent = '✓ Borrador guardado localmente en este dispositivo';
      if (typeof toast === 'function') toast('Borrador de configuración guardado en el dispositivo.');
    } catch (e) {
      if (typeof toast === 'function') toast('Error al guardar el borrador.', true);
    }
  }

  function saveConfig() {
    if(evalState.calendarDatesPendingEdit && window.CarpetaCalendarConfig){
      const c=window.CarpetaCalendarConfig.getDefaults();
      for(const i of [1,2,3])Object.assign(c.trimesters[i],{start:evalState.config.periodos[i].inicio,end:evalState.config.periodos[i].fin});
      const check=window.CarpetaCalendarConfig.validate(c);
      if(!check.ok){if(typeof toast==='function')toast(check.errors.join(' '),true);return false;}
    }
    if (!validatePeriods()) {
      if (typeof toast === 'function') toast('Corrige las fechas antes de guardar.', true);
      return false;
    }

    for (let t = 1; t <= 3; t++) {
      const pcts = evalState.config.porcentajes[t] || {};
      const sum = Object.values(pcts).reduce((a, b) => a + (Number(b) || 0), 0);
      if (Math.abs(sum - 100) > 0.001) {
        if (typeof toast === 'function') {
          toast(`La suma de los porcentajes del Trimestre ${t} es ${sum}%. Debe ser exactamente 100%.`, true);
        }
        evalState.configTrimesterTab = t;
        const sel = document.getElementById('evalCriteriaTrimesterSelect');
        if (sel) sel.value = String(t);
        renderCriteriaInputs();
        updateCriteriaSumDisplay();
        return false;
      }
    }

    try {
      evalState.config.updatedAt = new Date().toISOString();
      evalState.config.version = (evalState.config.version || 1) + 1;

      setLocalStorageItem("config", JSON.stringify(evalState.config));
      removeLocalStorageItem("draft");

      // Autorizar sincronización explícita del calendario institucional únicamente cuando el docente guarda desde Criterios y periodos
      if (evalState.calendarDatesPendingEdit || evalState.serverCalendarConfigured === false) {
        evalState.calendarDatesAuthorizedForSync = true;
      }
      evalState.hasUnsavedChanges = false;
      invalidateTrimesterBundleCache(null);

      const badge = document.getElementById('evalUnsavedNotice');
      if (badge) badge.style.display = 'none';

      // Si el cambio de ponderaciones altera el cálculo de materias ya autorizadas no cerradas, solicitar nueva autorización
      const studentsCfg = getStudentsList() || [];
      let invalidatedAuthCount = 0;
      for (let tCheck = 1; tCheck <= 3; tCheck++) {
        studentsCfg.forEach(s => {
          const cSt = getStudentClosureStatus(s.id, tCheck);
          if (cSt && cSt.isClosed) return;
          EVAL_FIELDS.forEach(f => {
            const fd = getStudentFieldData(s.id, f, tCheck);
            if (fd && fd.isAuthorized === true && !fd.adjustedGrade) {
              const recalculated = calculateStudentFullEvaluation(s.id, tCheck).subjects[f];
              if (recalculated && (!recalculated.isComplete || (recalculated.calculatedGrade !== null && fd.exactAuthorizedGrade !== null && Math.abs(recalculated.calculatedGrade - fd.exactAuthorizedGrade) > 1e-6))) {
                setStudentFieldData(s.id, f, {
                  previousAuthorizedGrade: fd.authorizedGrade,
                  previousExactAuthorizedGrade: fd.exactAuthorizedGrade,
                  isAuthorized: false,
                  authorizedGrade: null,
                  officialGrade: null,
                  exactAuthorizedGrade: null,
                  needsReauthorization: true
                }, tCheck);
                invalidatedAuthCount++;
              }
            }
          });
        });
      }

      const status = document.getElementById('evalPersistStatus');
      if (status) status.textContent = '✓ Borrador guardado en este dispositivo';
      if (typeof EvalSyncEngine !== 'undefined') {
        EvalSyncEngine.setSyncStatus('pendiente_sync', 'Pendiente de sincronizar con Google Sheets');
      }

      renderTrimesterSelector();
      renderTrackingPanel();
      renderSecondaryRecords();
      ensureAttendanceForTrimester(evalState.trimester, false);
      if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
      if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
      if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();

      if (typeof toast === 'function') {
        const reauthMsg = invalidatedAuthCount > 0
          ? ` ${invalidatedAuthCount} materia(s) autorizada(s) cambiaron de resultado y requieren nueva autorización.`
          : '';
        toast(`Configuración guardada en este dispositivo (pendiente de sincronizar con Google Sheets).${reauthMsg}`);
      }
      return true;
    } catch (err) {
      console.error('Error al guardar configuración:', err);
      if (typeof toast === 'function') toast('No se pudo guardar la configuración.', true);
      return false;
    }
  }

  function restoreSavedConfig() {
    evalState.config = loadConfig();
    evalState.hasUnsavedChanges = false;

    const badge = document.getElementById('evalUnsavedNotice');
    if (badge) badge.style.display = 'none';

    renderConfigTab();
    renderTrimesterSelector();

    if (typeof toast === 'function') {
      toast('Se descartaron los cambios y se restauró la última configuración guardada.');
    }
  }

  function restoreDefaultCriteria() {
    const t = evalState.configTrimesterTab || 1;
    const def = createDefaultConfig().porcentajes[t];
    evalState.config.porcentajes[t] = Object.assign({}, def);
    markUnsavedChanges();
    renderCriteriaInputs();
    updateCriteriaSumDisplay();

    if (typeof toast === 'function') {
      toast(`Propuesta editable inicial restaurada para el Trimestre ${t}.`);
    }
  }

  function copyCriteriaToAll() {
    const sourceT = evalState.configTrimesterTab || 1;
    const sourcePcts = evalState.config.porcentajes[sourceT] || {};

    [1, 2, 3].forEach(t => {
      if (t !== sourceT) {
        evalState.config.porcentajes[t] = Object.assign({}, sourcePcts);
      }
    });

    markUnsavedChanges();
    if (typeof toast === 'function') {
      toast(`Porcentajes del Trimestre ${sourceT} copiados a los otros trimestres.`);
    }
  }

  // ==========================================================================
  // ETAPA 4: MOTOR DE CÁLCULO DE CALIFICACIONES (EvaluacionEngine)
  // ==========================================================================
  const EvaluacionEngine = {
    TOLERANCIA_DECIMAL: 0.001,

    DELIVERY_VALUES: {
      'entregada': 100,
      'incompleta': 50,
      'entregada tarde': 80,
      'tarde': 80,
      'no entregada': 0
    },

    CONDUCT_VALUES: {
      'excelente': 100,
      'adecuada': 80,
      'buena': 80,
      'requiere apoyo': 60,
      'apoyo': 60,
      'regular': 60
    },

    PARTICIPATION_VALUES: {
      'alta': 100,
      'media': 75,
      'nula': 0
    },

    /**
     * Valida si la suma de porcentajes activos es exactamente 100%
     */
    validatePercentages(weights) {
      if (!weights || typeof weights !== 'object') {
        return { isValid: false, sum: 0, reason: 'Configuración de porcentajes inexistente o inválida' };
      }
      const criteriaKeys = ['tareas', 'actividades', 'examen', 'conducta', 'participacion', 'asistencia', 'puntualidad'];
      let sum = 0;
      const active = [];

      for (const key of criteriaKeys) {
        const val = Number(weights[key]) || 0;
        if (val < 0) {
          return { isValid: false, sum: 0, reason: `Porcentaje negativo no permitido en ${key}` };
        }
        sum += val;
        if (val > 0) active.push(key);
      }

      const diff = Math.abs(sum - 100);
      const isValid = diff < this.TOLERANCIA_DECIMAL;

      return {
        isValid,
        sum: Number(sum.toFixed(4)),
        activeCriteria: active,
        diff: diff > 0 ? Number(diff.toFixed(4)) : 0
      };
    },

    /**
     * TÍTULO: Limpieza de ruido de punto flotante conservando precisión exacta interna
     * NOMBRE TÉCNICO: cleanExactNumber
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE: Elimina ruido binario IEEE-754 (ej. 8.700000000000001 -> 8.7) conservando hasta 6 decimales exactos.
     * PARÁMETROS: @param {*} value Número a depurar.
     * RESULTADO: @return {number|null}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    cleanExactNumber(value) {
      if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
      const n = Number(value);
      if (isNaN(n) || !isFinite(n)) return null;
      return Number(n.toFixed(6));
    },

    /**
     * TÍTULO: Formateo visual compacto hasta 3 decimales sin ceros innecesarios
     * NOMBRE TÉCNICO: formatGradeTrim
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Convierte una calificación exacta en texto visible con un máximo de 3 decimales
     *   eliminando ceros decimales sobrantes (10.000->10, 9.500->9.5, 8.700->8.7, 9.874->9.874)
     *   sin alterar jamás la precisión interna de hasta 6 decimales.
     * PARÁMETROS: @param {*} value @param {number} [maxDecimals=3]
     * RESULTADO: @return {string}
     * HISTORIAL:
     *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
     */
    formatGradeTrim(value, maxDecimals = 3) {
      if (value === null || value === undefined || value === '' || isNaN(Number(value))) return '—';
      const n = Number(value);
      if (!isFinite(n)) return '—';
      return n.toFixed(maxDecimals).replace(/\.?0+$/, '');
    },

    /**
     * Formateo visual estricto a N decimales (por defecto 2) sin alterar el valor interno
     */
    formatGrade(value, decimals = 2) {
      if (value === null || value === undefined || value === '' || isNaN(value)) return '—';
      const num = Number(value);
      const d = Number.isInteger(decimals) && decimals >= 0 && decimals <= 6 ? decimals : 2;
      const factor = Math.pow(10, d);
      const rounded = Math.round((num + 1e-12) * factor) / factor;
      return rounded.toFixed(d);
    },

    /**
     * TÍTULO: Conversión institucional de calificación exacta a calificación definitiva oficial (4.° primaria)
     * NOMBRE TÉCNICO: convertExactToOfficialGrade
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Aplica la regla institucional aprobada sobre una calificación completa exacta:
     *   - Inferiores a 6.00 (< 6.00): calificación oficial 5 (ej. 4.59 -> 5, 5.50 -> 5, 5.99 -> 5).
     *   - Iguales o superiores a 6.00 (>= 6.00): redondeo al entero más cercano (.50 sube, máx. 10).
     *
     * PARA QUÉ SIRVE:
     *   Generar la calificación oficial entera (5 a 10) conservando siempre intacto el valor exacto decimal.
     *
     * PARÁMETROS: @param {number|null} exactGrade Calificación exacta completa (0 a 10).
     * RESULTADO: @return {number|null} Entero oficial entre 5 y 10, o null si no es válida.
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial aprobada.
     */
    convertExactToOfficialGrade(exactGrade) {
      if (exactGrade === null || exactGrade === undefined || exactGrade === '' || typeof exactGrade === 'boolean') return null;
      const num = Number(exactGrade);
      if (isNaN(num) || !isFinite(num) || num < 0 || num > 10) return null;
      const cleaned = this.cleanExactNumber(num);
      if (cleaned < 6 - 1e-9) return 5;
      const rounded = Math.floor(cleaned + 0.5 + 1e-9);
      return Math.max(6, Math.min(10, rounded));
    },

    /**
     * TÍTULO: Formateo visual limpio de porcentaje obtenido
     * NOMBRE TÉCNICO: formatPercent
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE: Formatea puntos porcentuales obtenidos (ej. 40 -> '40%', 37.5 -> '37.5%', 87.25 -> '87.25%').
     * PARÁMETROS: @param {number|null} value Puntos porcentuales obtenidos.
     * RESULTADO: @return {string}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    formatPercent(value) {
      if (value === null || value === undefined || value === '' || isNaN(value)) return '—';
      const num = Number(value);
      const rounded = Number(Math.round(Number(num + 'e2')) + 'e-2');
      if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
        return `${Math.round(rounded)}%`;
      }
      return `${Number(rounded.toFixed(2))}%`;
    },

    /**
     * TÍTULO: Cálculo exacto de porcentaje obtenido y aportación ponderada por rubro
     * NOMBRE TÉCNICO: computeCriterionMetrics
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Aplica las fórmulas oficiales sin redondeos intermedios:
     *   - Porcentaje obtenido = (calificación / 10) × ponderación
     *   - Aportación a la calificación final = calificación × (ponderación / 100)
     *
     * PARÁMETROS:
     *   @param {number|null} grade10 Calificación obtenida en escala 0 a 10.
     *   @param {number} weightPct Ponderación asignada del rubro (0 a 100).
     * RESULTADO: @return {{ grade10: number|null, percentObtained: number|null, contribution: number|null }}
     * HISTORIAL:
     *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    computeCriterionMetrics(grade10, weightPct) {
      const w = Number(weightPct) || 0;
      if (w <= 0 || grade10 === null || grade10 === undefined || grade10 === '' || isNaN(Number(grade10))) {
        return { grade10: null, percentObtained: null, contribution: null };
      }
      const g = Number(grade10);
      if (!isFinite(g) || g < 0 || g > 10) {
        return { grade10: null, percentObtained: null, contribution: null };
      }
      const percentObtained = (g / 10) * w;
      const contribution = g * (w / 100);
      return { grade10: g, percentObtained, contribution };
    },

    /**
     * TÍTULO: Verificación de escala oficial definitiva para 4.° de primaria (5 a 10 en enteros)
     * NOMBRE TÉCNICO: evaluateOfficialScale
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Identifica si una calificación definitiva autorizada cumple con la escala oficial de
     *   4.° grado de primaria (enteros de 5 a 10) sin modificar automáticamente registros previos.
     *
     * PARÁMETROS:
     *   @param {number|null} grade Calificación autorizada o propuesta.
     *   @param {boolean} isAuthorized Si ya cuenta con autorización docente previa.
     * RESULTADO: @return {{ isOfficialScale: boolean, requiresReview: boolean, reason: string }}
     * HISTORIAL:
     *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    evaluateOfficialScale(grade, isAuthorized = false) {
      if (grade === null || grade === undefined || grade === '' || isNaN(Number(grade))) {
        return { isOfficialScale: false, requiresReview: false, reason: '' };
      }
      const n = Number(grade);
      const isBelowMin = n < 5;
      const isAboveMax = n > 10;
      const isInteger = Math.abs(n - Math.round(n)) < 1e-9;
      const isOfficialScale = !isBelowMin && !isAboveMax && isInteger;

      let reason = '';
      if (isBelowMin) {
        reason = 'Calificación inferior a 5 (fuera de escala oficial de 4.° de primaria: 5 a 10 enteros). Requiere revisión docente.';
      } else if (isAboveMax) {
        reason = 'Calificación superior a 10 (fuera de escala oficial). Requiere revisión docente.';
      } else if (!isInteger) {
        reason = 'Calificación con decimales (escala oficial definitiva de 4.° de primaria: números enteros de 5 a 10). Requiere revisión docente.';
      }

      return {
        isOfficialScale,
        requiresReview: Boolean(isAuthorized && !isOfficialScale),
        isBelowMin,
        isInteger,
        reason
      };
    },

    /**
     * Evalúa un registro individual de una actividad para un alumno
     */
    evaluateActivityRecord(activity, evaluation, options = {}) {
      if (!evaluation) {
        return { status: 'SIN_REGISTRO', value: null, isPending: false, isAbsent: false };
      }

      // Comprobar ausencia escolar
      if (evaluation.ausente === true || String(evaluation.trabajo).toLowerCase() === 'falta') {
        return { status: 'AUSENCIA', value: null, isPending: false, isAbsent: true };
      }

      // Comprobar actividad no aplicable / exento
      if (evaluation.noAplica === true || evaluation.exento === true) {
        return { status: 'NO_APLICA', value: null, isPending: false, isAbsent: false };
      }

      // Comprobar actividad pendiente
      const statusText = String(evaluation.trabajo || evaluation.estadoEntrega || '').trim().toLowerCase();
      if (statusText === 'pendiente') {
        return { status: 'PENDIENTE', value: null, isPending: true, isAbsent: false };
      }

      // Prioridad: calificación numérica válida vs estado de entrega
      const rawCalif = evaluation.calificacion !== undefined ? evaluation.calificacion : evaluation.score;
      if (rawCalif !== undefined && rawCalif !== null && rawCalif !== '') {
        const rawNum = Number(rawCalif);
        if (!isNaN(rawNum) && rawNum >= 0) {
          const normalized = rawNum <= 10 ? rawNum * 10 : Math.min(100, rawNum);
          return {
            status: normalized === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
            value: normalized,
            rawScore: rawNum,
            isPending: false,
            isAbsent: false,
            source: 'calificacion_numerica'
          };
        }
      }

      // Estado de entrega cualitativo
      if (this.DELIVERY_VALUES[statusText] !== undefined) {
        const val = this.DELIVERY_VALUES[statusText];
        return {
          status: val === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
          value: val,
          rawScore: val,
          isPending: false,
          isAbsent: false,
          source: 'estado_entrega'
        };
      }

      return { status: 'SIN_REGISTRO', value: null, isPending: false, isAbsent: false };
    },

    /**
     * Cálculo del Criterio de Tareas / Actividades
     */
    calculateTasksCriterion(studentId, selectedActivities, evaluations, options = {}) {
      if (!selectedActivities || selectedActivities.length === 0) {
        return {
          status: 'SIN_INFORMACION',
          score: null,
          hasPending: false,
          validCount: 0,
          totalSelected: 0,
          reason: 'No hay actividades seleccionadas para este criterio y campo formativo'
        };
      }

      const weightMode = options.weightMode || 'uniform';
      const customWeights = options.customWeights || {};
      const excludedIds = new Set((options.excludedIds || []).map(String));

      let sumWeightedScores = 0;
      let sumWeights = 0;
      let hasPending = false;
      let validCount = 0;
      let hasInvalidWeight = false;
      const invalidWeightActivities = [];
      const details = [];

      const sId = String(studentId);
      for (const act of selectedActivities) {
        const actId = String(act.id);
        if (excludedIds.has(actId)) continue;
        if (options.exclusions) {
          if (Array.isArray(options.exclusions[actId]) && options.exclusions[actId].map(String).includes(sId)) continue;
          if (Array.isArray(options.exclusions[sId]) && options.exclusions[sId].map(String).includes(actId)) continue;
        }

        let weight = 1.0;
        if (weightMode === 'custom') {
          const rawW = customWeights[actId] !== undefined ? Number(customWeights[actId]) : 1.0;
          if (!isNaN(rawW) && isFinite(rawW) && rawW > 0) {
            weight = rawW;
          } else {
            hasInvalidWeight = true;
            invalidWeightActivities.push(actId);
          }
        }

        const evalItem = (evaluations || []).find(ev => 
          String(ev.claseId || ev.activityId || ev.actividadId || '') === actId && 
          (String(ev.alumnoId || ev.studentId) === sId)
        );

        const record = this.evaluateActivityRecord(act, evalItem, options);

        if (record.isPending) {
          hasPending = true;
        }

        if (record.status === 'VALIDO' || record.status === 'CERO_REGISTRADO') {
          sumWeightedScores += record.value * weight;
          sumWeights += weight;
          validCount++;
        }

        details.push({
          activityId: actId,
          weight,
          record
        });
      }

      if (hasInvalidWeight) {
        return {
          status: 'ERROR_PONDERACION',
          score: null,
          hasPending,
          hasInvalidWeight: true,
          invalidWeightActivities,
          validCount,
          totalSelected: selectedActivities.length,
          weightMode,
          reason: 'Ponderación personalizada inválida o no asignada en actividades seleccionadas'
        };
      }

      if (validCount === 0) {
        return {
          status: hasPending ? 'PENDIENTE' : 'SIN_INFORMACION',
          score: null,
          hasPending,
          validCount: 0,
          totalSelected: selectedActivities.length,
          details
        };
      }

      const finalScore = sumWeightedScores / sumWeights;

      return {
        status: 'VALIDO',
        score: finalScore,
        normalized10: finalScore / 10,
        hasPending,
        validCount,
        totalSelected: selectedActivities.length,
        weightMode,
        details
      };
    },

    /**
     * Cálculo del Criterio de Conducta (con exclusiones individuales)
     */
    calculateConductCriterion(studentId, evaluationsInPeriod, options = {}) {
      const sId = String(studentId);
      const excludedIds = new Set((options.excludedIds || options.conductaExclusions || []).map(String));
      const validEvals = (evaluationsInPeriod || []).filter(ev => {
        const evId = String(ev.id || ev.claseId || '');
        if (evId && excludedIds.has(evId)) return false;
        return (
          String(ev.alumnoId || ev.studentId) === sId &&
          ev.conducta &&
          !ev.ausente &&
          String(ev.trabajo).toLowerCase() !== 'falta'
        );
      });

      if (validEvals.length === 0) {
        return { status: 'SIN_INFORMACION', score: null, count: 0 };
      }

      let sum = 0;
      let count = 0;

      for (const ev of validEvals) {
        const c = String(ev.conducta).trim().toLowerCase();
        let matchedVal = null;
        for (const [key, val] of Object.entries(this.CONDUCT_VALUES)) {
          if (c.includes(key)) {
            matchedVal = val;
            break;
          }
        }
        if (matchedVal !== null) {
          sum += matchedVal;
          count++;
        }
      }

      if (count === 0) {
        return { status: 'SIN_INFORMACION', score: null, count: 0 };
      }

      const score = sum / count;
      return {
        status: 'VALIDO',
        score,
        normalized10: score / 10,
        count
      };
    },

    /**
     * Cálculo del Criterio de Participación (con exclusiones individuales)
     */
    calculateParticipationCriterion(studentId, evaluationsInPeriod, options = {}) {
      const sId = String(studentId);
      const excludedIds = new Set((options.excludedIds || options.participacionExclusions || []).map(String));
      const studentEvals = (evaluationsInPeriod || []).filter(ev => {
        const evId = String(ev.id || ev.claseId || '');
        if (evId && excludedIds.has(evId)) return false;
        return String(ev.alumnoId || ev.studentId) === sId;
      });

      let sum = 0;
      let count = 0;

      for (const ev of studentEvals) {
        if (ev.ausente === true || String(ev.trabajo).toLowerCase() === 'falta') {
          continue;
        }
        if (!ev.participacion) continue;

        const p = String(ev.participacion).trim().toLowerCase();
        let matchedVal = null;
        for (const [key, val] of Object.entries(this.PARTICIPATION_VALUES)) {
          if (p.includes(key)) {
            matchedVal = val;
            break;
          }
        }
        if (matchedVal !== null) {
          sum += matchedVal;
          count++;
        }
      }

      if (count === 0) {
        return { status: 'SIN_INFORMACION', score: null, count: 0 };
      }

      const score = sum / count;
      return {
        status: 'VALIDO',
        score,
        normalized10: score / 10,
        count
      };
    },

    /**
     * Cálculo del Criterio de Examen Escrito (Manual)
     */
    calculateExamCriterion(manualExamScore, options = {}) {
      if (manualExamScore === undefined || manualExamScore === null || manualExamScore === '') {
        return { status: 'PENDIENTE', score: null, normalized10: null };
      }

      const num = Number(manualExamScore);
      if (isNaN(num) || num < 0 || num > 10) {
        return { status: 'INVALIDO', score: null, normalized10: null, reason: 'La calificación de examen debe estar entre 0 y 10' };
      }

      return {
        status: num === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
        score: num * 10,
        normalized10: num
      };
    },

    /**
     * TÍTULO: Construcción del conjunto depurado de registros de Pase de lista del trimestre
     * NOMBRE TÉCNICO: getTrimesterAttendanceDataset
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE:
     *   Reúne los registros de asistencia (A, F, R, J) pertenecientes exclusivamente al rango [inicio, fin]
     *   del trimestre solicitado desde la caché mensual (getMonthAttendanceGrid) o state.attendance,
     *   excluyendo fines de semana, días inhábiles/sin clases y registros fuera de ciclo, sin duplicar fechas.
     * PARA QUÉ SIRVE:
     *   Alimentar con una sola fuente de verdad tanto el Panel de seguimiento como los rubros dinámicos
     *   de Asistencia y Puntualidad del motor de cálculo.
     * POR QUÉ SE CREÓ:
     *   Garantizar consistencia estricta con las reglas oficiales A/F/R/J de Pase de lista y evitar que
     *   días sin clases o días sin registro se interpreten como faltas.
     * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre escolar.
     * RESULTADO: @return {{ effectiveDates: Set<string>, byStudent: Object, noClassDates: Set<string>, hasAnySource: boolean }}
     * DEPENDENCIAS: evalState, normalizeIsoDate, getTrimesterMonthKeys.
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    getTrimesterAttendanceDataset(trimester = evalState.trimester) {
      const key=Number(trimester)||1;
      if(!renderDataJ)return this.buildAttendanceJ(key);
      if(!renderDataJ.has(key))renderDataJ.set(key,this.buildAttendanceJ(key));
      else window.CarpetaPerfCenter?.countJ?.('reusedCalculations',1);
      return renderDataJ.get(key);
    },
    buildAttendanceJ(trimester) {
      if(['partial','loading'].includes(evalState.attendanceLoadState?.[trimester]))
        return {effectiveDates:new Set(),byStudent:{},noClassDates:new Set(),hasAnySource:false,pending:true};
      const t = Number(trimester) || 1;
      const pInfo = evalState.config?.periodos?.[t];
      const pStart = normalizeIsoDate(pInfo?.inicio);
      const pEnd = normalizeIsoDate(pInfo?.fin);
      const gs = (typeof state !== 'undefined' && state) ? state : (window.state || {});

      const noClassDates = new Set();
      const validDayMeta = new Map(); // isoDate -> { isWeekend, noClass, isOutsideCycle }
      const byStudent = {}; // studentId -> { [isoDate]: 'A'|'F'|'R'|'J' }
      const effectiveDates = new Set();
      let hasAnySource = false;

      const todayJ=getTodayCancunDate();
      const isDateInRange = (iso) => {
        if (!iso || iso>todayJ || iso<'2026-08-31' || iso>'2027-07-09') return false;
        if (pStart && iso < pStart) return false;
        if (pEnd && iso > pEnd) return false;
        return true;
      };

      const isWeekendIso = (iso) => {
        const parts = String(iso || '').split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return false;
        const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
        const dow = d.getUTCDay();
        return dow === 0 || dow === 6;
      };

      const ingestDayList = (daysArr) => {
        if (!Array.isArray(daysArr)) return;
        hasAnySource = true;
        daysArr.forEach(d => {
          const iso = normalizeIsoDate(d?.date || d?.fecha);
          if (!iso || !isDateInRange(iso)) return;
          const isNo = Boolean(d?.noClass || d?.isNoClass || d?.sinClases || d?.inhabil);
          const isWk = Boolean(d?.isWeekend);
          const isOut = Boolean(d?.isOutsideCycle);
          validDayMeta.set(iso, { isWeekend: isWk, noClass: isNo, isOutsideCycle: isOut });
          if (isNo || isWk || isOut) noClassDates.add(iso);
        });
      };

      const ingestRecord = (studentId, rawDate, rawStatus) => {
        const iso = normalizeIsoDate(rawDate);
        if (!iso || !isDateInRange(iso)) return;
        const st = String(rawStatus || '').trim().toUpperCase();
        if (!['A', 'F', 'R', 'J'].includes(st)) return;
        const meta = validDayMeta.get(iso);
        if (meta) {
          if (meta.noClass || meta.isWeekend || meta.isOutsideCycle) return;
        } else if (noClassDates.has(iso) || isWeekendIso(iso)) {
          return;
        }
        const sId = String(studentId);
        if (!byStudent[sId]) byStudent[sId] = {};
        byStudent[sId][iso] = st;
        effectiveDates.add(iso);
      };

      // 1. Fuentes mensuales en caché (getMonthAttendanceGrid) y state.attendanceMonthlyGrids
      const months = getTrimesterMonthKeys(t);
      const grids = [];
      months.forEach(mk => {
        if (evalState.attendanceMonthlyCache?.[mk]) grids.push(evalState.attendanceMonthlyCache[mk]);
        else if (gs.attendanceMonthlyGrids?.[mk]) grids.push(gs.attendanceMonthlyGrids[mk]);
      });

      // También respetar días inhábiles explícitos si vienen en state.attendance
      const rawNoClass = gs.attendance?.noClassDates || gs.attendance?.diasSinClases || gs.noClassDates;
      if (Array.isArray(rawNoClass)) {
        rawNoClass.forEach(d => {
          const iso = normalizeIsoDate(typeof d === 'string' ? d : (d?.date || d?.fecha));
          if (iso) noClassDates.add(iso);
        });
      }

      grids.forEach(grid => {
        ingestDayList(grid.days);
      });
      grids.forEach(grid => {
        if (grid.records && typeof grid.records === 'object' && !Array.isArray(grid.records)) {
          hasAnySource = true;
          Object.entries(grid.records).forEach(([sId, dateMap]) => {
            if (!dateMap || typeof dateMap !== 'object') return;
            Object.entries(dateMap).forEach(([iso, rec]) => {
              const status = (rec && typeof rec === 'object') ? rec.status : rec;
              ingestRecord(sId, iso, status);
            });
          });
        }
      });

      // 2. Fuentes directas en state.attendance / state.attendanceRecords (compatibilidad y pruebas sintéticas)
      const directDays = gs.attendance?.days;
      if (Array.isArray(directDays)) ingestDayList(directDays);

      const directRecords = gs.attendanceRecords || gs.attendance?.records;
      if (Array.isArray(directRecords)) {
        hasAnySource = true;
        directRecords.forEach(r => {
          if (!r) return;
          if (r.noClass || r.isNoClass || r.sinClases) {
            const iso = normalizeIsoDate(r.date || r.fecha);
            if (iso) noClassDates.add(iso);
            return;
          }
          ingestRecord(r.studentId || r.alumnoId, r.date || r.fecha, r.status || r.estado);
        });
      } else if (directRecords && typeof directRecords === 'object') {
        hasAnySource = true;
        Object.entries(directRecords).forEach(([sId, dateMap]) => {
          if (!dateMap || typeof dateMap !== 'object') return;
          Object.entries(dateMap).forEach(([iso, rec]) => {
            const status = (rec && typeof rec === 'object') ? rec.status : rec;
            ingestRecord(sId, iso, status);
          });
        });
      }

      // Depurar cualquier registro cuya fecha resultara marcada posteriormente como día sin clases
      if (noClassDates.size > 0) {
        Object.keys(byStudent).forEach(sId => {
          Object.keys(byStudent[sId]).forEach(iso => {
            if (noClassDates.has(iso)) delete byStudent[sId][iso];
          });
        });
        noClassDates.forEach(iso => effectiveDates.delete(iso));
      }

      return { effectiveDates, byStudent, noClassDates, hasAnySource };
    },

    /**
     * TÍTULO: Estadísticas individuales de asistencia y puntualidad del trimestre
     * NOMBRE TÉCNICO: calculateStudentAttendanceStats
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE: Contabiliza A, R, F, J del alumno en días efectivos del trimestre (sin inventar faltas).
     * RESULTADO: @return {{ A:number, F:number, R:number, J:number, attended:number, absent:number, totalDays:number, attendancePct:number|null, punctualityPct:number|null }}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    calculateStudentAttendanceStats(studentId, trimester = evalState.trimester, prebuiltDataset = null) {
      const ds = prebuiltDataset || this.getTrimesterAttendanceDataset(trimester);
      const map = ds.byStudent[String(studentId)] || {};
      const counts = { A: 0, F: 0, R: 0, J: 0 };
      Object.values(map).forEach(st => {
        if (Object.prototype.hasOwnProperty.call(counts, st)) counts[st]++;
      });
      const attended = counts.A + counts.R;
      const absent = counts.F + counts.J;
      const totalDays = attended + absent;
      return {
        ...counts,
        attended,
        absent,
        totalDays,
        attendancePct: totalDays > 0 ? (attended / totalDays) * 100 : null,
        punctualityPct: attended > 0 ? (counts.A / attended) * 100 : null
      };
    },

    /**
     * TÍTULO: Estadísticas grupales de asistencia y puntualidad del trimestre
     * NOMBRE TÉCNICO: calculateGroupAttendanceStats
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE: Agrega asistencias (A+R), inasistencias (F+J), retardos (R), justificadas (J) y días
     *   efectivos de clases del grupo autorizado en el trimestre seleccionado.
     * RESULTADO: @return {Object}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    calculateGroupAttendanceStats(trimester = evalState.trimester) {
      const ds = this.getTrimesterAttendanceDataset(trimester);
      const students = getStudentsList() || [];
      let totalA = 0;
      let totalF = 0;
      let totalR = 0;
      let totalJ = 0;
      const activeIds = new Set(students.map(s => String(s.id)));

      const idsToCount = activeIds.size > 0 ? Array.from(activeIds) : Object.keys(ds.byStudent);
      idsToCount.forEach(sId => {
        const st = this.calculateStudentAttendanceStats(sId, trimester, ds);
        totalA += st.A;
        totalF += st.F;
        totalR += st.R;
        totalJ += st.J;
      });

      const totalAttended = totalA + totalR;
      const totalAbsent = totalF + totalJ;
      const totalRecords = totalAttended + totalAbsent;
      return {
        effectiveDaysCount: ds.effectiveDates.size,
        noClassExcludedCount: ds.noClassDates.size,
        totalA,
        totalF,
        totalR,
        totalJ,
        totalAttended,
        totalAbsent,
        totalRecords,
        attendancePct: totalRecords > 0 ? (totalAttended / totalRecords) * 100 : null,
        punctualityPct: totalAttended > 0 ? (totalA / totalAttended) * 100 : null,
        hasData: totalRecords > 0
      };
    },

    /**
     * TÍTULO: Cálculo del criterio ponderable de Asistencia basado en Pase de lista
     * NOMBRE TÉCNICO: calculateAttendanceCriterion
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE:
     *   Aplica la regla vigente de Carpeta Académica (AttendanceLegacy.gs.txt: asistencias = A + R,
     *   total = A + R + F + J) para calcular el porcentaje de asistencia y su equivalente en escala 0-10.
     *   Cuando no existen registros en el trimestre devuelve SIN_INFORMACION sin convertir en cero.
     * RESULTADO: @return {{ status: string, score: number|null, normalized10: number|null, stats: Object }}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    calculateAttendanceCriterion(studentId, trimester = evalState.trimester, prebuiltDataset = null) {
      const stats = this.calculateStudentAttendanceStats(studentId, trimester, prebuiltDataset);
      if (stats.totalDays === 0) {
        return { status: 'SIN_INFORMACION', score: null, normalized10: null, stats };
      }
      const score = stats.attendancePct;
      const normalized10 = score / 10;
      return {
        status: normalized10 === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
        score,
        normalized10,
        stats
      };
    },

    /**
     * TÍTULO: Cálculo del criterio ponderable de Puntualidad basado en Pase de lista
     * NOMBRE TÉCNICO: calculatePunctualityCriterion
     * FECHA DE CREACIÓN: 05/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     * QUÉ HACE:
     *   Calcula la proporción de asistencias puntuales (A) sobre días asistidos (A + R) en el periodo,
     *   normalizada a escala 0-10. Si el alumno no tiene días asistidos registrados devuelve SIN_INFORMACION.
     * RESULTADO: @return {{ status: string, score: number|null, normalized10: number|null, stats: Object }}
     * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
     */
    calculatePunctualityCriterion(studentId, trimester = evalState.trimester, prebuiltDataset = null) {
      const stats = this.calculateStudentAttendanceStats(studentId, trimester, prebuiltDataset);
      if (stats.attended === 0) {
        return { status: 'SIN_INFORMACION', score: null, normalized10: null, stats };
      }
      const score = stats.punctualityPct;
      const normalized10 = score / 10;
      return {
        status: normalized10 === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
        score,
        normalized10,
        stats
      };
    },

    /**
     * TÍTULO: Cálculo ponderado de calificación por Campo Formativo en las 3 modalidades
     * NOMBRE TÉCNICO: calculateSubjectGrade
     * FECHA DE CREACIÓN: 27/11/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Calcula para cada rubro activo el porcentaje obtenido ((calif / 10) × ponderación) y su
     *   aportación a la calificación final (calif × (ponderación / 100)) sin redondeos intermedios.
     *   Distingue Cero registrado (0.00), Pendiente (sin evaluar, jamás convertido en cero ni
     *   redistribuido) y No aplica (ponderación 0% o excluido). Soporta Asistida, Manual (por rubro
     *   o calificación directa heredada) y Mixta.
     *
     * PARÁMETROS:
     *   @param {Object} params studentId, subject, percentages, criteriaResults, mode, manualGrade, manualRubrics, manualAdjustment.
     * RESULTADO: @return {Object} Resultado completo con breakdown, totales, banderas de pendientes y canAuthorize.
     * HISTORIAL DE MODIFICACIONES:
     *   - 27/11/2026: Creación inicial.
     *   - 05/12/2026 (Modificación funcional — Etapa 7B Mejora de Cálculo Ponderado):
     *     * Conversión exacta sin redondeos intermedios (percentObtained y contribution).
     *     * Soporte de captura manual por rubro ('manualRubrics') en Manual y Mixta.
     *     * Bloqueo estricto de autorización ('canAuthorize: false') cuando existan rubros obligatorios pendientes.
     *     * Registro explícito de 'evaluatedWeightPct', 'totalPercentObtained' y 'pendingCriteria'.
     */
    calculateSubjectGrade({ studentId, subject, percentages, criteriaResults, mode = 'mixta', manualGrade = null, manualRubrics = null, manualAdjustment = null }) {
      const normalizedMode = (mode === 'manual' || mode === 'asistida' || mode === 'mixta') ? mode : 'mixta';
      const pctVal = this.validatePercentages(percentages);
      const allCriteriaKeys = ['tareas', 'actividades', 'examen', 'conducta', 'participacion', 'asistencia', 'puntualidad'];
      const rubricsMap = (manualRubrics && typeof manualRubrics === 'object') ? manualRubrics : {};
      const hasAnyManualRubric = Object.values(rubricsMap).some(v => v !== null && v !== undefined && v !== '' && !isNaN(Number(v)));

      // Compatibilidad con borradores previos en modo manual directo sin desglose por rubro
      if (normalizedMode === 'manual' && !hasAnyManualRubric && manualGrade !== null && manualGrade !== undefined && manualGrade !== '') {
        const mg = Number(manualGrade);
        if (!isNaN(mg) && isFinite(mg) && mg >= 0 && mg <= 10) {
          const breakdownLegacy = {};
          for (const crit of allCriteriaKeys) {
            const w = Number(percentages?.[crit]) || 0;
            breakdownLegacy[crit] = {
              weightPct: w,
              grade10: null,
              percentObtained: null,
              contribution: null,
              status: w === 0 ? 'NO_APLICA' : 'MANUAL_DIRECTA',
              origin: w === 0 ? 'no_aplica' : 'manual',
              originLabel: w === 0 ? 'No aplica (0%)' : 'Captura manual directa',
              result: { status: w === 0 ? 'NO_APLICA' : 'VALIDO', score: null, normalized10: null }
            };
          }
          const hasAdj = manualAdjustment && manualAdjustment.adjustedGrade !== undefined && manualAdjustment.adjustedGrade !== null && !isNaN(Number(manualAdjustment.adjustedGrade));
          const exactMg = this.cleanExactNumber(mg);
          const candidateExact = hasAdj ? this.cleanExactNumber(manualAdjustment.adjustedGrade) : exactMg;
          const suggestedOfficial = this.convertExactToOfficialGrade(candidateExact);
          return {
            mode: 'manual',
            subject,
            studentId,
            originalCalculated: exactMg,
            calculatedGrade: exactMg,
            partialContribution: null,
            partialPercentObtained: null,
            totalPercentObtained: this.cleanExactNumber(exactMg * 10),
            evaluatedWeightPct: 100,
            suggestedOfficialGrade: suggestedOfficial,
            finalGrade: candidateExact,
            displayGrade: this.formatGrade(candidateExact),
            isAdjusted: hasAdj,
            manualAdjustment: hasAdj ? manualAdjustment : null,
            status: 'VALIDO_MANUAL',
            isComplete: true,
            canAuthorize: true,
            hasPending: false,
            hasMissingInfo: false,
            isPartial: false,
            pendingCriteria: [],
            breakdown: breakdownLegacy
          };
        }
      }

      if (!pctVal.isValid) {
        return {
          mode: normalizedMode,
          subject,
          studentId,
          originalCalculated: null,
          calculatedGrade: null,
          partialContribution: null,
          partialPercentObtained: null,
          totalPercentObtained: null,
          evaluatedWeightPct: 0,
          suggestedOfficialGrade: null,
          finalGrade: null,
          displayGrade: '—',
          isAdjusted: false,
          manualAdjustment: null,
          status: 'ERROR_CONFIGURACION',
          isComplete: false,
          canAuthorize: false,
          hasPending: true,
          hasMissingInfo: true,
          isPartial: false,
          pendingCriteria: [],
          error: `Los porcentajes no suman 100% (Suma actual: ${pctVal.sum}%)`,
          breakdown: {}
        };
      }

      let totalContribution = 0;
      let totalPercentObtained = 0;
      let evaluatedWeightPct = 0;
      let hasPending = false;
      let hasMissingInfo = false;
      let hasWeightError = false;
      const pendingCriteria = [];
      const breakdown = {};
      const critNameMap = {};
      CRITERIOS_CATALOGO.forEach(c => { critNameMap[c.id] = c.nombre; });

      for (const crit of allCriteriaKeys) {
        const weightPct = Number(percentages[crit]) || 0;
        const autoRes = (criteriaResults && criteriaResults[crit])
          ? criteriaResults[crit]
          : { status: 'SIN_INFORMACION', score: null, normalized10: null };

        if (weightPct <= 0) {
          breakdown[crit] = {
            weightPct: 0,
            grade10: null,
            percentObtained: null,
            contribution: null,
            status: 'NO_APLICA',
            origin: 'no_aplica',
            originLabel: 'No aplica (0%)',
            result: { status: 'NO_APLICA', score: null, normalized10: null },
            originalAutoResult: autoRes
          };
          continue;
        }

        // Resolver valor efectivo según modalidad (sin modificar registros originales)
        const rawManualVal = rubricsMap[crit];
        const hasManualOverride = rawManualVal !== undefined && rawManualVal !== null && rawManualVal !== '' && !isNaN(Number(rawManualVal)) && Number(rawManualVal) >= 0 && Number(rawManualVal) <= 10;

        let effectiveRes = autoRes;
        let origin = crit === 'examen' ? 'examen_capturado' : 'registro_original';
        let originLabel = crit === 'examen' ? 'Examen capturado' : 'Registro original';

        if (normalizedMode === 'manual') {
          if (hasManualOverride) {
            const mNum = Number(rawManualVal);
            effectiveRes = {
              status: mNum === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
              score: mNum * 10,
              normalized10: mNum,
              hasPending: false
            };
            origin = 'manual';
            originLabel = 'Captura manual';
          } else if (crit === 'examen' && (autoRes.status === 'VALIDO' || autoRes.status === 'CERO_REGISTRADO')) {
            effectiveRes = autoRes;
            origin = 'manual';
            originLabel = 'Captura manual';
          } else {
            effectiveRes = { status: 'PENDIENTE', score: null, normalized10: null, hasPending: true };
            origin = 'manual';
            originLabel = 'Pendiente de captura manual';
          }
        } else if (normalizedMode === 'mixta') {
          if (hasManualOverride) {
            const mNum = Number(rawManualVal);
            effectiveRes = {
              status: mNum === 0 ? 'CERO_REGISTRADO' : 'VALIDO',
              score: mNum * 10,
              normalized10: mNum,
              hasPending: false
            };
            origin = 'mixta_manual';
            originLabel = crit === 'examen' ? 'Examen capturado' : 'Captura docente (Mixta)';
          }
        }
        // En modalidad 'asistida' siempre se utiliza autoRes (registro original + examen capturado)

        if (effectiveRes.status === 'ERROR_PONDERACION' || effectiveRes.hasInvalidWeight) {
          hasWeightError = true;
        }

        const critHasPendingSubitems = Boolean(effectiveRes.hasPending || effectiveRes.status === 'PENDIENTE');
        if (critHasPendingSubitems) {
          hasPending = true;
        }

        if (effectiveRes.status === 'VALIDO' || effectiveRes.status === 'CERO_REGISTRADO') {
          const grade10 = (effectiveRes.normalized10 !== undefined && effectiveRes.normalized10 !== null && !isNaN(Number(effectiveRes.normalized10)))
            ? Number(effectiveRes.normalized10)
            : Number(effectiveRes.score) / 10;

          const metrics = this.computeCriterionMetrics(grade10, weightPct);
          breakdown[crit] = {
            weightPct,
            grade10: metrics.grade10,
            percentObtained: metrics.percentObtained,
            contribution: metrics.contribution,
            status: effectiveRes.status,
            hasPendingSubitems: Boolean(effectiveRes.hasPending),
            origin,
            originLabel,
            result: effectiveRes,
            originalAutoResult: autoRes,
            isManualOverride: (normalizedMode === 'mixta' && hasManualOverride) || (normalizedMode === 'manual' && hasManualOverride)
          };

          if (metrics.contribution !== null) {
            totalContribution += metrics.contribution;
            totalPercentObtained += metrics.percentObtained;
            evaluatedWeightPct += weightPct;
          }

          if (effectiveRes.hasPending) {
            pendingCriteria.push({
              id: crit,
              nombre: critNameMap[crit] || crit,
              weightPct,
              status: 'ACTIVIDADES_PENDIENTES'
            });
          }
        } else {
          // Criterio pendiente o sin información: JAMÁS convertir a cero ni redistribuir ponderación
          hasMissingInfo = true;
          hasPending = true;
          pendingCriteria.push({
            id: crit,
            nombre: critNameMap[crit] || crit,
            weightPct,
            status: effectiveRes.status || 'SIN_INFORMACION'
          });
          breakdown[crit] = {
            weightPct,
            grade10: null,
            percentObtained: null,
            contribution: null,
            status: effectiveRes.status || 'SIN_INFORMACION',
            hasPendingSubitems: false,
            origin,
            originLabel,
            result: effectiveRes,
            originalAutoResult: autoRes,
            isManualOverride: false
          };
        }
      }

      const hasAnyValid = evaluatedWeightPct > 0;
      const exactTotalContribution = hasAnyValid ? this.cleanExactNumber(totalContribution) : null;
      const exactTotalPercent = hasAnyValid ? this.cleanExactNumber(totalPercentObtained) : null;
      const isComplete = !hasWeightError && !hasMissingInfo && !hasPending && hasAnyValid && Math.abs(evaluatedWeightPct - 100) < this.TOLERANCIA_DECIMAL;

      // Corrección de resultados parciales (Sección 3):
      // Cuando falta evaluar algún rubro obligatorio, NO se presenta el acumulado parcial como calificación definitiva.
      const calculatedGrade = isComplete ? exactTotalContribution : null;
      const partialContribution = (!isComplete && hasAnyValid) ? exactTotalContribution : null;
      const partialPercentObtained = (!isComplete && hasAnyValid) ? exactTotalPercent : null;

      let isAdjusted = false;
      let adjustedExact = null;
      if (manualAdjustment && manualAdjustment.adjustedGrade !== undefined && manualAdjustment.adjustedGrade !== null && manualAdjustment.adjustedGrade !== '') {
        const adj = Number(manualAdjustment.adjustedGrade);
        if (!isNaN(adj) && isFinite(adj) && adj >= 0 && adj <= 10) {
          adjustedExact = this.cleanExactNumber(adj);
          isAdjusted = true;
        }
      }

      // La conversión a calificación oficial solamente aplica cuando TODOS los rubros obligatorios están completos
      const candidateExact = isComplete ? (isAdjusted ? adjustedExact : calculatedGrade) : null;
      const suggestedOfficialGrade = isComplete ? this.convertExactToOfficialGrade(candidateExact) : null;
      const finalGrade = candidateExact;

      let status = 'INCOMPLETO';
      if (hasWeightError) {
        status = 'ERROR_PONDERACION';
      } else if (isComplete) {
        status = normalizedMode === 'manual' ? 'VALIDO_MANUAL' : 'COMPLETO';
      } else if (hasPending) {
        status = 'PRELIMINAR_CON_PENDIENTES';
      }

      // Impedir autorización definitiva cuando existan criterios obligatorios pendientes de resolver
      const canAuthorize = Boolean(isComplete && !hasWeightError && pendingCriteria.length === 0 && suggestedOfficialGrade !== null);

      return {
        mode: normalizedMode,
        subject,
        studentId,
        originalCalculated: calculatedGrade,
        calculatedGrade,
        partialContribution,
        partialPercentObtained,
        totalPercentObtained: exactTotalPercent,
        evaluatedWeightPct,
        isPartial: hasAnyValid && !isComplete,
        suggestedOfficialGrade,
        candidateExactGrade: candidateExact,
        finalGrade,
        displayGrade: isComplete ? this.formatGrade(finalGrade) : 'Pendiente',
        isAdjusted,
        manualAdjustment: isAdjusted ? Object.assign({}, manualAdjustment, { adjustedGrade: adjustedExact }) : null,
        status,
        isComplete,
        canAuthorize,
        hasPending,
        hasMissingInfo,
        pendingCriteria,
        breakdown
      };
    },

    /**
     * Cálculo del Promedio General Trimestral (4 campos formativos)
     */
    calculateTrimesterAverage(subjectGrades) {
      const REQUIRED_FIELDS = [
        'Lenguajes',
        'Saberes y Pensamiento Científico',
        'Ética, Naturaleza y Sociedades',
        'De lo Humano y lo Comunitario'
      ];

      let sum = 0;
      let completeCount = 0;
      const missing = [];

      for (const field of REQUIRED_FIELDS) {
        const g = subjectGrades?.[field];
        if (g && (g.status === 'COMPLETO' || g.status === 'VALIDO_MANUAL' || g.isAuthorized) && g.finalGrade !== null && !isNaN(g.finalGrade)) {
          sum += g.finalGrade;
          completeCount++;
        } else {
          missing.push(field);
        }
      }

      if (completeCount < 4) {
        return {
          isComplete: false,
          average: null,
          displayAverage: '—',
          completedCount: completeCount,
          missingFields: missing,
          reason: 'Faltan calificaciones definitivas en uno o más campos formativos'
        };
      }

      const avg = sum / 4;
      return {
        isComplete: true,
        average: avg,
        displayAverage: this.formatGrade(avg),
        completedCount: 4,
        missingFields: []
      };
    },

    /**
     * Cálculo del Promedio Anual (3 trimestres)
     */
    calculateAnnualAverage(trimesterAverages) {
      if (!trimesterAverages || typeof trimesterAverages !== 'object') {
        return { isComplete: false, average: null, displayAverage: '—' };
      }

      const t1 = trimesterAverages[1];
      const t2 = trimesterAverages[2];
      const t3 = trimesterAverages[3];

      const isT1Complete = t1 && t1.isComplete && t1.average !== null;
      const isT2Complete = t2 && t2.isComplete && t2.average !== null;
      const isT3Complete = t3 && t3.isComplete && t3.average !== null;

      if (!isT1Complete || !isT2Complete || !isT3Complete) {
        const pending = [];
        if (!isT1Complete) pending.push('Trimestre 1');
        if (!isT2Complete) pending.push('Trimestre 2');
        if (!isT3Complete) pending.push('Trimestre 3');
        return {
          isComplete: false,
          status: 'Pendiente',
          statusText: 'Pendiente',
          average: null,
          displayAverage: 'Pendiente',
          pendingTrimesters: pending
        };
      }

      const avg = (t1.average + t2.average + t3.average) / 3;
      return {
        isComplete: true,
        status: 'Definitivo',
        statusText: 'Definitivo',
        average: avg,
        displayAverage: this.formatGrade(avg),
        pendingTrimesters: []
      };
    },

    /**
     * Calcula el promedio anual independiente para un campo formativo específico
     */
    calculateFieldAnnualAverage(studentId, fieldName) {
      const sId = String(studentId);
      const t1Eval = calculateStudentFullEvaluation(sId, 1);
      const t2Eval = calculateStudentFullEvaluation(sId, 2);
      const t3Eval = calculateStudentFullEvaluation(sId, 3);

      const t1Grade = t1Eval?.subjects?.[fieldName]?.authorizedGrade ?? t1Eval?.subjects?.[fieldName]?.finalGrade;
      const t2Grade = t2Eval?.subjects?.[fieldName]?.authorizedGrade ?? t2Eval?.subjects?.[fieldName]?.finalGrade;
      const t3Grade = t3Eval?.subjects?.[fieldName]?.authorizedGrade ?? t3Eval?.subjects?.[fieldName]?.finalGrade;

      const isT1 = t1Grade !== null && t1Grade !== undefined && !isNaN(t1Grade);
      const isT2 = t2Grade !== null && t2Grade !== undefined && !isNaN(t2Grade);
      const isT3 = t3Grade !== null && t3Grade !== undefined && !isNaN(t3Grade);

      if (!isT1 || !isT2 || !isT3) {
        return {
          isComplete: false,
          status: 'Pendiente',
          statusText: 'Pendiente',
          average: null,
          displayAverage: 'Pendiente',
          trimesterGrades: {
            1: isT1 ? this.formatGrade(t1Grade) : '—',
            2: isT2 ? this.formatGrade(t2Grade) : '—',
            3: isT3 ? this.formatGrade(t3Grade) : '—'
          }
        };
      }

      const avg = (Number(t1Grade) + Number(t2Grade) + Number(t3Grade)) / 3;
      return {
        isComplete: true,
        status: 'Definitivo',
        statusText: 'Definitivo',
        average: avg,
        displayAverage: this.formatGrade(avg),
        trimesterGrades: {
          1: this.formatGrade(t1Grade),
          2: this.formatGrade(t2Grade),
          3: this.formatGrade(t3Grade)
        }
      };
    }
  };

  /**
   * Genera la clave única de ajuste manual por alumno, trimestre y campo formativo
   */
  function getAdjustmentKey(studentId, subject, trimester = evalState.trimester) {
    const scope = getNormalizedAcademicScope();
    const ciclo = scope.cicloEscolar;
    const grupo = scope.grupo;
    return `${ciclo}_${grupo}_T${trimester}_${studentId}_${subject}`;
  }

  /**
   * Guarda un ajuste manual capturado desde la UI
   */
  function saveManualAdjustmentFromUI() {
    const studentId = evalState.selectedStudentId;
    const subject = evalState.selectedSubject;
    const t = evalState.trimester;
    if (!studentId || !subject) return;

    const gradeInput = document.getElementById('evalManualGradeInput');
    const reasonInput = document.getElementById('evalManualReasonInput');

    const rawGrade = gradeInput?.value;
    if (rawGrade === undefined || rawGrade === null || rawGrade === '') {
      if (typeof toast === 'function') toast('Ingresa una calificación válida entre 0 y 10.');
      return;
    }

    const numGrade = Number(rawGrade);
    if (isNaN(numGrade) || numGrade < 0 || numGrade > 10) {
      if (typeof toast === 'function') toast('La calificación debe ser un número entre 0 y 10.');
      return;
    }

    const key = getAdjustmentKey(studentId, subject, t);
    const existingAdjMatch = findScopedSubjectEntry(evalState.manualAdjustments, studentId, subject, t);
    if (existingAdjMatch.matchedVariant && existingAdjMatch.key !== key) {
      delete evalState.manualAdjustments[existingAdjMatch.key];
    }
    const reasonText = (reasonInput?.value || '').trim() || 'Ajuste docente autorizado';
    evalState.manualAdjustments[key] = {
      adjustedGrade: numGrade,
      reason: reasonText,
      author: 'Docente Titular',
      timestamp: new Date().toISOString(),
      isDirty: true
    };

    const existingCapMatch = findScopedSubjectEntry(evalState.capturaStore, studentId, subject, t);
    if (existingCapMatch.value) {
      applyGradeEditWithReauthCheck(studentId, subject, {
        adjustedGrade: numGrade,
        adjustmentReason: reasonText
      }, t);
    }

    saveManualAdjustmentsStore();
    renderCalculoPreliminar();
    renderCapturaIndividual();
    renderCapturaGrupal();
    renderTrackingPanel();
    if (typeof toast === 'function') {
      toast(`Ajuste manual de ${numGrade.toFixed(2)} guardado en borrador local para ${subject}.`);
    }
  }

  /**
   * Restablece el cálculo automático eliminando el ajuste manual
   */
  function resetManualAdjustmentFromUI() {
    const studentId = evalState.selectedStudentId;
    const subject = evalState.selectedSubject;
    const t = evalState.trimester;
    if (!studentId || !subject) return;

    const existingAdjMatch = findScopedSubjectEntry(evalState.manualAdjustments, studentId, subject, t);
    const existingCapMatch = findScopedSubjectEntry(evalState.capturaStore, studentId, subject, t);
    let changed = false;

    if (existingAdjMatch.value) {
      delete evalState.manualAdjustments[existingAdjMatch.key];
      changed = true;
    }
    if (existingCapMatch.value && (existingCapMatch.value.adjustedGrade !== null && existingCapMatch.value.adjustedGrade !== undefined)) {
      applyGradeEditWithReauthCheck(studentId, subject, {
        adjustedGrade: null,
        adjustmentReason: ''
      }, t);
      changed = true;
    }

    if (changed) {
      saveManualAdjustmentsStore();
      renderCalculoPreliminar();
      renderCapturaIndividual();
      renderCapturaGrupal();
      renderTrackingPanel();
      if (typeof toast === 'function') {
        toast(`Ajuste eliminado. Resultado automático restablecido.`);
      }
    }
  }

  /**
   * Renderiza la vista de Cálculo Preliminar (Etapa 4)
   */
  function renderCalculoPreliminar() {
    const students = getStudentsList();
    if (!students || students.length === 0) return;

    // 1. Selector de Alumnos (ordenados por número oficial de lista)
    const sortedStudents = [...students].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const studentSelect = document.getElementById('evalCalcStudentSelect');

    if (studentSelect) {
      const currentSelected = evalState.selectedStudentId || sortedStudents[0]?.id;
      if (!evalState.selectedStudentId) evalState.selectedStudentId = currentSelected;

      // Solo reconstruir si cambiaron las opciones
      const optionsHtml = sortedStudents.map(s => {
        const num = resolveOfficialListNumber(s);
        const name = escapeHtml(resolveStudentDisplayName(s));
        const isSel = String(s.id) === String(evalState.selectedStudentId);
        return `<option value="${s.id}" ${isSel ? 'selected' : ''}>${num < 10 ? '0' + num : num}. ${name}</option>`;
      }).join('');

      if (studentSelect.innerHTML.trim() !== optionsHtml.trim()) {
        studentSelect.innerHTML = optionsHtml;
      }
    }

    const currentStudent = sortedStudents.find(s => String(s.id) === String(evalState.selectedStudentId)) || sortedStudents[0];
    if (!currentStudent) return;

    // Actualizar metadatos del alumno
    const numOficial = resolveOfficialListNumber(currentStudent);
    const fullName = resolveStudentDisplayName(currentStudent);
    const nameEl = document.getElementById('evalCalcStudentName');
    const metaEl = document.getElementById('evalCalcStudentDetails');
    if (nameEl) nameEl.textContent = `${numOficial < 10 ? '0' + numOficial : numOficial}. ${fullName}`;
    if (metaEl) metaEl.textContent = resolveStudentMetaLabel(currentStudent);

    // 2. Selectores de Materia y Modalidad
    const subjectSelect = document.getElementById('evalCalcSubjectSelect');
    if (subjectSelect && evalState.selectedSubject) {
      subjectSelect.value = evalState.selectedSubject;
    }
    const modeSelect = document.getElementById('evalCalcModeSelect');
    if (modeSelect && evalState.calcMode) {
      modeSelect.value = evalState.calcMode;
    }

    const t = evalState.trimester;
    const cfg = evalState.config;
    const percentages = cfg.porcentajes?.[t] || { tareas: 50, examen: 30, conducta: 10, participacion: 10 };
    const pctVal = EvaluacionEngine.validatePercentages(percentages);

    // 3. Banner de advertencia de porcentajes o pendientes
    const noticeBox = document.getElementById('evalCalcNoticeBox');
    if (noticeBox) {
      if (!pctVal.isValid) {
        noticeBox.style.display = 'flex';
        noticeBox.className = 'eval-calc-notice-banner danger';
        noticeBox.innerHTML = `⚠️ <b>Configuración incompleta:</b> Los porcentajes del Trimestre ${t} suman ${pctVal.sum}%. Deben sumar exactamente 100% para emitir calificaciones definitivas.`;
      } else {
        noticeBox.style.display = 'none';
      }
    }

    // 4. Cálculo unificado (misma fuente de verdad que Captura Individual, Grupal y Resumen)
    const ALL_FIELDS = [
      'Lenguajes',
      'Saberes y Pensamiento Científico',
      'Ética, Naturaleza y Sociedades',
      'De lo Humano y lo Comunitario'
    ];
    const fullEval = calculateStudentFullEvaluation(currentStudent.id, t, {
      overrideMode: evalState.calcMode || null
    });
    const subjectGrades = fullEval.subjects;

    // 5. Renderizar los 4 campos formativos rápidos en #evalFourFieldsSummary
    const fourFieldsContainer = document.getElementById('evalFourFieldsSummary');
    if (fourFieldsContainer) {
      fourFieldsContainer.innerHTML = ALL_FIELDS.map(f => {
        const g = subjectGrades[f];
        const isCurrent = f === evalState.selectedSubject;
        const shortName = f.length > 18 ? f.slice(0, 15) + '…' : f;
        const revFlag = g?.scaleReview?.requiresReview ? ' ⚠️' : '';
        const pillVal = g
          ? (g.isAuthorized
            ? `${g.displayGrade}${revFlag}`
            : (g.isComplete ? `${EvaluacionEngine.formatGrade(g.finalGrade)} → ${g.suggestedOfficialGrade}` : 'Pendiente'))
          : '—';
        return `
          <div class="eval-field-pill-card ${isCurrent ? 'active' : ''}" data-action="eval-select-calc-field" data-field="${f}" title="${escapeHtml(f)}${g?.scaleReview?.requiresReview ? ' — ' + escapeHtml(g.scaleReview.reason) : ''}">
            <span>${shortName}</span>
            <b>${pillVal}</b>
          </div>
        `;
      }).join('');
    }

    // 6. Promedio general del trimestre
    const trimAvgRes = fullEval.trimesterAverage;
    const trimAvgEl = document.getElementById('evalCalcTrimesterAvg');
    if (trimAvgEl) {
      trimAvgEl.textContent = trimAvgRes.isComplete
        ? trimAvgRes.displayAverage
        : (trimAvgRes.displayAverage !== '—' ? `${trimAvgRes.displayAverage} (Preliminar)` : 'Pendiente');
    }

    // 7. Campo Formativo Seleccionado actualmente (diferenciando Exacta, Ajustada, Definitiva Exacta y Oficial 5-10)
    const currentSubject = evalState.selectedSubject || 'Lenguajes';
    const currentSubGrade = subjectGrades[currentSubject];

    const titleEl = document.getElementById('evalCalcSubjectTitle');
    if (titleEl) titleEl.textContent = currentSubject;

    const gradeEl = document.getElementById('evalCalcFinalGrade');
    if (gradeEl) {
      if (!currentSubGrade) {
        gradeEl.textContent = '—';
      } else if (currentSubGrade.isAuthorized) {
        gradeEl.textContent = currentSubGrade.displayGrade;
      } else if (currentSubGrade.isComplete) {
        gradeEl.textContent = `${EvaluacionEngine.formatGrade(currentSubGrade.finalGrade)} → ${currentSubGrade.suggestedOfficialGrade}`;
      } else {
        gradeEl.textContent = 'Pendiente';
      }
    }

    const statusBadge = document.getElementById('evalCalcStatusBadge');
    const adjustedBadge = document.getElementById('evalCalcAdjustedBadge');
    const noteEl = document.getElementById('evalCalcOriginalNote');

    if (currentSubGrade) {
      if (statusBadge) {
        if (currentSubGrade.isAuthorized && currentSubGrade.scaleReview?.requiresReview) {
          statusBadge.className = 'eval-status-pill status-review';
          statusBadge.textContent = '⚠️ Autorizada · Requiere revisión';
        } else if (currentSubGrade.isAuthorized) {
          statusBadge.className = 'eval-status-pill status-completed';
          statusBadge.textContent = `✓ Oficial autorizada (${currentSubGrade.displayGrade})`;
        } else if (currentSubGrade.fieldData?.needsReauthorization) {
          statusBadge.className = 'eval-status-pill status-review';
          statusBadge.textContent = 'Requiere nueva autorización';
        } else if (currentSubGrade.isComplete) {
          statusBadge.className = 'eval-status-pill status-completed';
          statusBadge.textContent = `Completa · Oficial sugerida: ${currentSubGrade.suggestedOfficialGrade}`;
        } else if (currentSubGrade.isPartial) {
          statusBadge.className = 'eval-status-pill status-review';
          statusBadge.textContent = `Pendiente (${currentSubGrade.evaluatedWeightPct || 0}% evaluado · ${EvaluacionEngine.formatGrade(currentSubGrade.partialContribution)} pts parciales)`;
        } else {
          statusBadge.className = 'eval-status-pill status-pending';
          statusBadge.textContent = 'Pendiente';
        }
      }

      if (adjustedBadge && noteEl) {
        const calcLabel = currentSubGrade.isComplete
          ? EvaluacionEngine.formatGrade(currentSubGrade.calculatedGrade)
          : (currentSubGrade.isPartial ? `Pendiente (acumulado parcial: ${EvaluacionEngine.formatGrade(currentSubGrade.partialContribution)} pts / ${currentSubGrade.evaluatedWeightPct}%)` : 'Pendiente');
        const adjLabel = currentSubGrade.isAdjusted ? EvaluacionEngine.formatGrade(currentSubGrade.manualAdjustment?.adjustedGrade) : 'Sin ajuste';
        const exactAuthLabel = currentSubGrade.isAuthorized ? EvaluacionEngine.formatGrade(currentSubGrade.exactAuthorizedGrade) : 'Pendiente';
        const offLabel = currentSubGrade.isAuthorized
          ? currentSubGrade.displayGrade
          : (currentSubGrade.suggestedOfficialGrade !== null ? `Sugerida: ${currentSubGrade.suggestedOfficialGrade}` : 'Pendiente');
        const parts = [
          `Calculada exacta: ${calcLabel}`,
          `Ajustada docente: ${adjLabel}`,
          `Definitiva exacta: ${exactAuthLabel}`,
          `Definitiva oficial (5–10): ${offLabel}`
        ];
        if (currentSubGrade.scaleReview?.requiresReview) {
          parts.push(`⚠️ ${currentSubGrade.scaleReview.reason}`);
        } else if (currentSubGrade.pendingCriteria && currentSubGrade.pendingCriteria.length > 0) {
          const pendNames = currentSubGrade.pendingCriteria.map(p => `${p.nombre} (${p.weightPct}%)`).join(', ');
          parts.push(`Pendientes obligatorios: ${pendNames}`);
        }
        adjustedBadge.style.display = currentSubGrade.isAdjusted ? 'inline-block' : 'none';
        noteEl.textContent = parts.join(' · ');
      }

      // Cargar en inputs de ajuste manual
      const gradeInput = document.getElementById('evalManualGradeInput');
      const reasonInput = document.getElementById('evalManualReasonInput');
      if (gradeInput) {
        gradeInput.value = currentSubGrade.isAdjusted ? currentSubGrade.manualAdjustment.adjustedGrade : '';
      }
      if (reasonInput) {
        reasonInput.value = currentSubGrade.manualAdjustment?.reason || '';
      }
    }

    // 8. Tabla de desglose ponderado de 5 columnas + origen/estado + fila Total / Acumulado parcial
    const tbody = document.getElementById('evalBreakdownTableBody');
    if (tbody && currentSubGrade && currentSubGrade.breakdown) {
      const parentTable = tbody.closest('table');
      if (parentTable) {
        const thead = parentTable.querySelector('thead');
        if (thead) {
          thead.innerHTML = `
            <tr>
              <th>Rubro</th>
              <th style="text-align: center;">Ponderación</th>
              <th style="text-align: center;">Calificación obtenida</th>
              <th style="text-align: center;">Porcentaje obtenido</th>
              <th style="text-align: center;">Aportación</th>
              <th>Origen / Estado</th>
            </tr>
          `;
        }
      }
      tbody.innerHTML = renderWeightedBreakdownRowsHtml(currentSubGrade, percentages, {
        interactive: false,
        showZeroWeight: true
      });
    }

    // 9. Renderizar trayectoria trimestral y promedio anual en #evalAnnualCardsRow
    const annualCardsRow = document.getElementById('evalAnnualCardsRow');
    if (annualCardsRow) {
      const trimAvgMap = {
        1: { isComplete: true, average: trimAvgRes.isComplete ? trimAvgRes.average : null },
        2: { isComplete: false, average: null },
        3: { isComplete: false, average: null }
      };

      const annRes = EvaluacionEngine.calculateAnnualAverage(trimAvgMap);

      annualCardsRow.innerHTML = `
        <div class="eval-annual-card">
          <span>Trimestre 1</span>
          <b>${trimAvgRes.isComplete ? trimAvgRes.displayAverage : '—'}</b>
          <span class="muted">${t === 1 ? 'Periodo actual' : 'Finalizado'}</span>
        </div>
        <div class="eval-annual-card">
          <span>Trimestre 2</span>
          <b>—</b>
          <span class="muted">Pendiente</span>
        </div>
        <div class="eval-annual-card">
          <span>Trimestre 3</span>
          <b>—</b>
          <span class="muted">Pendiente</span>
        </div>
        <div class="eval-annual-card summary">
          <span>Promedio general anual</span>
          <b>${annRes.isComplete ? annRes.displayAverage : '—'}</b>
          <span class="muted">${annRes.isComplete ? 'Definitivo' : 'Requiere 3 trimestres'}</span>
        </div>
      `;
    }
  }

  // ==========================================================================
  // ETAPA 5: MODALIDADES DE CAPTURA INDIVIDUAL Y GRUPAL
  // ==========================================================================

  const EVAL_FIELDS = [
    'Lenguajes',
    'Saberes y Pensamiento Científico',
    'Ética, Naturaleza y Sociedades',
    'De lo Humano y lo Comunitario'
  ];

  /**
   * Obtiene la clave de identificación única para la captura de un alumno y materia
   */
  function getCapturaItemKey(studentId, subject, trimester = evalState.trimester) {
    const scope = getNormalizedAcademicScope();
    const ciclo = scope.cicloEscolar;
    const grupo = scope.grupo;
    return `${ciclo}_${grupo}_T${trimester}_${studentId}_${subject}`;
  }

  /**
   * TÍTULO: Recuperación de datos de captura y ajuste manual por alumno y campo formativo
   * NOMBRE TÉCNICO: getStudentFieldData
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Combina los datos de captura (examen, calificación manual, autorización) y los ajustes
   *   manuales del alumno para el campo formativo y trimestre solicitados, usando búsqueda
   *   canónica segura en memoria sin sobrescribir ni inventar valores.
   *
   * PARÁMETROS:
   *   @param {string} studentId Identificador del alumno.
   *   @param {string} subject Campo formativo.
   *   @param {number} [trimester] Trimestre (por defecto evalState.trimester).
   * RESULTADO: @return {Object} Estructura normalizada de captura del campo formativo.
   * DEPENDENCIAS: syncSessionState, findScopedSubjectEntry, isValidEvalGradeValue.
   * HISTORIAL DE MODIFICACIONES:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Recuperación de Borradores): Uso de
   *     findScopedSubjectEntry para recuperar claves con variantes tipográficas del mismo ámbito
   *     y corrección de precedencia para que adjustedGrade=null en captura no oculte un ajuste manual válido.
   */
  function getStudentFieldData(studentId, subject, trimester = evalState.trimester) {
    syncSessionState();
    const capMatch = findScopedSubjectEntry(evalState.capturaStore, studentId, subject, trimester);
    const stored = capMatch.value;
    const adjMatch = findScopedSubjectEntry(evalState.manualAdjustments, studentId, subject, trimester);
    const adj = adjMatch.value;

    const merged = Object.assign({
      mode: 'mixta',
      manualExam: null,
      manualGrade: null,
      manualRubrics: {},
      adjustedGrade: null,
      adjustmentReason: '',
      exactAuthorizedGrade: null,
      authorizedGrade: null,
      officialGrade: null,
      isAuthorized: false,
      authorizedAt: null,
      authorizedBy: null,
      needsReauthorization: false,
      previousAuthorizedGrade: null,
      previousExactAuthorizedGrade: null
    }, stored || {});

    merged.manualRubrics = (merged.manualRubrics && typeof merged.manualRubrics === 'object')
      ? Object.assign({}, merged.manualRubrics)
      : {};

    if (!isValidEvalGradeValue(merged.adjustedGrade) && adj && isValidEvalGradeValue(adj.adjustedGrade)) {
      merged.adjustedGrade = EvaluacionEngine.cleanExactNumber(adj.adjustedGrade);
      if (!merged.adjustmentReason && adj.reason) {
        merged.adjustmentReason = String(adj.reason);
      }
    }

    // Compatibilidad con registros autorizados previos que solo tenían authorizedGrade
    if (merged.isAuthorized === true && !isValidEvalGradeValue(merged.exactAuthorizedGrade) && isValidEvalGradeValue(merged.authorizedGrade)) {
      merged.exactAuthorizedGrade = EvaluacionEngine.cleanExactNumber(merged.authorizedGrade);
    }
    if (merged.isAuthorized === true && !isValidEvalGradeValue(merged.officialGrade) && isValidEvalGradeValue(merged.authorizedGrade)) {
      merged.officialGrade = Number(merged.authorizedGrade);
    }

    return merged;
  }

  function applyGradeEditWithReauthCheck(studentId, subject, patch, trimester = evalState.trimester) {
    const existing = getStudentFieldData(studentId, subject, trimester);
    const wasAuthorized = existing.isAuthorized === true;
    const finalPatch = Object.assign({}, patch);
    if (wasAuthorized) {
      finalPatch.previousAuthorizedGrade = existing.authorizedGrade;
      finalPatch.previousExactAuthorizedGrade = existing.exactAuthorizedGrade;
      finalPatch.isAuthorized = false;
      finalPatch.authorizedGrade = null;
      finalPatch.officialGrade = null;
      finalPatch.exactAuthorizedGrade = null;
      finalPatch.needsReauthorization = true;
    }
    setStudentFieldData(studentId, subject, finalPatch, trimester);
    if (wasAuthorized && typeof toast === 'function') {
      toast(`Se modificó ${subject} (antes autorizada en ${EvaluacionEngine.formatGrade(existing.authorizedGrade)}). Requiere nueva autorización docente.`);
    }
    return wasAuthorized;
  }

  /**
   * TÍTULO: Guardado en borrador local de datos de captura por alumno y campo formativo
   * NOMBRE TÉCNICO: setStudentFieldData
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Actualiza la captura del alumno en evalState.capturaStore bajo la clave canónica vigente,
   *   conservando todos los campos previos y persistiendo el borrador local.
   *
   * PARÁMETROS:
   *   @param {string} studentId Identificador del alumno.
   *   @param {string} subject Campo formativo.
   *   @param {Object} data Campos a actualizar.
   *   @param {number} [trimester] Trimestre.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: syncSessionState, getCapturaItemKey, findScopedSubjectEntry, getStudentFieldData, saveCapturaStore.
   * HISTORIAL DE MODIFICACIONES:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Recuperación de Borradores): Unificación
   *     limpia en memoria si el registro previo residía bajo una variante equivalente de clave.
   */
  function setStudentFieldData(studentId, subject, data, trimester = evalState.trimester) {
    syncSessionState();
    const key = getCapturaItemKey(studentId, subject, trimester);
    evalState.capturaStore = evalState.capturaStore || {};
    const existingMatch = findScopedSubjectEntry(evalState.capturaStore, studentId, subject, trimester);
    const existing = getStudentFieldData(studentId, subject, trimester);
    const dirtyFlag = (data && data.isDirty === false) ? false : true;
    if (existingMatch.matchedVariant && existingMatch.key !== key) {
      delete evalState.capturaStore[existingMatch.key];
    }
    evalState.capturaStore[key] = Object.assign({}, existing, data, { isDirty: dirtyFlag });
    saveCapturaStore();
    if (dirtyFlag) markUnsavedCaptura();
  }

  /**
   * TÍTULO: Generación de filas HTML del desglose ponderado por rubro (5 columnas + origen/estado)
   * NOMBRE TÉCNICO: renderWeightedBreakdownRowsHtml
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Construye las filas de la tabla de desglose ponderado (Rubro, Ponderación %, Calificación 0-10,
   *   Porcentaje obtenido, Aportación y Origen/Estado) más la fila Total, soportando captura directa
   *   por rubro en Captura Individual (Manual/Mixta) y solo lectura en Cálculo Preliminar/Resumen.
   *
   * PARÁMETROS:
   *   @param {Object} sub Resultado calculado del campo formativo.
   *   @param {Object} percentages Mapa de ponderaciones del trimestre.
   *   @param {Object} [opts] { interactive, studentId, subject, isLocked, showZeroWeight }
   * RESULTADO: @return {string} HTML de filas <tr>.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function renderWeightedBreakdownRowsHtml(sub, percentages, opts = {}) {
    const interactive = Boolean(opts.interactive);
    const isLocked = Boolean(opts.isLocked);
    const showZeroWeight = opts.showZeroWeight !== false;
    const sId = opts.studentId || sub?.studentId || '';
    const subj = opts.subject || sub?.subject || '';
    const mode = sub?.mode || 'mixta';

    const criteriaList = [
      { id: 'tareas', name: 'Tareas' },
      { id: 'actividades', name: 'Actividades' },
      { id: 'examen', name: 'Examen' },
      { id: 'conducta', name: 'Conducta' },
      { id: 'participacion', name: 'Participación' },
      { id: 'asistencia', name: 'Asistencia' },
      { id: 'puntualidad', name: 'Puntualidad' }
    ];

    const visibleCriteria = criteriaList.filter(c => {
      const w = Number(sub?.breakdown?.[c.id]?.weightPct ?? percentages?.[c.id] ?? 0);
      return showZeroWeight || w > 0;
    });

    const rowsHtml = visibleCriteria.map(c => {
      const item = sub?.breakdown?.[c.id] || null;
      const weightPct = Number(item ? item.weightPct : (percentages?.[c.id] || 0));
      const status = item?.status || (weightPct === 0 ? 'NO_APLICA' : 'SIN_INFORMACION');
      const grade10 = item?.grade10;
      const pctObt = item?.percentObtained;
      const contrib = item?.contribution;

      const isZeroWeight = weightPct <= 0;
      const isZeroRecorded = status === 'CERO_REGISTRADO';
      const isPending = !isZeroWeight && (status === 'PENDIENTE' || status === 'SIN_INFORMACION' || item?.hasPendingSubitems);
      const hasScore = !isZeroWeight && grade10 !== null && grade10 !== undefined && !isNaN(Number(grade10));

      const canEditCell = interactive && !isLocked && !isZeroWeight && (
        c.id === 'examen' || mode === 'manual' || mode === 'mixta'
      );

      let gradeCellHtml = '—';
      if (isZeroWeight) {
        gradeCellHtml = '<span class="muted">—</span>';
      } else if (canEditCell) {
        const inputVal = hasScore ? Number(Number(grade10).toFixed(2)) : '';
        const isOverride = Boolean(item?.isManualOverride && mode === 'mixta' && c.id !== 'examen');
        gradeCellHtml = `
          <div class="eval-rubric-input-wrap">
            <input type="number" step="0.1" min="0" max="10"
                   class="eval-rubric-input ${inputVal === '' ? 'cell-empty' : (Number(inputVal) === 0 ? 'cell-zero' : '')}"
                   value="${inputVal}"
                   placeholder="—"
                   data-action="eval-ind-rubric-change"
                   data-student-id="${escapeHtml(String(sId))}"
                   data-field="${escapeHtml(subj)}"
                   data-criterion="${c.id}"
                   aria-label="Calificación de ${escapeHtml(c.name)} en ${escapeHtml(subj)}">
            ${isOverride ? `<button type="button" class="eval-rubric-reset-btn" data-action="eval-ind-rubric-reset" data-student-id="${escapeHtml(String(sId))}" data-field="${escapeHtml(subj)}" data-criterion="${c.id}" title="Restaurar valor del registro original">↺</button>` : ''}
          </div>
        `;
      } else if (hasScore) {
        gradeCellHtml = `<span class="eval-grade-val ${isZeroRecorded ? 'is-zero' : ''}">${EvaluacionEngine.formatGrade(grade10)}</span>`;
      } else {
        gradeCellHtml = '<span class="eval-pending-dash">Pendiente</span>';
      }

      const pctText = hasScore ? EvaluacionEngine.formatPercent(pctObt) : '—';
      const contribText = hasScore ? EvaluacionEngine.formatGrade(contrib) : '—';

      let badgeClass = 'origin-auto';
      let badgeText = item?.originLabel || 'Registro original';
      let stateTag = '';

      if (isZeroWeight) {
        badgeClass = 'origin-na';
        badgeText = 'No aplica (0%)';
      } else if (status === 'PENDIENTE' || status === 'SIN_INFORMACION') {
        badgeClass = 'origin-pending';
        badgeText = status === 'PENDIENTE' ? 'Pendiente' : 'Sin registro';
      } else if (isZeroRecorded) {
        badgeClass = item?.isManualOverride || mode === 'manual' || c.id === 'examen' ? 'origin-manual' : 'origin-auto';
        stateTag = '<span class="eval-micro-tag tag-zero">Cero registrado</span>';
      } else if (item?.hasPendingSubitems) {
        badgeClass = 'origin-pending';
        stateTag = '<span class="eval-micro-tag tag-pending">Act. pendiente</span>';
      } else if (item?.origin === 'manual' || item?.origin === 'mixta_manual' || item?.origin === 'examen_capturado') {
        badgeClass = 'origin-manual';
      }

      return `
        <tr class="${isZeroWeight ? 'eval-row-na' : (isPending ? 'eval-row-pending' : '')}">
          <td class="eval-col-rubro"><b>${c.name}</b></td>
          <td class="eval-col-num">${weightPct}%</td>
          <td class="eval-col-num">${gradeCellHtml}</td>
          <td class="eval-col-num">${pctText}</td>
          <td class="eval-col-num eval-col-contrib">${contribText}</td>
          <td class="eval-col-origin">
            <span class="eval-origin-pill ${badgeClass}">${escapeHtml(badgeText)}</span>
            ${stateTag}
          </td>
        </tr>
      `;
    }).join('');

    const totalPctWeight = CRITERIOS_CATALOGO.reduce((acc, c) => acc + (Number(percentages?.[c.id]) || 0), 0);
    const totalPctObtText = (sub?.totalPercentObtained !== null && sub?.totalPercentObtained !== undefined)
      ? EvaluacionEngine.formatPercent(sub.totalPercentObtained)
      : '—';
    const isComplete = Boolean(sub?.isComplete);
    const totalContribVal = isComplete
      ? sub?.calculatedGrade
      : sub?.partialContribution;
    const totalContribText = (totalContribVal !== null && totalContribVal !== undefined)
      ? (isComplete ? EvaluacionEngine.formatGrade(totalContribVal) : `${EvaluacionEngine.formatGrade(totalContribVal)} pts`)
      : '—';
    const totalLabel = isComplete ? 'Total' : 'Acumulado parcial';
    const totalWeightText = isComplete ? `${totalPctWeight}%` : `${sub?.evaluatedWeightPct || 0}% / ${totalPctWeight}%`;
    const totalStatusNote = isComplete
      ? `Completo · Oficial sugerida: ${sub?.suggestedOfficialGrade ?? '—'}`
      : (sub?.evaluatedWeightPct > 0
        ? 'Calificación definitiva: Pendiente'
        : 'Pendiente');

    return `
      ${rowsHtml}
      <tr class="eval-breakdown-total-row ${isComplete ? '' : 'is-partial-row'}">
        <td><b>${totalLabel}</b></td>
        <td class="eval-col-num"><b>${totalWeightText}</b></td>
        <td class="eval-col-num muted">—</td>
        <td class="eval-col-num"><b>${totalPctObtText}</b></td>
        <td class="eval-col-num eval-col-contrib"><b>${totalContribText}</b></td>
        <td class="eval-col-origin"><span class="eval-total-note ${isComplete ? 'is-complete' : 'is-partial'}">${escapeHtml(totalStatusNote)}</span></td>
      </tr>
    `;
  }

  /**
   * TÍTULO: Cálculo integral de evaluación del alumno en los 4 campos formativos
   * NOMBRE TÉCNICO: calculateStudentFullEvaluation
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Calcula los 4 campos formativos con las ponderaciones dinámicas del trimestre, filtrando
   *   evaluaciones al periodo vigente, aplicando modalidades (asistida/manual/mixta) sin modificar
   *   registros originales y anexando el diagnóstico de escala oficial ('scaleReview').
   *
   * PARÁMETROS:
   *   @param {string} studentId Identificador del alumno.
   *   @param {number} [trimester] Trimestre.
   *   @param {Object} [options] { overrideMode }
   * RESULTADO: @return {Object} { studentId, subjects, trimesterAverage, isAllAuthorized }
   * HISTORIAL DE MODIFICACIONES:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Mejora de Cálculo Ponderado): Filtrado por
   *     periodo para conducta/participación, soporte de manualRubrics, diferenciación de las 3
   *     calificaciones y diagnóstico 'scaleReview' sin alterar autorizaciones previas.
   */
  function calculateStudentFullEvaluation(studentId, trimester = evalState.trimester, options = {}) {
    const t = trimester;
    const cfg = evalState.config;
    const percentages = cfg.porcentajes?.[t] || { tareas: 50, examen: 30, conducta: 10, participacion: 10 };
    const raw = getRawActivities();
    const sel = getCurrentActivitySelection(t);
    const activitiesInPeriod = raw.classes.filter(a => isActivityInPeriod(a, t));
    const evaluations = raw.evaluations || [];

    // Filtrar evaluaciones de conducta y participación al periodo del trimestre seleccionado cuando existan fechas o clases vinculadas
    const periodClassIds = new Set(activitiesInPeriod.map(a => String(a.id)));
    const hasLinkableMeta = evaluations.some(ev => ev && (ev.claseId || ev.activityId || ev.actividadId || ev.fecha));
    let evaluationsForPeriod = evaluations;
    if (hasLinkableMeta && raw.classes.length > 0) {
      const pInfo = cfg?.periodos?.[t];
      const pStart = normalizeIsoDate(pInfo?.inicio);
      const pEnd = normalizeIsoDate(pInfo?.fin);
      evaluationsForPeriod = evaluations.filter(ev => {
        if (!ev) return false;
        const cId = String(ev.claseId || ev.activityId || ev.actividadId || '');
        if (cId && periodClassIds.has(cId)) return true;
        if (ev.fecha && pStart && pEnd) {
          const fIso = normalizeIsoDate(ev.fecha);
          if (fIso) return fIso >= pStart && fIso <= pEnd;
        }
        return false;
      });
    }

    const attendanceDataset = EvaluacionEngine.getTrimesterAttendanceDataset(t);
    const attendanceRes = EvaluacionEngine.calculateAttendanceCriterion(studentId, t, attendanceDataset);
    const punctualityRes = EvaluacionEngine.calculatePunctualityCriterion(studentId, t, attendanceDataset);

    const subjects = {};
    let allAuthorized = true;

    EVAL_FIELDS.forEach(field => {
      const fieldData = getStudentFieldData(studentId, field, t);

      // Actividades de este campo formativo (tipo TAREA para tareas, tipo ACTIVIDAD para actividades en clase)
      const taskActs = activitiesInPeriod.filter(a =>
        (a.materia === field) && (a.tipoActividad !== 'ACTIVIDAD') && sel.selectedIds.includes(String(a.id))
      );
      const classActs = activitiesInPeriod.filter(a =>
        (a.materia === field) && (a.tipoActividad === 'ACTIVIDAD') && sel.selectedIds.includes(String(a.id))
      );

      const tasksRes = EvaluacionEngine.calculateTasksCriterion(studentId, taskActs, evaluations, {
        weightMode: sel.weightMode,
        customWeights: sel.customWeights,
        exclusions: sel.exclusions
      });

      const actClassRes = EvaluacionEngine.calculateTasksCriterion(studentId, classActs, evaluations, {
        weightMode: sel.weightMode,
        customWeights: sel.customWeights,
        exclusions: sel.exclusions
      });

      const conductRes = EvaluacionEngine.calculateConductCriterion(studentId, evaluationsForPeriod);
      const partRes = EvaluacionEngine.calculateParticipationCriterion(studentId, evaluationsForPeriod);

      // Examen escrito (desde captura manual)
      const examRes = EvaluacionEngine.calculateExamCriterion(fieldData.manualExam);

      const criteriaResults = {
        tareas: tasksRes,
        actividades: actClassRes,
        examen: examRes,
        conducta: conductRes,
        participacion: partRes,
        asistencia: attendanceRes,
        puntualidad: punctualityRes
      };

      const manualAdjustment = (fieldData.adjustedGrade !== null && fieldData.adjustedGrade !== undefined) ? {
        adjustedGrade: fieldData.adjustedGrade,
        reason: fieldData.adjustmentReason || ''
      } : null;

      const activeMode = options.overrideMode || fieldData.mode || 'mixta';

      const calcRes = EvaluacionEngine.calculateSubjectGrade({
        studentId,
        subject: field,
        percentages,
        criteriaResults,
        mode: activeMode,
        manualGrade: fieldData.manualGrade,
        manualRubrics: fieldData.manualRubrics,
        manualAdjustment
      });

      calcRes.isAuthorized = fieldData.isAuthorized === true;
      calcRes.authorizedGrade = (fieldData.authorizedGrade !== null && fieldData.authorizedGrade !== undefined) ? Number(fieldData.authorizedGrade) : null;
      calcRes.officialGrade = calcRes.isAuthorized ? calcRes.authorizedGrade : null;
      calcRes.exactAuthorizedGrade = calcRes.isAuthorized
        ? EvaluacionEngine.cleanExactNumber(fieldData.exactAuthorizedGrade ?? fieldData.authorizedGrade)
        : null;
      calcRes.manualExam = fieldData.manualExam;
      calcRes.fieldData = fieldData;
      calcRes.scaleReview = EvaluacionEngine.evaluateOfficialScale(
        calcRes.isAuthorized ? calcRes.authorizedGrade : calcRes.suggestedOfficialGrade,
        calcRes.isAuthorized
      );

      if (calcRes.isAuthorized && calcRes.authorizedGrade !== null && calcRes.authorizedGrade !== undefined) {
        calcRes.finalGrade = Number(calcRes.authorizedGrade);
        calcRes.displayGrade = calcRes.scaleReview.isInteger
          ? String(Math.round(calcRes.authorizedGrade))
          : EvaluacionEngine.formatGrade(calcRes.authorizedGrade);
        calcRes.status = calcRes.scaleReview.requiresReview ? 'AUTORIZADA_CON_REVISION' : 'COMPLETO';
      }

      if (!calcRes.isAuthorized) {
        allAuthorized = false;
      }

      subjects[field] = calcRes;
    });

    const trimesterAverage = EvaluacionEngine.calculateTrimesterAverage(subjects);

    return {
      studentId,
      subjects,
      trimesterAverage,
      isAllAuthorized: allAuthorized && trimesterAverage.isComplete
    };
  }

  /**
   * TÍTULO: Reorganización dinámica de la barra de Captura Grupal en 4 vistas unificadas
   * NOMBRE TÉCNICO: ensureGrupalToolbarStructure
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Reorganiza el selector de subvistas de Captura Grupal en 4 vistas oficiales (Vista A.
   *   Calificaciones por campo, Vista B. Resumen general, Vista C. Desempeño integral y Vista D.
   *   Mensajes familiares) e inyecta controles de captura rápida, visualización de resumen,
   *   impresión y modo ampliado sin modificar index.html.
   * PARÁMETROS: @param {number} [trimester]
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evalState, CRITERIOS_CATALOGO, renderCapturaGrupal.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function ensureGrupalToolbarStructure(trimester = evalState.trimester) {
    const tabEl = document.getElementById('evalTabCapturaGrupal');
    if (!tabEl) return;

    // 1. Reorganizar fila superior: 3 secciones limpias de trabajo (Resumen general ahora es pestaña principal) + T1 | T2 | T3
    const topToolbar = tabEl.querySelector('.eval-grupal-toolbar-top');
    const selector = tabEl.querySelector('.eval-subview-selector');
    if (selector && !selector.dataset.v7bThreeSections) {
      selector.dataset.v7bRedesign = '1';
      selector.dataset.v7bThreeSections = '1';
      selector.innerHTML = `
        <button class="btn small active" data-action="eval-set-grupal-subview" data-subview="criterios" title="Captura rápida por campo formativo (todos los rubros activos o rubro específico como Examen escrito)">
          📊 Calificaciones por campo
        </button>
        <button class="btn small" data-action="eval-set-grupal-subview" data-subview="desempeno" title="Matriz de captura grupal de los 23 indicadores de desempeño integral">
          ⭐ Desempeño integral
        </button>
        <button class="btn small" data-action="eval-set-grupal-subview" data-subview="mensajes" title="Captura grupal de mensajes familiares (Mensaje 1, 2 y 3)">
          💬 Mensajes familiares
        </button>
      `;
    }

    if (topToolbar && !document.getElementById('evalGrupalCompactTrimesterGroup')) {
      const tGroup = document.createElement('div');
      tGroup.id = 'evalGrupalCompactTrimesterGroup';
      tGroup.className = 'eval-compact-trimester-group';
      tGroup.setAttribute('role', 'tablist');
      tGroup.setAttribute('aria-label', 'Trimestre de trabajo');
      tGroup.innerHTML = [1, 2, 3].map(t => `
        <button type="button" class="eval-t-pill" data-action="eval-select-trimester" data-trimester="${t}" role="tab">
          <span class="eval-t-label">T${t}</span>
          <span class="eval-t-cal-dot" aria-hidden="true"></span>
        </button>
      `).join('');
      const actionRowTop = topToolbar.querySelector('.button-row');
      if (actionRowTop) topToolbar.insertBefore(tGroup, actionRowTop);
      else topToolbar.appendChild(tGroup);
    }

    // 2. Transformar controles en etiquetas internas compactas (eliminando etiquetas externas encima de selectores)
    const applyInlinePrefix = (groupEl, prefixText) => {
      if (!groupEl || groupEl.dataset.inlinePrefixApplied) return;
      groupEl.dataset.inlinePrefixApplied = '1';
      groupEl.classList.add('eval-inline-control');
      const lbl = groupEl.querySelector('label');
      if (lbl) lbl.classList.add('sr-only');
      const span = document.createElement('span');
      span.className = 'eval-inline-prefix';
      span.textContent = prefixText;
      const ctrl = groupEl.querySelector('select, input');
      if (ctrl) groupEl.insertBefore(span, ctrl);
    };

    const modeSel = document.getElementById('evalGrupalModeSelect');
    if (modeSel && !modeSel.dataset.v7bNonDestructive) {
      modeSel.dataset.v7bNonDestructive = '1';
      modeSel.innerHTML = `
        <option value="all">Todas</option>
        <option value="manual">Solo Manual</option>
        <option value="mixta">Solo Mixta</option>
        <option value="asistida">Solo Asistida</option>
      `;
      modeSel.value = evalState.grupalMode || 'all';
    }

    const bottomToolbar = tabEl.querySelector('.eval-grupal-toolbar-bottom');
    const subjGroup = document.getElementById('evalGrupalSubjectFilterGroup');
    applyInlinePrefix(subjGroup, 'Campo:');
    applyInlinePrefix(document.getElementById('evalGrupalModeFilterGroup'), 'Filtrar:');
    applyInlinePrefix(document.getElementById('evalGrupalStatusFilterGroup'), 'Estado:');
    applyInlinePrefix(document.getElementById('evalGrupalDesempenoCategoryGroup'), 'Dimensión:');
    applyInlinePrefix(document.getElementById('evalGrupalDesempenoIndicatorGroup'), 'Indicador:');
    applyInlinePrefix(document.getElementById('evalGrupalDesempenoLevelGroup'), 'Nivel:');

    const searchInp = document.getElementById('evalGrupalSearch');
    if (searchInp) {
      const searchGrp = searchInp.closest('.eval-filter-group');
      if (searchGrp && !searchGrp.dataset.inlineSearchApplied) {
        searchGrp.dataset.inlineSearchApplied = '1';
        searchGrp.classList.add('eval-inline-control', 'eval-inline-search');
        const lbl = searchGrp.querySelector('label');
        if (lbl) lbl.classList.add('sr-only');
        searchInp.placeholder = '🔍 Buscar alumno (nombre o No.)…';
      }
    }

    // 3. Inyectar Captura rápida, Modalidad grupal + «Aplicar al grupo», y Visualización de Resumen con etiquetas internas
    if (bottomToolbar && !document.getElementById('evalGrupalQuickRubricGroup')) {
      const quickDiv = document.createElement('div');
      quickDiv.className = 'eval-filter-group eval-inline-control';
      quickDiv.id = 'evalGrupalQuickRubricGroup';
      quickDiv.dataset.inlinePrefixApplied = '1';
      quickDiv.innerHTML = `
        <span class="eval-inline-prefix">Captura:</span>
        <select id="evalGrupalQuickRubricSelect" class="input compact-input" aria-label="Captura rápida"></select>
      `;
      if (subjGroup && subjGroup.nextSibling) {
        bottomToolbar.insertBefore(quickDiv, subjGroup.nextSibling);
      } else {
        bottomToolbar.prepend(quickDiv);
      }
      quickDiv.querySelector('select')?.addEventListener('change', e => {
        evalState.grupalQuickRubric = e.target.value || 'all';
        renderCapturaGrupal();
      });
    }

    if (bottomToolbar && !document.getElementById('evalGrupalTargetModeGroup')) {
      const targetModeDiv = document.createElement('div');
      targetModeDiv.className = 'eval-filter-group eval-group-mode-apply-group';
      targetModeDiv.id = 'evalGrupalTargetModeGroup';
      targetModeDiv.innerHTML = `
        <div class="eval-group-mode-apply-row">
          <div class="eval-inline-control">
            <span class="eval-inline-prefix">Modalidad grupal:</span>
            <select id="evalGrupalTargetModeSelect" class="input compact-input" aria-label="Modalidad grupal" title="Selecciona la modalidad de trabajo a aplicar al grupo en este campo y trimestre">
              <option value="manual">Manual (directa)</option>
              <option value="mixta" selected>Mixta (ajustes)</option>
              <option value="asistida">Asistida (originales)</option>
            </select>
          </div>
          <button type="button" class="btn small secondary" id="evalBtnApplyGroupMode" data-action="eval-open-apply-group-mode-modal" title="Establecer esta modalidad para todos los alumnos elegibles del campo y trimestre actuales">
            Aplicar al grupo
          </button>
        </div>
      `;
      const quickEl = document.getElementById('evalGrupalQuickRubricGroup');
      if (quickEl && quickEl.nextSibling) {
        bottomToolbar.insertBefore(targetModeDiv, quickEl.nextSibling);
      } else {
        bottomToolbar.appendChild(targetModeDiv);
      }
      const targetSel = targetModeDiv.querySelector('#evalGrupalTargetModeSelect');
      if (targetSel) {
        targetSel.value = evalState.grupalTargetMode || 'mixta';
        targetSel.addEventListener('change', e => {
          evalState.grupalTargetMode = e.target.value || 'mixta';
        });
      }
    } else {
      const targetSel = document.getElementById('evalGrupalTargetModeSelect');
      if (targetSel && evalState.grupalTargetMode) targetSel.value = evalState.grupalTargetMode;
    }

    if (bottomToolbar && !document.getElementById('evalResumenDisplayModeGroup')) {
      const resDiv = document.createElement('div');
      resDiv.className = 'eval-filter-group eval-inline-control';
      resDiv.id = 'evalResumenDisplayModeGroup';
      resDiv.dataset.inlinePrefixApplied = '1';
      resDiv.style.display = 'none';
      resDiv.innerHTML = `
        <span class="eval-inline-prefix">Vista:</span>
        <select id="evalResumenDisplayModeSelect" class="input compact-input" aria-label="Visualización de calificaciones">
          <option value="both">Ambas (Exactas y Oficiales)</option>
          <option value="exact">Solo exactas (hasta 3 dec.)</option>
          <option value="official">Solo oficiales (5–10)</option>
        </select>
      `;
      bottomToolbar.prepend(resDiv);
      const sel = resDiv.querySelector('select');
      if (sel) {
        sel.value = evalState.resumenDisplayMode || 'both';
        sel.addEventListener('change', e => {
          evalState.resumenDisplayMode = e.target.value || 'both';
          renderCapturaGrupal();
        });
      }
    }

    // Actualizar opciones dinámicas de captura rápida con las ponderaciones reales del trimestre
    const quickSel = document.getElementById('evalGrupalQuickRubricSelect');
    if (quickSel) {
      const pcts = evalState.config?.porcentajes?.[trimester] || {};
      const activeCriteria = CRITERIOS_CATALOGO.filter(c => (pcts[c.id] || 0) > 0);
      const prevVal = evalState.grupalQuickRubric || 'all';
      const opts = [
        `<option value="all">Todos los rubros (${activeCriteria.length})</option>`,
        `<option value="examen-4-campos">Examen escrito (4 campos)</option>`
      ];
      activeCriteria.forEach(c => {
        opts.push(`<option value="${escapeHtml(c.id)}">Solo ${escapeHtml(c.nombre)} (${pcts[c.id]}%)</option>`);
      });
      quickSel.innerHTML = opts.join('');
      const validVals = ['all', 'examen-4-campos', ...activeCriteria.map(c => c.id)];
      evalState.grupalQuickRubric = validVals.includes(prevVal) ? prevVal : 'all';
      quickSel.value = evalState.grupalQuickRubric;
    }

    // 4. Reubicar «Ampliar» junto al contador de alumnos en la barra de la tabla: «35 de 35 alumnos | Ampliar»
    const metaBar = tabEl.querySelector('.eval-grupal-table-meta-bar');
    const statsBadge = document.getElementById('evalGrupalStatsBadge');
    if (metaBar && statsBadge && !document.getElementById('evalBtnGrupalExpand')) {
      const rightCluster = document.createElement('div');
      rightCluster.className = 'eval-meta-right-cluster';
      statsBadge.style.marginLeft = '0';
      const expandBtn = document.createElement('button');
      expandBtn.type = 'button';
      expandBtn.className = 'btn small eval-btn-expand';
      expandBtn.id = 'evalBtnGrupalExpand';
      expandBtn.dataset.action = 'eval-toggle-expanded-mode';
      expandBtn.title = 'Modo ampliado tipo hoja de cálculo';
      expandBtn.textContent = evalState.isExpandedMode ? '🗗 Restaurar' : '⛶ Ampliar';
      metaBar.insertBefore(rightCluster, statsBadge);
      rightCluster.appendChild(statsBadge);
      rightCluster.appendChild(expandBtn);
    }

    // 5. Configurar barra inferior de guardado independiente («Guardar cambios» / «Descartar cambios»)
    const saveBar = tabEl.querySelector('.eval-config-actions-bar');
    if (saveBar && !saveBar.dataset.v7bSectionSave) {
      saveBar.dataset.v7bSectionSave = '1';
      const restoreBtn = saveBar.querySelector('[data-action="eval-restore-captura"]');
      const saveBtn = saveBar.querySelector('[data-action="eval-save-captura-draft"]');
      if (restoreBtn) {
        restoreBtn.dataset.action = 'eval-discard-section-changes';
        restoreBtn.textContent = 'Descartar cambios';
      }
      if (saveBtn) {
        saveBtn.dataset.action = 'eval-save-section-changes';
        saveBtn.textContent = 'Guardar cambios';
      }
    }

    syncCompactTrimesterButtons();
  }

  /**
   * TÍTULO: Actualización veraz de la barra inferior de guardado independiente por sección
   * NOMBRE TÉCNICO: updateGrupalSectionSaveBar
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Muestra u oculta la barra «Guardar cambios» / «Descartar cambios» según la sección activa
   *   (Calificaciones por campo, Desempeño integral o Mensajes familiares) e informa con claridad
   *   si existen cambios sin guardar, borrador guardado localmente o sincronización confirmada.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evalState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
   */
  function updateGrupalSectionSaveBar() {
    const tabEl = document.getElementById('evalTabCapturaGrupal');
    const saveBar = tabEl?.querySelector('.eval-config-actions-bar');
    if (!saveBar) return;

    const subview = evalState.grupalSubview || 'criterios';
    const isCaptureSection = (subview === 'criterios' || subview === 'desempeno' || subview === 'mensajes');
    saveBar.style.display = isCaptureSection ? 'flex' : 'none';
    if (!isCaptureSection) return;

    const labels = {
      criterios: 'Calificaciones por campo',
      desempeno: 'Desempeño integral',
      mensajes: 'Mensajes familiares'
    };
    const secDirty = Boolean(evalState.sectionDirty?.[subview]);
    const hasLocalDraft = (subview === 'criterios')
      ? Boolean(evalState.hasUnsavedCaptura)
      : (subview === 'desempeno' ? Boolean(evalState.hasUnsavedDesempeno) : Boolean(evalState.hasUnsavedMensajes));

    const notice = document.getElementById('evalCapturaUnsavedNotice');
    const status = document.getElementById('evalCapturaPersistStatus');
    const saveBtn = saveBar.querySelector('[data-action="eval-save-section-changes"]');
    const discardBtn = saveBar.querySelector('[data-action="eval-discard-section-changes"]');

    if (notice) {
      if (secDirty) {
        notice.style.display = 'inline-flex';
        notice.textContent = `● Cambios sin guardar en ${labels[subview]}`;
      } else if (hasLocalDraft) {
        notice.style.display = 'inline-flex';
        notice.textContent = '● Pendiente de sincronizar con Google Sheets';
      } else {
        notice.style.display = 'none';
      }
    }

    if (status) {
      if (secDirty) {
        status.textContent = `Presiona «Guardar cambios» para conservar tu avance local en ${labels[subview]}.`;
      } else if (hasLocalDraft) {
        status.textContent = `✓ Avance guardado localmente en este dispositivo (${labels[subview]}).`;
      } else {
        status.textContent = `✓ Sin cambios pendientes en ${labels[subview]}.`;
      }
    }

    if (saveBtn) {
      saveBtn.textContent = 'Guardar cambios';
      saveBtn.title = `Guardar avances parciales o completos de ${labels[subview]} localmente (sin cerrar ni publicar)`;
    }
    if (discardBtn) {
      discardBtn.title = `Descartar modificaciones recientes de ${labels[subview]} y restaurar el último guardado`;
    }
  }

  /**
   * TÍTULO: Guardado parcial independiente por sección de captura (sin cerrar ni publicar)
   * NOMBRE TÉCNICO: saveActiveGrupalSectionChanges
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Guarda localmente el avance actual de la sección activa (Calificaciones por campo,
   *   Desempeño integral o Mensajes familiares) reutilizando el motor de persistencia existente,
   *   sin exigir completitud total, sin alterar las demás secciones y sin autorizar ni publicar.
   * PARÁMETROS: @param {string} [sectionOverride]
   * RESULTADO: @return {boolean}
   * DEPENDENCIAS: saveCapturaStore, saveDesempenoStore, saveMensajesStore, updateGrupalSectionSaveBar.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
   */
  function saveActiveGrupalSectionChanges(sectionOverride = null) {
    const sec = sectionOverride || evalState.grupalSubview || 'criterios';
    let ok = false;
    let label = 'Calificaciones por campo';

    if (sec === 'criterios') {
      ok = saveCapturaStore();
      label = 'Calificaciones por campo';
    } else if (sec === 'desempeno') {
      ok = saveDesempenoStore();
      label = 'Desempeño integral';
    } else if (sec === 'mensajes') {
      ok = saveMensajesStore();
      label = 'Mensajes familiares';
    }

    if (ok && evalState.sectionDirty) {
      evalState.sectionDirty[sec] = false;
    }
    updateGrupalSectionSaveBar();
    refreshTruthfulSyncIndicators();
    if (ok && typeof toast === 'function') {
      toast(`✓ Avances de ${label} guardados localmente en este dispositivo (pendiente de sincronizar con Google Sheets).`);
    }
    return ok;
  }

  /**
   * TÍTULO: Descarte confirmado de cambios pendientes por sección de captura
   * NOMBRE TÉCNICO: discardActiveGrupalSectionChanges
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Solicita confirmación cuando existen modificaciones sin guardar en la sección activa y
   *   restaura únicamente esa sección desde el último borrador guardado localmente.
   * PARÁMETROS: @param {string} [sectionOverride] @param {boolean} [skipConfirm]
   * RESULTADO: @return {boolean}
   * DEPENDENCIAS: loadCapturaStore, loadDesempenoStore, loadMensajesStore, renderCapturaGrupal.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
   */
  function discardActiveGrupalSectionChanges(sectionOverride = null, skipConfirm = false) {
    const sec = sectionOverride || evalState.grupalSubview || 'criterios';
    const labels = {
      criterios: 'Calificaciones por campo',
      desempeno: 'Desempeño integral',
      mensajes: 'Mensajes familiares'
    };
    const isDirty = Boolean(evalState.sectionDirty?.[sec]);
    if (!skipConfirm && isDirty) {
      openSectionConfirmModal({
        title: `Descartar cambios en ${labels[sec]}`,
        message: `Tienes cambios sin guardar en ${labels[sec]}. ¿Deseas descartar las modificaciones recientes y restaurar el último avance guardado localmente?`,
        primaryLabel: 'Descartar cambios',
        secondaryLabel: 'Cancelar',
        onPrimary: () => discardActiveGrupalSectionChanges(sec, true)
      });
      return false;
    }

    if (sec === 'criterios') {
      evalState.capturaStore = loadCapturaStore();
    } else if (sec === 'desempeno') {
      evalState.desempenoStore = loadDesempenoStore();
    } else if (sec === 'mensajes') {
      evalState.mensajesStore = loadMensajesStore();
    }

    if (evalState.sectionDirty) evalState.sectionDirty[sec] = false;
    updateGrupalSectionSaveBar();
    renderCapturaGrupal();
    renderCapturaIndividual();
    renderTrackingPanel();
    if (typeof toast === 'function') {
      toast(`Cambios descartados en ${labels[sec]}. Se restauró el último avance guardado.`);
    }
    return true;
  }

  /**
   * TÍTULO: Modal institucional de confirmación no bloqueante para cambios sin guardar o descarte
   * NOMBRE TÉCNICO: openSectionConfirmModal
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Muestra un diálogo interno no bloqueante (sin window.confirm nativo) para advertir antes de
   *   abandonar una sección con cambios sin guardar o confirmar el descarte de modificaciones.
   * PARÁMETROS: @param {Object} opts
   * RESULTADO: @return {void}
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Creación inicial.
   */
  function openSectionConfirmModal({ title, message, primaryLabel, altLabel, secondaryLabel, onPrimary, onAlt }) {
    let modal = document.getElementById('evalSectionConfirmModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'evalSectionConfirmModal';
      modal.className = 'eval-modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = `
        <div class="eval-modal-dialog" style="max-width: 480px;">
          <div class="eval-modal-header">
            <h3 id="evalSecConfirmTitle">Confirmar acción</h3>
            <button type="button" class="eval-modal-close" id="evalSecConfirmClose" aria-label="Cerrar">&times;</button>
          </div>
          <div class="eval-modal-body">
            <p id="evalSecConfirmMsg" style="margin: 0; font-size: 13px; color: var(--navy); line-height: 1.5;"></p>
          </div>
          <div class="eval-modal-footer" style="gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn" id="evalSecConfirmCancel">Cancelar</button>
            <button type="button" class="btn secondary" id="evalSecConfirmAlt" style="display: none;"></button>
            <button type="button" class="btn primary" id="evalSecConfirmPrimary">Confirmar</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const close = () => { modal.style.display = 'none'; };
    const titleEl = document.getElementById('evalSecConfirmTitle');
    const msgEl = document.getElementById('evalSecConfirmMsg');
    const cancelBtn = document.getElementById('evalSecConfirmCancel');
    const altBtn = document.getElementById('evalSecConfirmAlt');
    const primBtn = document.getElementById('evalSecConfirmPrimary');
    const closeBtn = document.getElementById('evalSecConfirmClose');

    if (titleEl) titleEl.textContent = title || 'Confirmar acción';
    if (msgEl) msgEl.textContent = message || '';
    if (cancelBtn) { cancelBtn.textContent = secondaryLabel || 'Cancelar'; cancelBtn.onclick = close; }
    if (closeBtn) closeBtn.onclick = close;
    if (altBtn) {
      if (altLabel && typeof onAlt === 'function') {
        altBtn.style.display = 'inline-flex';
        altBtn.textContent = altLabel;
        altBtn.onclick = () => { close(); onAlt(); };
      } else {
        altBtn.style.display = 'none';
      }
    }
    if (primBtn) {
      primBtn.textContent = primaryLabel || 'Confirmar';
      primBtn.onclick = () => { close(); if (typeof onPrimary === 'function') onPrimary(); };
    }
    modal.style.display = 'flex';
  }

  /**
   * TÍTULO: Alternancia de modo ampliado tipo hoja de cálculo para Captura Grupal
   * NOMBRE TÉCNICO: toggleEvalExpandedMode
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Activa o desactiva la clase body.eval-expanded-mode reutilizando el patrón de pantalla
   *   completa del Pase de Lista Mensual para maximizar el área de captura de calificaciones.
   * PARÁMETROS: @param {boolean} [forceState]
   * RESULTADO: @return {boolean} Nuevo estado de modo ampliado.
   * DEPENDENCIAS: evalState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function toggleEvalExpandedMode(forceState) {
    const next = (typeof forceState === 'boolean') ? forceState : !evalState.isExpandedMode;
    evalState.isExpandedMode = next;
    document.body.classList.toggle('eval-expanded-mode', next);
    const btn = document.getElementById('evalBtnGrupalExpand');
    if (btn) {
      btn.classList.toggle('is-expanded', next);
      btn.textContent = next ? '🗗 Restaurar' : '⛶ Ampliar';
      btn.title = next ? 'Salir del modo ampliado (Esc)' : 'Modo ampliado tipo hoja de cálculo';
    }
    return next;
  }

  /**
   * TÍTULO: Renderizado principal de la pestaña Captura Grupal (4 vistas unificadas)
   * NOMBRE TÉCNICO: renderCapturaGrupal
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Actualiza la barra reorganizada de 4 vistas, aplica filtros no destructivos respetando el
   *   orden oficial de lista y renderiza la subvista activa (Calificaciones por campo, Resumen
   *   general, Desempeño integral o Mensajes familiares).
   * RESULTADO: @return {void}
   * DEPENDENCIAS: ensureGrupalToolbarStructure, getStudentsList, updateGrupalAuthorizeButtonUI,
   *   renderMatrizCriterios, renderMatrizResumen, renderMatrizDesempeno, renderMatrizMensajes.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial (5 vistas).
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Reorganización a 4 vistas unificadas con
   *     integración completa de Exámenes escritos en Vista A y nuevo Resumen general con impresión.
   */
  function renderCapturaGrupal() {return paintOnceJ(renderCapturaGrupalBodyJ);}
  function renderCapturaGrupalBodyJ() {
    const tableWrap = document.getElementById('evalGrupalTableWrap');
    if (!tableWrap) return;

    const t = evalState.trimester;
    ensureGrupalToolbarStructure(t);

    // Compatibilidad hacia atrás: redirigir 'examenes' a Calificaciones con Examen escrito y 'resumen' a 'criterios'
    if (evalState.grupalSubview === 'examenes') {
      evalState.grupalSubview = 'criterios';
      evalState.grupalQuickRubric = 'examen-4-campos';
    } else if (evalState.grupalSubview === 'resumen') {
      evalState.grupalSubview = 'criterios';
    }
    const subview = evalState.grupalSubview || 'criterios';

    const students = [...getStudentsList()].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    if (!students || students.length === 0) {
      let msg = 'No hay alumnos activos disponibles en el grupo.';
      if (evalState.sourcesState?.students === 'loading') msg = '⏳ Cargando padrón oficial desde Google Sheets…';
      else if (evalState.sourcesState?.students === 'error') msg = '⚠️ Error al recuperar alumnos. Pulsa «Actualizar».';
      tableWrap.innerHTML = `<p class="muted" style="padding: 24px; text-align: center;">${msg}</p>`;
      return;
    }

    const searchQuery = (evalState.grupalSearch || '').trim().toLowerCase();
    const statusFilter = evalState.grupalStatusFilter || 'all';
    const modeFilter = evalState.grupalMode || 'all';
    const currentSubj = evalState.grupalSubject || 'Lenguajes';

    // Filtrar alumnos conservando estrictamente el orden oficial de lista
    const filteredStudents = students.filter(s => {
      const num = resolveOfficialListNumber(s);
      const name = String(resolveStudentDisplayName(s)).toLowerCase();

      if (searchQuery) {
        const matchesName = name.includes(searchQuery);
        const matchesNum = String(num) === searchQuery || `${num < 10 ? '0' + num : num}` === searchQuery;
        if (!matchesName && !matchesNum) return false;
      }

      if (subview === 'criterios' && modeFilter && modeFilter !== 'all') {
        const fData = getStudentFieldData(s.id, currentSubj, t);
        if ((fData.mode || 'mixta') !== modeFilter) return false;
      }

      if (statusFilter !== 'all') {
        const evalData = calculateStudentFullEvaluation(s.id, t);
        const anyPending = Object.values(evalData.subjects).some(sub => sub.hasPending || !sub.isComplete);
        const anyAdjusted = Object.values(evalData.subjects).some(sub => sub.isAdjusted);
        const allAuth = evalData.isAllAuthorized;

        if (statusFilter === 'pending' && !anyPending) return false;
        if (statusFilter === 'authorized' && !allAuth) return false;
        if (statusFilter === 'adjusted' && !anyAdjusted) return false;
        if (statusFilter === 'calculated' && allAuth) return false;
      }

      return true;
    });

    // Actualizar botones de subvista activa
    document.querySelectorAll('[data-action="eval-set-grupal-subview"]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.subview === subview);
    });

    // Mostrar/ocultar controles de la barra de herramientas según la subvista
    const subjGroup = document.getElementById('evalGrupalSubjectFilterGroup');
    const quickRubricGroup = document.getElementById('evalGrupalQuickRubricGroup');
    const targetModeGroup = document.getElementById('evalGrupalTargetModeGroup');
    const resDisplayGroup = document.getElementById('evalResumenDisplayModeGroup');
    const desempCatGroup = document.getElementById('evalGrupalDesempenoCategoryGroup');
    const desempIndGroup = document.getElementById('evalGrupalDesempenoIndicatorGroup');
    const desempLvlGroup = document.getElementById('evalGrupalDesempenoLevelGroup');
    const modeGroup = document.getElementById('evalGrupalModeFilterGroup');
    const statusGroup = document.getElementById('evalGrupalStatusFilterGroup');
    const btnPaste = document.getElementById('evalBtnGrupalPaste');
    const btnAuth = document.getElementById('evalBtnGrupalAuth');
    const btnExpand = document.getElementById('evalBtnGrupalExpand');
    const btnMsgBank = document.getElementById('evalBtnGrupalMsgBank');
    const btnMassDesemp = document.getElementById('evalBtnGrupalMassDesemp');
    const topActionRow = document.querySelector('#evalTabCapturaGrupal .eval-grupal-toolbar-top .button-row');

    const isFourExamsQuick = (subview === 'criterios' && evalState.grupalQuickRubric === 'examen-4-campos');
    if (subjGroup) subjGroup.style.display = (subview === 'criterios' && !isFourExamsQuick) ? 'inline-flex' : 'none';
    if (quickRubricGroup) quickRubricGroup.style.display = (subview === 'criterios') ? 'inline-flex' : 'none';
    if (targetModeGroup) targetModeGroup.style.display = (subview === 'criterios' && !isFourExamsQuick) ? 'inline-flex' : 'none';
    if (resDisplayGroup) resDisplayGroup.style.display = (subview === 'resumen') ? 'inline-flex' : 'none';
    if (desempCatGroup) desempCatGroup.style.display = (subview === 'desempeno') ? 'inline-flex' : 'none';
    if (desempIndGroup) desempIndGroup.style.display = (subview === 'desempeno') ? 'inline-flex' : 'none';
    if (desempLvlGroup) desempLvlGroup.style.display = (subview === 'desempeno') ? 'inline-flex' : 'none';
    if (modeGroup) modeGroup.style.display = (subview === 'criterios' && !isFourExamsQuick) ? 'inline-flex' : 'none';
    if (statusGroup) statusGroup.style.display = (subview === 'criterios' || subview === 'resumen') ? 'inline-flex' : 'none';

    // Eliminar barra de acciones redundante superior (autorización centralizada en Resumen general; Ctrl+V sigue activo)
    if (btnPaste) btnPaste.style.display = 'none';
    if (btnAuth) btnAuth.style.display = 'none';
    updateGrupalAuthorizeButtonUI(filteredStudents, t);
    if (btnExpand) btnExpand.style.display = 'inline-flex';
    if (btnMsgBank) btnMsgBank.style.display = (subview === 'mensajes') ? 'inline-flex' : 'none';
    if (btnMassDesemp) btnMassDesemp.style.display = (subview === 'desempeno') ? 'inline-flex' : 'none';
    if (topActionRow) {
      topActionRow.style.display = (subview === 'mensajes' || subview === 'desempeno') ? 'inline-flex' : 'none';
    }

    const titleEl = document.getElementById('evalGrupalMatrixTitle');
    const hintEl = document.querySelector('.eval-grupal-table-meta-bar .muted');
    const badgeEl = document.getElementById('evalGrupalStatsBadge');
    if (badgeEl) badgeEl.textContent = `${filteredStudents.length} de ${students.length} alumnos`;

    if (filteredStudents.length === 0) {
      const modeNames = { manual: 'Solo Manual', mixta: 'Solo Mixta', asistida: 'Solo Asistida' };
      const activeFiltersDesc = [];
      if (subview === 'criterios' && modeFilter && modeFilter !== 'all') {
        activeFiltersDesc.push(`modalidad «${modeNames[modeFilter] || modeFilter}»`);
      }
      if (statusFilter && statusFilter !== 'all') activeFiltersDesc.push(`estado «${statusFilter}»`);
      if (searchQuery) activeFiltersDesc.push(`búsqueda «${searchQuery}»`);

      const filterText = activeFiltersDesc.length > 0 ? activeFiltersDesc.join(' · ') : 'los filtros actuales';
      tableWrap.innerHTML = `
        <div class="eval-empty-filter-state" role="status">
          <div class="eval-empty-filter-icon">🔍</div>
          <div class="eval-empty-filter-title">No se encontraron alumnos con ${escapeHtml(filterText)}</div>
          <p class="eval-empty-filter-desc">
            Ninguno de los ${students.length} alumnos del grupo coincide con el filtro visual seleccionado en <b>${escapeHtml(currentSubj)} (Trimestre ${t})</b>.
            ${subview === 'criterios' && modeFilter !== 'all' ? 'Si deseas cambiar la modalidad de trabajo de todo el grupo, utiliza el control <b>«Modalidad grupal»</b> y presiona <b>«Aplicar modalidad al grupo»</b>.' : ''}
          </p>
          <button type="button" class="btn small primary" data-action="eval-clear-grupal-filters">
            Mostrar todos los alumnos (limpiar filtros)
          </button>
        </div>
      `;
      return;
    }

    if (subview === 'criterios') {
      if (isFourExamsQuick) {
        if (titleEl) titleEl.textContent = `Captura rápida · Examen escrito (4 campos) · Trimestre ${t}`;
      } else {
        const rubricLabel = evalState.grupalQuickRubric === 'all'
          ? 'Todos los rubros activos'
          : (CRITERIOS_CATALOGO.find(c => c.id === evalState.grupalQuickRubric)?.nombre || evalState.grupalQuickRubric);
        if (titleEl) titleEl.textContent = `Calificaciones por campo: ${currentSubj} (${rubricLabel}) · Trimestre ${t}`;
      }
      if (hintEl) hintEl.textContent = 'Tab / Shift+Tab: horizontal · Enter / Shift+Enter / Flechas: navegar · Esc: cancelar · Ctrl+V: pegar bloque.';
      renderMatrizCriterios(tableWrap, filteredStudents, currentSubj, t);
    } else if (subview === 'resumen') {
      if (titleEl) titleEl.textContent = `Resumen General de Calificaciones · Trimestre ${t}`;
      if (hintEl) hintEl.textContent = 'Lista oficial ordenada · Precisión exacta de 3 decimales y medallas del Cuadro de Honor.';
      renderMatrizResumen(tableWrap, filteredStudents, t);
    } else if (subview === 'desempeno') {
      if (titleEl) titleEl.textContent = `Matriz de Desempeño Integral (23 Indicadores) · Trimestre ${t}`;
      if (hintEl) hintEl.textContent = 'Valoración grupal de indicadores socioemocionales, académicos y de convivencia.';
      renderMatrizDesempeno(tableWrap, filteredStudents, t);
    } else if (subview === 'mensajes') {
      if (titleEl) titleEl.textContent = `Captura Grupal de Mensajes para el Portal Familiar · Trimestre ${t}`;
      if (hintEl) hintEl.textContent = 'Redacción y asignación de mensajes personalizados por alumno.';
      renderMatrizMensajes(tableWrap, filteredStudents, t);
    }

    if (subview === 'criterios') {
      attachMatrixKeyboardNavigation(tableWrap);
    }

    updateGrupalSectionSaveBar();

    // Si se navegó desde un indicador pendiente en Resumen general, enfocar automáticamente la fila del alumno
    if (evalState.pendingFocusStudentId) {
      const targetId = String(evalState.pendingFocusStudentId);
      evalState.pendingFocusStudentId = null;
      const targetRow = tableWrap.querySelector(`tr[data-student-id="${CSS.escape(targetId)}"]`);
      if (targetRow) {
        targetRow.classList.add('is-row-highlighted');
        try { targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        const firstFocusable = targetRow.querySelector('input:not(:disabled), textarea:not(:disabled), button.eval-ind-lvl-btn:not(:disabled)');
        if (firstFocusable) {
          setTimeout(() => { try { firstFocusable.focus(); } catch (_) {} }, 60);
        }
      }
    }
  }

  /**
   * TÍTULO: Aplicación unificada de edición de rubro desde Captura Grupal
   * NOMBRE TÉCNICO: applyGrupalRubricValue
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Valida y persiste en borrador local la calificación (0–10 o vacío) de cualquier rubro
   *   activo sin alterar los registros académicos originales y solicitando reautorización si el
   *   campo estaba previamente autorizado.
   * PARÁMETROS: @param {string} studentId @param {string} field @param {string} criterionId @param {string|number|null} rawVal @param {number} [trimester]
   * RESULTADO: @return {{ ok: boolean, value: number|null, error?: string }}
   * DEPENDENCIAS: getStudentAuthorizationLockState, getStudentFieldData, applyGradeEditWithReauthCheck.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function applyGrupalRubricValue(studentId, field, criterionId, rawVal, trimester = evalState.trimester) {
    const lockState = getStudentAuthorizationLockState(studentId, trimester);
    if (lockState.isLocked) {
      return { ok: false, value: null, error: `${lockState.label} institucionalmente.` };
    }
    const str = rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();
    const numVal = str === '' ? null : Number(str);
    if (numVal !== null && (isNaN(numVal) || !isFinite(numVal) || numVal < 0 || numVal > 10)) {
      return { ok: false, value: null, error: 'La calificación debe ser un número entre 0 y 10.' };
    }

    const existing = getStudentFieldData(studentId, field, trimester);
    const nextRubrics = Object.assign({}, existing.manualRubrics || {});
    if (numVal === null) {
      delete nextRubrics[criterionId];
    } else {
      nextRubrics[criterionId] = numVal;
    }

    if (criterionId === 'examen') {
      applyGradeEditWithReauthCheck(studentId, field, { manualExam: numVal, manualRubrics: nextRubrics }, trimester);
    } else {
      applyGradeEditWithReauthCheck(studentId, field, { manualRubrics: nextRubrics }, trimester);
    }
    return { ok: true, value: numVal };
  }

  /**
   * TÍTULO: Construcción de celda de rubro en la matriz de captura rápida (Vista A)
   * NOMBRE TÉCNICO: renderGrupalRubricCellContent
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Genera el contenido interno de una celda de rubro (input editable o valor de solo lectura,
   *   porcentaje obtenido, aportación con 3 decimales e indicador de origen/botón restablecer en Mixta).
   * PARÁMETROS: @param {Object} params
   * RESULTADO: @return {{ html: string, editable: boolean }}
   * DEPENDENCIAS: EvaluacionEngine.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function renderGrupalRubricCellContent({ studentId, subject, criterion, item, fieldData, mode, isLocked, rowIdx, colIdx }) {
    const cId = criterion.id;
    const isExam = (cId === 'examen');
    const isEditable = !isLocked && (mode === 'manual' || mode === 'mixta' || (mode === 'asistida' && isExam));

    const hasManualOverride = (
      mode === 'mixta' &&
      !isExam &&
      fieldData.manualRubrics &&
      fieldData.manualRubrics[cId] !== undefined &&
      fieldData.manualRubrics[cId] !== null &&
      fieldData.manualRubrics[cId] !== ''
    );

    const hasValue = item && item.grade10 !== null && item.grade10 !== undefined;
    const pctTxt = item && item.percentObtained !== null ? EvaluacionEngine.formatPercent(item.percentObtained) : '—';
    const contribTxt = item && item.contribution !== null ? EvaluacionEngine.formatGradeTrim(item.contribution, 3) : '—';

    let rawInputVal = '';
    if (isExam) {
      rawInputVal = (fieldData.manualExam !== null && fieldData.manualExam !== undefined) ? String(fieldData.manualExam) : '';
    } else if (mode === 'manual') {
      const mVal = fieldData.manualRubrics?.[cId];
      rawInputVal = (mVal !== null && mVal !== undefined && mVal !== '') ? String(mVal) : '';
    } else if (mode === 'mixta') {
      if (hasManualOverride) {
        rawInputVal = String(fieldData.manualRubrics[cId]);
      } else if (hasValue) {
        rawInputVal = String(Number(Number(item.grade10).toFixed(3)));
      }
    }

    if (isEditable) {
      let cellClass = 'eval-cell-input eval-fast-input';
      if (rawInputVal === '') cellClass += ' cell-empty';
      else if (Number(rawInputVal) === 0) cellClass += ' cell-zero';
      else if (hasManualOverride) cellClass += ' cell-override';
      else if (mode === 'mixta' && !isExam && hasValue) cellClass += ' cell-origin-auto';

      const originBadge = (mode === 'mixta' && !isExam)
        ? (hasManualOverride
          ? `<button type="button" class="eval-grupal-reset-btn" data-action="eval-grupal-rubric-reset" data-student-id="${escapeHtml(String(studentId))}" data-field="${escapeHtml(subject)}" data-criterion="${escapeHtml(cId)}" title="Restablecer al registro original (${item?.autoGrade10 !== null && item?.autoGrade10 !== undefined ? EvaluacionEngine.formatGrade(item.autoGrade10, 2) : 'sin registro'})">↺</button>`
          : (hasValue ? '<span class="eval-grupal-origin-dot is-auto" title="Valor recuperado de registros originales">Orig.</span>' : ''))
        : '';

      const microLine = hasValue
        ? `<div class="eval-grupal-micro" data-role="cell-micro">${pctTxt} · <b>${contribTxt}</b></div>`
        : `<div class="eval-grupal-micro is-pending-micro" data-role="cell-micro">Pendiente</div>`;

      return {
        editable: true,
        html: `
          <div class="eval-grupal-input-wrap">
            <input type="text"
                   inputmode="decimal"
                   class="${cellClass}"
                   value="${escapeHtml(rawInputVal)}"
                   placeholder="—"
                   data-student-id="${escapeHtml(String(studentId))}"
                   data-field="${escapeHtml(subject)}"
                   data-criterion="${escapeHtml(cId)}"
                   data-row="${rowIdx}"
                   data-col="${colIdx}"
                   data-prev-value="${escapeHtml(rawInputVal)}"
                   data-origin-auto="${(!isExam && mode === 'mixta' && !hasManualOverride && hasValue) ? '1' : '0'}"
                   title="${escapeHtml(criterion.nombre)} (${item?.weightPct || 0}%): ${hasValue ? `${EvaluacionEngine.formatGrade(item.grade10, 3)} → ${pctTxt} · aport. ${contribTxt} (${item.originLabel})` : 'Pendiente (no equivale a cero)'}">
            ${originBadge}
          </div>
          ${microLine}
        `
      };
    }

    // Celda de solo lectura (modalidad Asistida para rubros automáticos o evaluación cerrada/publicada)
    if (hasValue) {
      const gTxt = EvaluacionEngine.formatGradeTrim(item.grade10, 3);
      return {
        editable: false,
        html: `
          <div class="eval-grupal-readonly-val ${isLocked ? 'is-locked' : ''}" title="${escapeHtml(criterion.nombre)} (${item.weightPct}%): ${gTxt} → ${pctTxt} · aport. ${contribTxt} (${item.originLabel})">
            <span>${gTxt}</span>
            ${!isLocked ? '<span class="eval-grupal-origin-dot is-auto" title="Registro académico original (solo lectura en Asistida)">Orig.</span>' : ''}
          </div>
          <div class="eval-grupal-micro" data-role="cell-micro">${pctTxt} · <b>${contribTxt}</b></div>
        `
      };
    }

    return {
      editable: false,
      html: `
        <div class="eval-grupal-readonly-val is-pending" title="${isLocked ? 'Evaluación bloqueada institucionalmente' : 'Pendiente / Sin registro original (no equivale a cero)'}">Pend.</div>
        <div class="eval-grupal-micro is-pending-micro" data-role="cell-micro">Sin registro</div>
      `
    };
  }

  /**
   * TÍTULO: Actualización en sitio de una fila de Captura Grupal en tiempo real (sin perder foco)
   * NOMBRE TÉCNICO: refreshGrupalRowInPlace
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Recalcula inmediatamente con EvaluacionEngine las aportaciones (3 decimales), calificación
   *   final exacta (3 decimales), calificación oficial sugerida/autorizada, botón de autorización
   *   de la fila y botón grupal sin reconstruir toda la tabla ni interrumpir la navegación por teclado.
   * PARÁMETROS: @param {HTMLElement} tr @param {string} studentId @param {string} subject @param {number} [trimester]
   * RESULTADO: @return {void}
   * DEPENDENCIAS: calculateStudentFullEvaluation, getStudentAuthorizationLockState,
   *   getSubjectAuthorizationButtonState, updateGrupalAuthorizeButtonUI.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function refreshGrupalRowInPlace(tr, studentId, subject, trimester = evalState.trimester) {
    if (!tr) return;
    const t = trimester;
    const evalData = calculateStudentFullEvaluation(studentId, t);
    const lockState = getStudentAuthorizationLockState(studentId, t);

    // Caso 1: Modo rápido 'examen-4-campos'
    if (evalState.grupalQuickRubric === 'examen-4-campos') {
      let capturedCount = 0;
      EVAL_FIELDS.forEach(f => {
        const sub = evalData.subjects[f];
        const fd = sub.fieldData;
        const hasEx = fd.manualExam !== null && fd.manualExam !== undefined;
        if (hasEx) capturedCount++;
        const cell = tr.querySelector(`td[data-field="${CSS.escape(f)}"]`);
        if (cell) {
          const item = sub.breakdown?.examen;
          const micro = cell.querySelector('[data-role="cell-micro"]');
          if (micro) {
            if (item && item.contribution !== null) {
              micro.className = 'eval-grupal-micro';
              micro.innerHTML = `${EvaluacionEngine.formatPercent(item.percentObtained)} · <b>${EvaluacionEngine.formatGrade(item.contribution, 3)}</b>`;
            } else {
              micro.className = 'eval-grupal-micro is-pending-micro';
              micro.textContent = 'Pendiente';
            }
          }
        }
      });
      const statusTd = tr.querySelector('[data-role="row-status-cell"]');
      if (statusTd) {
        if (lockState.isLocked) {
          statusTd.innerHTML = `<span class="eval-status-pill status-completed" style="font-size: 11px;">${lockState.isPublished ? '🔒 Publicada' : '🔒 Cerrada'}</span>`;
        } else if (capturedCount === 4) {
          statusTd.innerHTML = '<span class="eval-status-pill status-completed" style="font-size: 11px;">4 exámenes ✓</span>';
        } else if (capturedCount > 0) {
          statusTd.innerHTML = `<span class="eval-status-pill status-review" style="font-size: 11px;">${capturedCount} de 4</span>`;
        } else {
          statusTd.innerHTML = '<span class="eval-status-pill status-pending" style="font-size: 11px;">Pendiente</span>';
        }
      }
      updateGrupalAuthorizeButtonUI(getStudentsList(), t);
      if (String(evalState.indStudentId || '') === String(studentId)) renderCapturaIndividual();
      renderTrackingPanel();
      return;
    }

    // Caso 2: Vista A por campo formativo (todos los rubros o rubro único)
    const sub = evalData.subjects[subject];
    if (!sub) return;
    const fieldData = sub.fieldData;

    tr.querySelectorAll('td[data-criterion]').forEach(td => {
      const cId = td.dataset.criterion;
      const item = sub.breakdown?.[cId];
      const micro = td.querySelector('[data-role="cell-micro"]');
      const inp = td.querySelector('.eval-cell-input');
      const hasVal = item && item.grade10 !== null && item.grade10 !== undefined;
      if (micro) {
        if (hasVal) {
          micro.className = 'eval-grupal-micro';
          micro.innerHTML = `${EvaluacionEngine.formatPercent(item.percentObtained)} · <b>${EvaluacionEngine.formatGradeTrim(item.contribution, 3)}</b>`;
        } else {
          micro.className = 'eval-grupal-micro is-pending-micro';
          micro.textContent = 'Pendiente';
        }
      }
      if (inp) {
        const isOverride = (
          fieldData.mode === 'mixta' &&
          cId !== 'examen' &&
          fieldData.manualRubrics?.[cId] !== undefined &&
          fieldData.manualRubrics?.[cId] !== null &&
          fieldData.manualRubrics?.[cId] !== ''
        );
        inp.classList.toggle('cell-empty', inp.value.trim() === '');
        inp.classList.toggle('cell-zero', inp.value.trim() !== '' && Number(inp.value.trim()) === 0);
        inp.classList.toggle('cell-override', isOverride);
        inp.classList.toggle('cell-origin-auto', fieldData.mode === 'mixta' && cId !== 'examen' && !isOverride && hasVal);
        const wrap = td.querySelector('.eval-grupal-input-wrap');
        if (wrap && fieldData.mode === 'mixta' && cId !== 'examen') {
          const oldBtn = wrap.querySelector('.eval-grupal-reset-btn');
          const oldDot = wrap.querySelector('.eval-grupal-origin-dot');
          if (isOverride) {
            if (oldDot) oldDot.remove();
            if (!oldBtn) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'eval-grupal-reset-btn';
              btn.dataset.action = 'eval-grupal-rubric-reset';
              btn.dataset.studentId = String(studentId);
              btn.dataset.field = subject;
              btn.dataset.criterion = cId;
              btn.title = 'Restablecer al registro original';
              btn.textContent = '↺';
              wrap.appendChild(btn);
            }
          } else {
            if (oldBtn) oldBtn.remove();
            if (hasVal && !oldDot) {
              const dot = document.createElement('span');
              dot.className = 'eval-grupal-origin-dot is-auto';
              dot.title = 'Valor recuperado de registros originales';
              dot.textContent = 'Orig.';
              wrap.appendChild(dot);
            }
          }
        }
      }
    });

    const exactTd = tr.querySelector('[data-role="row-exact-cell"]');
    if (exactTd) {
      const exactVal = sub.isComplete
        ? EvaluacionEngine.formatGradeTrim(sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade, 3)
        : 'Pendiente';
      const exactSub = sub.isAdjusted
        ? `<div class="eval-grupal-micro" style="color:#a46d00;">Calc: ${EvaluacionEngine.formatGradeTrim(sub.calculatedGrade, 3)}</div>`
        : (sub.isPartial
          ? `<div class="eval-grupal-micro is-pending-micro">${EvaluacionEngine.formatGradeTrim(sub.partialContribution, 3)} pts (${sub.evaluatedWeightPct}%)</div>`
          : (sub.isComplete ? `<div class="eval-grupal-micro">${EvaluacionEngine.formatPercent(sub.totalPercentObtained)}</div>` : ''));
      exactTd.innerHTML = `<div class="${!sub.isComplete ? 'is-pending-text' : ''}">${exactVal}</div>${exactSub}`;
    }

    const officialTd = tr.querySelector('[data-role="row-official-cell"]');
    if (officialTd) {
      const authTxt = sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? String(sub.suggestedOfficialGrade) : '—');
      const authSub = sub.isAuthorized
        ? (sub.scaleReview?.requiresReview ? '<div class="eval-grupal-micro" style="color:#b45309;">⚠️ Revisar</div>' : '<div class="eval-grupal-micro" style="color:#15803d;">✓ Oficial</div>')
        : (sub.suggestedOfficialGrade !== null ? '<div class="eval-grupal-micro">Sugerida</div>' : '<div class="eval-grupal-micro is-pending-micro">Pendiente</div>');
      officialTd.style.color = sub.scaleReview?.requiresReview ? '#b45309' : (sub.isAuthorized ? '#15803d' : 'var(--teal)');
      officialTd.innerHTML = `<div>${authTxt}${sub.scaleReview?.requiresReview ? ' ⚠️' : ''}</div>${authSub}`;
    }

    updateGrupalAuthorizeButtonUI(getStudentsList(), t);
    if (String(evalState.indStudentId || '') === String(studentId)) {
      renderCapturaIndividual();
    }
    renderTrackingPanel();
  }

  /**
   * TÍTULO: Renderizado unificado de Vista A — Calificaciones por campo (hoja de cálculo rápida)
   * NOMBRE TÉCNICO: renderMatrizCriterios
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Renderiza la tabla de captura rápida tipo hoja de cálculo para todos los rubros activos,
   *   un rubro específico (ej. Examen escrito) o los 4 exámenes escritos en un único motor
   *   unificado, con ponderaciones reales del trimestre, 3 decimales visuales y control individual
   *   de modalidad y autorización por fila.
   * PARÁMETROS: @param {HTMLElement} container @param {Array} studentsList @param {string} subject @param {number} trimester
   * RESULTADO: @return {void}
   * DEPENDENCIAS: EvaluacionEngine, CRITERIOS_CATALOGO, renderGrupalRubricCellContent,
   *   getStudentAuthorizationLockState, getSubjectAuthorizationButtonState.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial (solo examen editable).
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Conversión completa a matriz editable por
   *     rubro activo (Manual/Mixta/Asistida), integración de Exámenes escritos (4 campos),
   *     presentación exacta con 3 decimales y actualización en tiempo real.
   */
  function renderMatrizCriterios(container, studentsList, subject, trimester) {
    const t = trimester;
    const cfg = evalState.config;
    const pcts = cfg.porcentajes?.[t] || {};
    const quickRubric = evalState.grupalQuickRubric || 'all';

    // Modo rápido integrado: Examen escrito en los 4 campos formativos (sin duplicar motor)
    if (quickRubric === 'examen-4-campos') {
      const exWeight = pcts.examen || 0;
      let html = `
        <table class="eval-tracking-table eval-matrix-table eval-spreadsheet-table" id="evalMatrixTable" data-matrix-mode="examen-4-campos">
          <thead>
            <tr>
              <th class="eval-sticky-col eval-sticky-no" style="width: 52px; text-align: center;">No.</th>
              <th class="eval-sticky-col eval-sticky-name" style="min-width: 210px;">Nombre del alumno</th>
              ${EVAL_FIELDS.map((f, cIdx) => {
                const shortLabel = f === 'Saberes y Pensamiento Científico' ? 'Saberes' : (f === 'Ética, Naturaleza y Sociedades' ? 'Ética' : (f === 'De lo Humano y lo Comunitario' ? 'De lo Humano' : f));
                return `<th class="eval-th-col" data-col-idx="${cIdx}" style="text-align: center; min-width: 118px;" title="Examen escrito · ${escapeHtml(f)} (${exWeight}%)">${escapeHtml(shortLabel)}<div class="eval-th-sub">Examen (${exWeight}%)</div></th>`;
              }).join('')}
              <th style="text-align: center; width: 125px;">Estado de captura</th>
            </tr>
          </thead>
          <tbody id="evalGrupalTableBody">
      `;

      studentsList.forEach((s, rowIdx) => {
        const num = resolveOfficialListNumber(s);
        const name = escapeHtml(resolveStudentDisplayName(s));
        const evalData = calculateStudentFullEvaluation(s.id, t);
        const lockState = getStudentAuthorizationLockState(s.id, t);
        const isLocked = lockState.isLocked;
        let capturedCount = 0;

        const fieldCells = EVAL_FIELDS.map((field, colIdx) => {
          const sub = evalData.subjects[field];
          const fieldData = sub.fieldData;
          const val = fieldData.manualExam !== null && fieldData.manualExam !== undefined ? String(fieldData.manualExam) : '';
          if (val !== '') capturedCount++;
          const item = sub.breakdown?.examen;
          const pctTxt = item && item.percentObtained !== null ? EvaluacionEngine.formatPercent(item.percentObtained) : '—';
          const contribTxt = item && item.contribution !== null ? EvaluacionEngine.formatGrade(item.contribution, 3) : '—';

          let cellClass = 'eval-cell-input eval-fast-input';
          if (val === '') cellClass += ' cell-empty';
          else if (Number(val) === 0) cellClass += ' cell-zero';
          else if (fieldData.isAuthorized) cellClass += ' cell-authorized';
          if (isLocked) cellClass += ' eval-cell-locked';

          return `
            <td class="eval-td-cell ${isLocked ? 'is-locked-cell' : 'is-editable-cell'}" data-row-idx="${rowIdx}" data-col-idx="${colIdx}" data-field="${escapeHtml(field)}" data-criterion="examen" style="text-align: center;">
              <input type="text" inputmode="decimal"
                     class="${cellClass}"
                     value="${escapeHtml(val)}"
                     placeholder="—"
                     data-student-id="${escapeHtml(String(s.id))}"
                     data-field="${escapeHtml(field)}"
                     data-criterion="examen"
                     data-row="${rowIdx}"
                     data-col="${colIdx}"
                     data-prev-value="${escapeHtml(val)}"
                     ${isLocked ? 'disabled readonly' : ''}
                     title="${isLocked ? `${lockState.label} institucionalmente 🔒` : `Examen · ${field}`}">
              <div class="eval-grupal-micro ${val === '' ? 'is-pending-micro' : ''}" data-role="cell-micro">${val !== '' && item?.contribution !== null ? `${pctTxt} · <b>${contribTxt}</b>` : 'Pendiente'}</div>
            </td>
          `;
        }).join('');

        let statusBadge = '<span class="eval-status-pill status-pending" style="font-size: 11px;">Pendiente</span>';
        if (isLocked) {
          statusBadge = `<span class="eval-status-pill status-completed" style="font-size: 11px;">${lockState.isPublished ? '🔒 Publicada' : '🔒 Cerrada'}</span>`;
        } else if (capturedCount === 4) {
          statusBadge = '<span class="eval-status-pill status-completed" style="font-size: 11px;">4 exámenes ✓</span>';
        } else if (capturedCount > 0) {
          statusBadge = `<span class="eval-status-pill status-review" style="font-size: 11px;">${capturedCount} de 4</span>`;
        }

        html += `
          <tr class="eval-tr-student" data-row-idx="${rowIdx}" data-student-id="${escapeHtml(String(s.id))}">
            <td class="eval-sticky-col eval-sticky-no" style="text-align: center; font-weight: 800; color: var(--navy);"><span class="eval-col-num-pill">${num < 10 ? '0' + num : num}</span></td>
            <td class="eval-sticky-col eval-sticky-name" style="font-weight: 700; color: var(--navy);">${name}${isLocked ? ' <span title="Bloqueada">🔒</span>' : ''}</td>
            ${fieldCells}
            <td style="text-align: center;" data-role="row-status-cell">${statusBadge}</td>
          </tr>
        `;
      });

      html += `</tbody></table>`;
      container.innerHTML = html;
      return;
    }

    // Modo estándar Vista A: todos los rubros activos (> 0%) o un rubro específico del campo seleccionado
    const allActiveCriteria = CRITERIOS_CATALOGO.filter(c => (pcts[c.id] || 0) > 0);
    const displayedCriteria = (quickRubric !== 'all' && allActiveCriteria.some(c => c.id === quickRubric))
      ? allActiveCriteria.filter(c => c.id === quickRubric)
      : allActiveCriteria;

    let html = `
      <table class="eval-tracking-table eval-matrix-table eval-spreadsheet-table" id="evalMatrixTable" data-matrix-mode="field-rubrics" data-subject="${escapeHtml(subject)}">
        <thead>
          <tr>
            <th class="eval-sticky-col eval-sticky-no" style="width: 46px; text-align: center;">No.</th>
            <th class="eval-sticky-col eval-sticky-name" style="min-width: 162px;">Nombre del alumno</th>
            <th style="text-align: center; width: 88px;">Modalidad</th>
            ${displayedCriteria.map((c, cIdx) => `
              <th class="eval-th-col" data-col-idx="${cIdx}" style="text-align: center; min-width: 96px;" title="${escapeHtml(c.desc)}">
                ${escapeHtml(c.nombre)}
                <div class="eval-th-sub">${pcts[c.id]}%</div>
              </th>
            `).join('')}
            <th style="text-align: center; min-width: 92px;">Final exacta<div class="eval-th-sub">Hasta 3 dec.</div></th>
            <th style="text-align: center; min-width: 86px;">Oficial<div class="eval-th-sub">Escala 5–10</div></th>
          </tr>
        </thead>
        <tbody id="evalGrupalTableBody">
    `;

    studentsList.forEach((s, rowIdx) => {
      const num = resolveOfficialListNumber(s);
      const name = escapeHtml(resolveStudentDisplayName(s));
      const evalData = calculateStudentFullEvaluation(s.id, t);
      const sub = evalData.subjects[subject];
      const fieldData = sub.fieldData;
      const lockState = getStudentAuthorizationLockState(s.id, t);
      const isLocked = lockState.isLocked;
      const mode = fieldData.mode || 'mixta';

      const criteriaCells = displayedCriteria.map((c, colIdx) => {
        const item = sub.breakdown?.[c.id];
        const cellRendered = renderGrupalRubricCellContent({
          studentId: s.id,
          subject,
          criterion: c,
          item,
          fieldData,
          mode,
          isLocked,
          rowIdx,
          colIdx
        });
        return `
          <td class="eval-td-cell ${cellRendered.editable ? 'is-editable-cell' : 'is-readonly-cell'}"
              data-row-idx="${rowIdx}"
              data-col-idx="${colIdx}"
              data-field="${escapeHtml(subject)}"
              data-criterion="${escapeHtml(c.id)}"
              style="text-align: center;">
            ${cellRendered.html}
          </td>
        `;
      }).join('');

      const exactVal = sub.isComplete
        ? EvaluacionEngine.formatGradeTrim(sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade, 3)
        : 'Pendiente';
      const exactSub = sub.isAdjusted
        ? `<div class="eval-grupal-micro" style="color:#a46d00;">Calc: ${EvaluacionEngine.formatGradeTrim(sub.calculatedGrade, 3)}</div>`
        : (sub.isPartial
          ? `<div class="eval-grupal-micro is-pending-micro">${EvaluacionEngine.formatGradeTrim(sub.partialContribution, 3)} pts (${sub.evaluatedWeightPct}%)</div>`
          : (sub.isComplete ? `<div class="eval-grupal-micro">${EvaluacionEngine.formatPercent(sub.totalPercentObtained)}</div>` : ''));

      const authTxt = sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? String(sub.suggestedOfficialGrade) : '—');
      const authSub = sub.isAuthorized
        ? (sub.scaleReview?.requiresReview ? '<div class="eval-grupal-micro" style="color:#b45309;">⚠️ Revisar</div>' : '<div class="eval-grupal-micro" style="color:#15803d;">✓ Oficial</div>')
        : (sub.suggestedOfficialGrade !== null ? '<div class="eval-grupal-micro">Sugerida</div>' : '<div class="eval-grupal-micro is-pending-micro">Pendiente</div>');

      html += `
        <tr class="eval-tr-student" data-row-idx="${rowIdx}" data-student-id="${escapeHtml(String(s.id))}">
          <td class="eval-sticky-col eval-sticky-no" style="text-align: center; font-weight: 800; color: var(--navy);"><span class="eval-col-num-pill">${num < 10 ? '0' + num : num}</span></td>
          <td class="eval-sticky-col eval-sticky-name" style="font-weight: 700; color: var(--navy);">${name}${isLocked ? ' <span title="Bloqueada">🔒</span>' : ''}</td>
          <td style="text-align: center;">
            <select class="eval-row-mode-select"
                    data-action="eval-grupal-row-mode-change"
                    data-student-id="${escapeHtml(String(s.id))}"
                    data-field="${escapeHtml(subject)}"
                    ${isLocked ? 'disabled' : ''}
                    title="Modalidad individual de este alumno para ${escapeHtml(subject)}">
              <option value="manual" ${mode === 'manual' ? 'selected' : ''}>Manual</option>
              <option value="mixta" ${mode === 'mixta' ? 'selected' : ''}>Mixta</option>
              <option value="asistida" ${mode === 'asistida' ? 'selected' : ''}>Asistida</option>
            </select>
          </td>
          ${criteriaCells}
          <td style="text-align: center; font-weight: 800; color: var(--navy);" data-role="row-exact-cell">
            <button type="button"
                    class="eval-exact-breakdown-trigger ${!sub.isComplete ? 'is-pending-text' : ''}"
                    data-action="eval-open-grade-breakdown"
                    data-student-id="${escapeHtml(String(s.id))}"
                    data-subject="${escapeHtml(subject)}"
                    title="Consultar desglose ponderado de ${escapeHtml(subject)} para ${name}">
              ${exactVal}
            </button>
            ${exactSub}
          </td>
          <td style="text-align: center; font-weight: 800; color: ${sub.scaleReview?.requiresReview ? '#b45309' : (sub.isAuthorized ? '#15803d' : 'var(--teal)')};" data-role="row-official-cell">
            <div>${authTxt}${sub.scaleReview?.requiresReview ? ' ⚠️' : ''}</div>
            ${authSub}
          </td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;

    // Escuchar cambio individual de modalidad directamente desde cada fila (sin sobrescribir a otros alumnos)
    container.querySelectorAll('[data-action="eval-grupal-row-mode-change"]').forEach(sel => {
      sel.addEventListener('change', () => {
        const sId = sel.dataset.studentId;
        const f = sel.dataset.field;
        applyGradeEditWithReauthCheck(sId, f, { mode: sel.value }, t);
        renderCapturaGrupal();
        if (String(evalState.indStudentId || '') === String(sId)) renderCapturaIndividual();
        renderTrackingPanel();
      });
    });
  }

  /**
   * TÍTULO: Seguimiento visual de fila, columna y celda activa en la tabla grupal
   * NOMBRE TÉCNICO: highlightMatrixCell
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Aplica resaltado suave institucional (inspirado en Pase de Lista Mensual) a toda la fila
   *   del alumno, la columna del rubro, el encabezado de columna y la celda activa en intersección,
   *   desplazando automáticamente la tabla si la celda queda fuera del área visible.
   * PARÁMETROS: @param {HTMLElement} table @param {number} rowIdx @param {number} colIdx
   * RESULTADO: @return {void}
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function highlightMatrixCell(table, rowIdx, colIdx) {
    if (!table) return;
    table.querySelectorAll('.is-row-highlighted').forEach(el => el.classList.remove('is-row-highlighted'));
    table.querySelectorAll('.is-col-highlighted').forEach(el => el.classList.remove('is-col-highlighted'));
    table.querySelectorAll('.is-header-highlighted').forEach(el => el.classList.remove('is-header-highlighted'));
    table.querySelectorAll('.is-cell-active').forEach(el => el.classList.remove('is-cell-active'));

    if (rowIdx === null || colIdx === null || isNaN(rowIdx) || isNaN(colIdx)) return;

    const row = table.querySelector(`tbody tr[data-row-idx="${rowIdx}"]`);
    if (row) row.classList.add('is-row-highlighted');

    const header = table.querySelector(`thead th[data-col-idx="${colIdx}"]`);
    if (header) header.classList.add('is-header-highlighted');

    table.querySelectorAll(`tbody td[data-col-idx="${colIdx}"]`).forEach(td => td.classList.add('is-col-highlighted'));

    const activeCell = table.querySelector(`tbody td[data-row-idx="${rowIdx}"][data-col-idx="${colIdx}"]`);
    if (activeCell) {
      activeCell.classList.add('is-cell-active');
      if (typeof activeCell.scrollIntoView === 'function') {
        activeCell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  /**
   * TÍTULO: Construcción del mapa de posiciones del Cuadro de Honor por alumno
   * NOMBRE TÉCNICO: buildHonorRollLookupMap
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Reutiliza HonorRollEngine.calculate(trimester) y devuelve un diccionario indexado por
   *   studentId con medalla (🥇/🥈/🥉), lugar, empate real y precisión completa (6 decimales).
   * PARÁMETROS: @param {number} trimester
   * RESULTADO: @return {{ report: Object, byStudentId: Object }}
   * DEPENDENCIAS: HonorRollEngine.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function buildHonorRollLookupMap(trimester) {
    const report = HonorRollEngine.calculate(trimester);
    const byStudentId = {};
    (report.places || []).forEach(place => {
      (place.students || []).forEach(st => {
        byStudentId[String(st.studentId)] = {
          rank: place.rank,
          medal: place.medal,
          label: place.label,
          tierClass: place.tierClass,
          isRealTie: Boolean(place.isRealTie),
          visualTieResolved: Boolean(st.visualTieResolved),
          visualTieAt3: Boolean(st.visualTieAt3),
          exactAverage: st.exactAverage,
          exactDisplay3: st.exactDisplay3 || EvaluacionEngine.formatGrade(st.exactAverage, 3),
          exactDisplay6: st.exactDisplay6 || EvaluacionEngine.formatGrade(st.exactAverage, 6)
        };
      });
    });
    return { report, byStudentId };
  }

  /**
   * TÍTULO: Verificación estricta de sincronización del trimestre con Google Sheets
   * NOMBRE TÉCNICO: isTrimesterSyncedWithGoogleSheets
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Comprueba que no existan cambios locales pendientes de sincronizar (configuración, actividades,
   *   calificaciones, desempeño o mensajes del trimestre) y que exista confirmación real del servidor.
   * PARA QUÉ SIRVE:
   *   Impedir que un informe se marque como Completo o listo para entrega si solo existe en borrador local.
   * POR QUÉ SE CREÓ:
   *   Cumplir la separación estricta entre guardado local y sincronización efectiva (Secciones 7.4, 8 y 9).
   * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre escolar.
   * RESULTADO: @return {boolean}
   * DEPENDENCIAS: evalState, getTrimesterKey, EvalSyncEngine.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function isTrimesterSyncedWithGoogleSheets(trimester = evalState.trimester) {
    const t = Number(trimester) || 1;
    if (
      evalState.hasUnsavedChanges ||
      evalState.hasUnsavedActivityChanges ||
      evalState.hasUnsavedCaptura ||
      evalState.hasUnsavedDesempeno ||
      evalState.hasUnsavedMensajes
    ) {
      return false;
    }

    const tTag = `_T${t}_`;
    const hasDirtyCaptura = Object.entries(evalState.capturaStore || {}).some(([k, v]) => k.includes(tTag) && v && v.isDirty === true);
    if (hasDirtyCaptura) return false;
    const hasDirtyDesemp = Object.values(evalState.desempenoStore?.[t] || {}).some(v => v && v.isDirty === true);
    if (hasDirtyDesemp) return false;
    const hasDirtyMsg = Object.values(evalState.mensajesStore?.[t] || {}).some(v => v && v.isDirty === true);
    if (hasDirtyMsg) return false;

    const scopeKey = getTrimesterKey(t);
    const confirmed = evalState.serverConfirmedBundleByScope?.[scopeKey] || null;
    const syncedByEngine = typeof EvalSyncEngine !== 'undefined' && (EvalSyncEngine.status === 'guardado_servidor' || EvalSyncEngine.status === 'recuperado_servidor');
    return Boolean(confirmed || syncedByEngine);
  }

  /**
   * TÍTULO: Evaluación integral de estado académico y de cierre por alumno (4 estados diferenciados)
   * NOMBRE TÉCNICO: evaluateStudentReportReadiness
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
   * QUÉ HACE:
   *   Separa estrictamente la completitud académica del cierre trimestral y de la sincronización,
   *   clasificando al alumno en uno de cuatro estados excluyentes:
   *   - INCOMPLETO (gris): falta algún requisito académico (4 campos completos y autorizados en escala
   *     oficial, 23 indicadores valorados y revisados, o 3 mensajes familiares completos <=245 y revisados).
   *   - COMPLETO (verde, «Listo para cierre grupal»): cumple el 100% de los requisitos académicos.
   *   - CERRADO (azul): evaluación cerrada grupalmente con confirmación del servidor.
   *   - PUBLICADO (verde, reservado Etapa 7C): evaluación entregada a tutores con confirmación del servidor.
   * PARA QUÉ SIRVE:
   *   Reflejar el avance académico real en Resumen general sin clasificar como incompleto a un alumno
   *   únicamente por no haberse ejecutado aún el cierre trimestral ni por cambios pendientes de sincronizar.
   * POR QUÉ SE CREÓ:
   *   Corregir el contador de avance (p. ej. 1 de 35 = 2.86%) y los 4 estados institucionales en Etapa 7B.
   * PARÁMETROS:
   *   @param {string} studentId Identificador oficial del alumno.
   *   @param {number} [trimester=evalState.trimester] Trimestre escolar.
   *   @param {boolean} [trimesterSyncedOverride] Bandera precalculada de sincronización del trimestre.
   * RESULTADO: @return {Object} Estado general (generalState), requisitos académicos pendientes y metadatos.
   * DEPENDENCIAS: calculateStudentFullEvaluation, DesempenoEngine, getStudentClosureStatus,
   *   getStudentAuthorizationLockState, getStudentJointAuthorizationState, isTrimesterSyncedWithGoogleSheets.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   *   - 06/12/2026 (Modificación funcional — Etapa 7B): Separación de 4 estados (INCOMPLETO, COMPLETO,
   *     CERRADO, PUBLICADO), retiro de «Pendiente de cierre trimestral» y sincronización de los motivos
   *     académicos y validación de revisión de los 3 mensajes familiares.
   */
  function evaluateStudentReportReadiness(studentId, trimester = evalState.trimester, trimesterSyncedOverride = null) {
    const t = Number(trimester) || 1;
    const evalData = calculateStudentFullEvaluation(studentId, t);
    const desemp = DesempenoEngine.getStudentEvaluation(studentId, t);
    const msg = DesempenoEngine.getStudentMessage(studentId, t);
    const cStatus = getStudentClosureStatus(studentId, t);
    const lockState = getStudentAuthorizationLockState(studentId, t);
    const jointState = getStudentJointAuthorizationState(studentId, t, evalData);
    const isSynced = (typeof trimesterSyncedOverride === 'boolean') ? trimesterSyncedOverride : isTrimesterSyncedWithGoogleSheets(t);

    const missingFields = [];
    const pendingCriteriaFields = [];
    const unauthorizedFields = [];
    let anyReviewNeeded = false;
    let exactSum = 0;
    let officialSum = 0;
    let all4AuthorizedValid = true;

    EVAL_FIELDS.forEach(f => {
      const sub = evalData.subjects[f];
      const needsRev = Boolean(sub?.scaleReview?.requiresReview);
      if (needsRev) anyReviewNeeded = true;
      if (!sub || !sub.isComplete) {
        missingFields.push(f);
        if (sub && (sub.hasPending || sub.hasMissingInfo)) pendingCriteriaFields.push(f);
      }
      const hasAuthValid = Boolean(sub && sub.isAuthorized && !needsRev && sub.exactAuthorizedGrade !== null && sub.officialGrade !== null);
      if (hasAuthValid) {
        exactSum += Number(sub.exactAuthorizedGrade);
        officialSum += Number(sub.officialGrade);
      } else {
        all4AuthorizedValid = false;
        if (sub && sub.isComplete && !sub.isAuthorized) unauthorizedFields.push(f);
      }
    });

    // Motivos estrictamente académicos (jamás incluir cierre trimestral ni estado de sincronización)
    const missingReasons = [];
    if (missingFields.length > 0) {
      missingReasons.push(
        missingFields.length === 1
          ? 'Falta 1 campo formativo'
          : `Faltan ${missingFields.length} campos formativos`
      );
    }
    if (pendingCriteriaFields.length > 0) {
      missingReasons.push('Criterios obligatorios pendientes');
    }
    if (anyReviewNeeded) {
      missingReasons.push('Pendiente de revisión');
    } else if (unauthorizedFields.length > 0) {
      missingReasons.push('Calificaciones pendientes de autorización');
    }
    if (!desemp.isComplete) {
      const faltanInd = 23 - desemp.completedCount;
      missingReasons.push(
        faltanInd === 1
          ? 'Falta 1 indicador de desempeño'
          : `Faltan ${faltanInd} indicadores de desempeño`
      );
    } else if (desemp.isReviewed === false) {
      missingReasons.push('Pendiente de revisión');
    }
    if (msg.anyOverLimit) {
      missingReasons.push('Mensaje familiar excede 245 caracteres');
    } else if (!msg.isAllThreeComplete) {
      const faltanMsg = 3 - msg.filledCount;
      missingReasons.push(
        faltanMsg === 1
          ? 'Falta 1 mensaje familiar'
          : `Faltan ${faltanMsg} mensajes familiares`
      );
    } else if (!msg.isReviewed) {
      missingReasons.push('Pendiente de revisión');
    }

    const isPublished = Boolean(lockState?.isPublished);
    const isClosed = Boolean(!isPublished && cStatus?.isClosed && !cStatus?.isCorrection);
    const isAcademicallyComplete = (missingReasons.length === 0) || isClosed || isPublished;

    let generalState = 'incomplete';
    let statusLabel = 'INCOMPLETO';
    let statusSubtitle = missingReasons[0] || '';
    let statusBadgeClass = 'status-pending';

    if (isPublished) {
      generalState = 'published';
      statusLabel = 'PUBLICADO';
      statusSubtitle = 'Entregado a tutores';
      statusBadgeClass = 'status-published-green';
    } else if (isClosed) {
      generalState = 'closed';
      statusLabel = 'CERRADO';
      statusSubtitle = 'Cerrado grupalmente';
      statusBadgeClass = 'status-closed-blue';
    } else if (missingReasons.length === 0) {
      generalState = 'complete';
      statusLabel = 'COMPLETO';
      statusSubtitle = 'Listo para cierre grupal';
      statusBadgeClass = 'status-completed';
    }

    return {
      studentId: String(studentId),
      generalState,
      isComplete: isAcademicallyComplete,
      isAcademicallyComplete,
      isReadyForGroupClose: Boolean(missingReasons.length === 0 && !isClosed && !isPublished),
      isClosed,
      isPublished,
      statusLabel,
      statusSubtitle,
      statusBadgeClass,
      missingReasons,
      primaryReason: missingReasons[0] || '',
      evalData,
      desemp,
      msg,
      cStatus,
      lockState,
      jointState,
      missingFields,
      unauthorizedFields,
      anyReviewNeeded,
      all4AuthorizedValid,
      exactAvgVal: all4AuthorizedValid ? (exactSum / 4) : null,
      officialAvgVal: all4AuthorizedValid ? (officialSum / 4) : null,
      isSynced
    };
  }

  /**
   * TÍTULO: Evaluación de avance académico, cierre grupal y preparación de entrega a tutores
   * NOMBRE TÉCNICO: evaluateGroupDeliveryReadiness
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
   * QUÉ HACE:
   *   Evalúa al 100% del padrón autorizado (sin alteración por filtros visuales ni constantes fijas)
   *   calculando:
   *   - Avance académico real (alumnos en estado COMPLETO + CERRADO + PUBLICADO, sin duplicidades)
   *     y porcentaje formateado hasta 2 decimales (p. ej. 1 de 35 = 2.86%).
   *   - Habilitación exclusiva de «Cierre grupal» (100% completos y sincronizados con servidor).
   *   - Bloqueo estricto de «Enviar calificaciones a tutores» mientras existan incompletos, cambios
   *     sin sincronizar, falta de cierre grupal o por corresponder la publicación real a la Etapa 7C.
   * PARA QUÉ SIRVE:
   *   Garantizar transparencia del avance real, cierre exclusivamente grupal y protección de Etapa 7B.
   * POR QUÉ SE CREÓ:
   *   Corregir el cálculo de avance y desacoplar el estado académico del cierre y de la sincronización.
   * PARÁMETROS: @param {number} [trimester=evalState.trimester] Trimestre escolar.
   * RESULTADO: @return {Object}
   * DEPENDENCIAS: getStudentsList, isTrimesterSyncedWithGoogleSheets, evaluateStudentReportReadiness, EvaluacionEngine.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   *   - 06/12/2026 (Modificación funcional — Etapa 7B): Conteo acumulado sin duplicidades (completo/cerrado/publicado),
   *     porcentaje con 2 decimales (2.86%), habilitación de cierre grupal y bloqueo de publicación Etapa 7B.
   */
  function evaluateGroupDeliveryReadiness(trimester = evalState.trimester) {
    const t = Number(trimester) || 1;
    const allStudents = getStudentsList() || [];
    const totalStudents = allStudents.length;
    const isSynced = isTrimesterSyncedWithGoogleSheets(t);
    const byStudentId = {};

    let completeOnlyCount = 0;
    let closedCount = 0;
    let publishedCount = 0;
    let incompleteCount = 0;
    let missingGradesCount = 0;
    let pendingAuthCount = 0;
    let pendingDesempCount = 0;
    let pendingMsgCount = 0;

    allStudents.forEach(s => {
      const r = evaluateStudentReportReadiness(s.id, t, isSynced);
      byStudentId[String(s.id)] = r;
      if (r.generalState === 'published') {
        publishedCount++;
      } else if (r.generalState === 'closed') {
        closedCount++;
      } else if (r.generalState === 'complete') {
        completeOnlyCount++;
      } else {
        incompleteCount++;
        if (r.missingFields.length > 0) missingGradesCount++;
        if (r.unauthorizedFields.length > 0 || r.anyReviewNeeded) pendingAuthCount++;
        if (!r.desemp.isComplete || r.desemp.isReviewed === false) pendingDesempCount++;
        if (!r.msg.isAllThreeComplete || !r.msg.isReviewed) pendingMsgCount++;
      }
    });

    // Avance académico acumulado: completos + cerrados + publicados (sin duplicidades)
    const completeCount = completeOnlyCount + closedCount + publishedCount;
    const rawPct = totalStudents > 0 ? (completeCount / totalStudents) * 100 : 0;
    const progressPctNumeric = totalStudents > 0 ? Number(rawPct.toFixed(2)) : 0;
    const progressPctDisplay = EvaluacionEngine.formatGradeTrim(progressPctNumeric, 2);

    const allAcademicComplete = Boolean(totalStudents > 0 && incompleteCount === 0);
    const allClosedOrPublished = Boolean(totalStudents > 0 && (closedCount + publishedCount) === totalStudents);
    const allPublished = Boolean(totalStudents > 0 && publishedCount === totalStudents);
    const canExecuteGroupClose = Boolean(allAcademicComplete && isSynced && !allClosedOrPublished);

    const scopeKey = getTrimesterKey(t);
    const confirmedScope = evalState.serverConfirmedBundleByScope?.[scopeKey] || null;
    const activeVer = (evalState.trimester === t && typeof evalState.syncVersion === 'number' && evalState.syncVersion > 0)
      ? evalState.syncVersion
      : ((confirmedScope && typeof confirmedScope.version === 'number') ? confirmedScope.version : (Number(evalState.syncVersions?.[scopeKey]) || 0));
    const hasValidServerVersion = Boolean(activeVer > 0);
    const hasTeacherAuth = Boolean(getAuthenticatedUser());
    const pubMeta = evalState.publicationStore?.[t] || null;
    const isRepublication = Boolean(pubMeta && pubMeta.publicada && !allPublished && allClosedOrPublished);

    // Requisitos estrictos Etapa 7C para habilitar publicación grupal (Sección 2)
    const canPublishGroup = Boolean(
      totalStudents > 0 &&
      allAcademicComplete &&
      isSynced &&
      allClosedOrPublished &&
      hasValidServerVersion &&
      hasTeacherAuth &&
      !allPublished
    );
    const isClosedAndSyncedFor7C = Boolean(totalStudents > 0 && allClosedOrPublished && isSynced);
    const isReadyForDelivery = canPublishGroup;

    let groupCloseBlockReason = '';
    if (totalStudents === 0) {
      groupCloseBlockReason = 'Sin padrón autorizado cargado.';
    } else if (allClosedOrPublished) {
      groupCloseBlockReason = 'El trimestre ya fue cerrado grupalmente para todo el padrón.';
    } else if (incompleteCount > 0) {
      groupCloseBlockReason = `Faltan ${incompleteCount} de ${totalStudents} alumnos por completar para habilitar el cierre grupal.`;
    } else if (!isSynced) {
      groupCloseBlockReason = 'Hay cambios pendientes de sincronizar con Google Sheets. Sincroniza antes de ejecutar el cierre grupal.';
    }

    let progressSummaryNote = '';
    if (totalStudents === 0) {
      progressSummaryNote = 'Sin padrón autorizado cargado.';
    } else if (incompleteCount > 0) {
      progressSummaryNote = `Faltan ${incompleteCount} de ${totalStudents} alumnos por completar.`;
    } else if (!isSynced) {
      progressSummaryNote = 'Todos los alumnos están completos; sincroniza con Google Sheets para habilitar el cierre grupal.';
    } else if (!allClosedOrPublished) {
      progressSummaryNote = 'Todos los alumnos están completos y sincronizados. Ya puedes ejecutar el cierre grupal.';
    } else if (allPublished) {
      const pVer = pubMeta?.publicacionVersion || 1;
      progressSummaryNote = `Todos los informes del grupo están publicados (versión v${pVer}).`;
    } else if (isRepublication) {
      progressSummaryNote = `Correcciones cerradas y sincronizadas. Listo para emitir la nueva publicación grupal v${(pubMeta?.publicacionVersion || 1) + 1}.`;
    } else {
      progressSummaryNote = 'Todos los informes del grupo están cerrados y sincronizados. Listo para publicación grupal a tutores.';
    }

    let deliveryBlockReason = '';
    if (totalStudents === 0) {
      deliveryBlockReason = 'Bloqueado: sin padrón autorizado cargado.';
    } else if (!hasTeacherAuth) {
      deliveryBlockReason = 'Bloqueado: se requiere sesión docente autorizada.';
    } else if (incompleteCount > 0) {
      deliveryBlockReason = `Bloqueado: faltan ${incompleteCount} de ${totalStudents} alumnos por completar.`;
    } else if (!isSynced) {
      deliveryBlockReason = 'Bloqueado: existen cambios pendientes de sincronizar con Google Sheets.';
    } else if (!allClosedOrPublished) {
      deliveryBlockReason = 'Bloqueado: ejecuta primero el Cierre grupal del trimestre.';
    } else if (!hasValidServerVersion) {
      deliveryBlockReason = 'Bloqueado: se requiere una versión consolidada válida en el servidor.';
    } else if (allPublished) {
      deliveryBlockReason = `Ya publicado (versión v${pubMeta?.publicacionVersion || 1}): no se requiere un segundo envío mientras no existan correcciones cerradas.`;
    }

    return {
      trimester: t,
      totalStudents,
      completeCount,
      completeOnlyCount,
      closedCount,
      publishedCount,
      incompleteCount,
      progressPct: progressPctDisplay,
      progressPctNumeric,
      isSynced,
      hasValidServerVersion,
      serverVersion: activeVer,
      hasTeacherAuth,
      allAcademicComplete,
      allClosedOrPublished,
      allPublished,
      canExecuteGroupClose,
      groupCloseBlockReason,
      progressSummaryNote,
      isClosedAndSyncedFor7C,
      canPublishGroup,
      isRepublication,
      pubMeta,
      isReadyForDelivery,
      blockReason: deliveryBlockReason,
      byStudentId
    };
  }

  /**
   * TÍTULO: Ventana contextual de desglose ponderado de calificación (reutiliza el motor existente)
   * NOMBRE TÉCNICO: openGradeBreakdownModal
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Muestra en un modal accesible el desglose ponderado completo de un alumno (rubros activos,
   *   ponderación %, calificación 0–10, % obtenido, aportación, origen/estado, exactas vs oficial,
   *   ajustes docentes y estado de cierre/autorización) con selector de los 4 campos formativos.
   * PARA QUÉ SIRVE:
   *   Sustituir la antigua pestaña redundante «Cálculo preliminar» por una consulta contextual ágil
   *   desde Captura grupal, Captura individual y Resumen general.
   * POR QUÉ SE CREÓ:
   *   Reutilizar renderWeightedBreakdownRowsHtml y preservar toda la transparencia del cálculo.
   * PARÁMETROS:
   *   @param {string} studentId Identificador del alumno.
   *   @param {string} [subject='Lenguajes'] Campo formativo inicial.
   *   @param {number} [trimester=evalState.trimester] Trimestre escolar.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: calculateStudentFullEvaluation, renderWeightedBreakdownRowsHtml, evaluateStudentReportReadiness.
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function openGradeBreakdownModal(studentId, subject = 'Lenguajes', trimester = evalState.trimester) {
    const t = Number(trimester) || 1;
    const student = (getStudentsList() || []).find(s => String(s.id) === String(studentId));
    if (!student) return;

    let modal = document.getElementById('evalGradeBreakdownModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'evalGradeBreakdownModal';
      modal.className = 'eval-modal-backdrop';
      modal.style.display = 'none';
      document.body.appendChild(modal);
    }

    const activeSubject = EVAL_FIELDS.includes(subject) ? subject : EVAL_FIELDS[0];
    const readiness = evaluateStudentReportReadiness(student.id, t);
    const evalData = readiness.evalData;
    const sub = evalData.subjects[activeSubject];
    const percentages = evalState.config?.porcentajes?.[t] || {};
    const num = resolveOfficialListNumber(student);
    const sName = resolveStudentDisplayName(student);
    const lockState = readiness.lockState;
    const subjBtnState = getSubjectAuthorizationButtonState(sub, lockState);

    const fieldTabsHtml = EVAL_FIELDS.map(f => {
      const fSub = evalData.subjects[f];
      const fVal = fSub.isAuthorized ? fSub.displayGrade : (fSub.isComplete ? EvaluacionEngine.formatGradeTrim(fSub.calculatedGrade, 2) : 'Pend.');
      return `
        <button type="button"
                class="btn small ${f === activeSubject ? 'primary' : ''}"
                data-action="eval-open-grade-breakdown"
                data-student-id="${escapeHtml(String(student.id))}"
                data-subject="${escapeHtml(f)}">
          ${escapeHtml(f.split(' ')[0])} (${escapeHtml(fVal)})
        </button>
      `;
    }).join('');

    const calcDisplay = sub.isComplete ? EvaluacionEngine.formatGradeTrim(sub.calculatedGrade, 3) : 'Pendiente';
    const adjDisplay = sub.isAdjusted ? EvaluacionEngine.formatGradeTrim(sub.manualAdjustment?.adjustedGrade, 3) : '—';
    const exactAuthDisplay = sub.isAuthorized ? EvaluacionEngine.formatGradeTrim(sub.exactAuthorizedGrade, 3) : 'Pendiente';
    const officialDisplay = sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? `Sug. ${sub.suggestedOfficialGrade}` : 'Pendiente');

    modal.innerHTML = `
      <div class="eval-modal-dialog" style="max-width: 760px;">
        <div class="eval-modal-header">
          <div>
            <h3 style="margin: 0; font-size: 16px;">📊 Desglose ponderado · #${num < 10 ? '0' + num : num} ${escapeHtml(sName)}</h3>
            <span class="muted" style="font-size: 12px;">Trimestre ${t} · Modalidad: <b>${escapeHtml((sub.mode || 'mixta').toUpperCase())}</b> · Estado del informe: <b>${escapeHtml(readiness.statusLabel)}</b></span>
          </div>
          <button type="button" class="eval-modal-close" id="evalBreakdownCloseBtn" aria-label="Cerrar">&times;</button>
        </div>
        <div class="eval-modal-body" style="overflow-y: auto; max-height: 70vh;">
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">${fieldTabsHtml}</div>
          <div class="eval-four-grades-strip" style="margin-bottom: 12px;">
            <div class="eval-grade-tier"><span class="eval-tier-label">Calculada exacta</span><b class="eval-tier-value">${calcDisplay}</b></div>
            <div class="eval-grade-tier ${sub.isAdjusted ? 'is-active' : ''}"><span class="eval-tier-label">Ajustada docente</span><b class="eval-tier-value">${adjDisplay}</b></div>
            <div class="eval-grade-tier ${sub.isAuthorized ? 'is-exact-auth' : ''}"><span class="eval-tier-label">Definitiva exacta</span><b class="eval-tier-value">${exactAuthDisplay}</b></div>
            <div class="eval-grade-tier ${sub.isAuthorized ? 'is-authorized' : ''}"><span class="eval-tier-label">Definitiva oficial</span><b class="eval-tier-value">${officialDisplay}</b></div>
          </div>
          <div class="eval-breakdown-scroll">
            <table class="eval-weighted-table">
              <thead>
                <tr>
                  <th>Rubro</th>
                  <th class="eval-col-num">Ponderación</th>
                  <th class="eval-col-num">Calif. obtenida</th>
                  <th class="eval-col-num">% obtenido</th>
                  <th class="eval-col-num">Aportación</th>
                  <th>Origen / Estado</th>
                </tr>
              </thead>
              <tbody>
                ${renderWeightedBreakdownRowsHtml(sub, percentages, { interactive: false, studentId: student.id, subject: activeSubject, isLocked: true, showZeroWeight: false })}
              </tbody>
            </table>
          </div>
          ${readiness.missingReasons.length > 0 ? `
            <div class="eval-pending-criteria-banner" style="margin-top: 12px;">
              <b>Pendientes del informe de este alumno:</b> ${escapeHtml(readiness.missingReasons.join(' · '))}.
            </div>
          ` : `
            <div class="eval-validation-alert success" style="margin-top: 12px;">
              ✓ Informe completo: 4 campos autorizados, 23 indicadores, 3 mensajes familiares, cierre confirmado y sincronizado.
            </div>
          `}
        </div>
        <div class="eval-modal-footer" style="gap: 8px; flex-wrap: wrap; justify-content: space-between;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${!lockState.isLocked ? `
              <button type="button" class="${escapeHtml(subjBtnState.cssClass)}"
                      data-action="eval-authorize-subject"
                      data-student-id="${escapeHtml(String(student.id))}"
                      data-field="${escapeHtml(activeSubject)}"
                      ${subjBtnState.disabled ? 'disabled' : ''}>
                ${escapeHtml(subjBtnState.label)}
              </button>
            ` : `
              <button type="button" class="btn small" data-action="eval-view-student-history" data-student-id="${escapeHtml(String(student.id))}">📜 Historial</button>
              <button type="button" class="btn small secondary" data-action="eval-open-reopen-modal" data-student-id="${escapeHtml(String(student.id))}">🔓 Reabrir</button>
            `}
          </div>
          <button type="button" class="btn primary" id="evalBreakdownOkBtn">Cerrar</button>
        </div>
      </div>
    `;

    const closeModal = () => { modal.style.display = 'none'; };
    modal.querySelector('#evalBreakdownCloseBtn')?.addEventListener('click', closeModal);
    modal.querySelector('#evalBreakdownOkBtn')?.addEventListener('click', closeModal);
    modal.style.display = 'flex';
  }

  /**
   * TÍTULO: Aviso informativo protegido de entrega grupal a tutores (Etapa 7B)
   * NOMBRE TÉCNICO: openGroupDeliveryStageNotice
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Muestra confirmación informativa cuando el grupo cumple el 100% de condiciones en Etapa 7B,
   *   manteniendo bloqueada la publicación real y protegiendo Portal Familiar hasta la Etapa 7C.
   * RESULTADO: @return {void}
   * HISTORIAL: - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  /**
   * TÍTULO: Aviso de etapa para entrega grupal protegida en Etapa 7B
   * NOMBRE TÉCNICO: openGroupDeliveryStageNotice
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
   * QUÉ HACE:
   *   Informa el motivo de bloqueo del botón único «Enviar calificaciones a tutores» y protege
   *   la publicación real hasta la Etapa 7C, sin publicar informes ni modificar el Portal Familiar.
   * RESULTADO: @return {void}
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   *   - 06/12/2026 (Modificación funcional — Etapa 7B): Mantenimiento estricto de bloqueo en Etapa 7B.
   */
  function openGroupDeliveryStageNotice() {
    openGroupPublishModal();
  }

  /**
   * TÍTULO: Renderizado de la pestaña principal independiente Resumen general
   * NOMBRE TÉCNICO: renderResumenGeneralTab
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
   * QUÉ HACE:
   *   Construye la única interfaz de Resumen general del módulo: barra de filtros en línea (Vista,
   *   Estado con los 4 estados institucionales, Búsqueda por nombre/No.), indicador de avance académico
   *   real calculado sobre el 100% del padrón autorizado (sin alterarse por filtros), botón único de
   *   entrega grupal bloqueado en Etapa 7B («Enviar calificaciones a tutores»), cierre exclusivamente
   *   grupal y tabla de 10 columnas.
   * PARA QUÉ SIRVE:
   *   Centralizar revisión, autorización, cierre grupal, impresión y preparación de entrega grupal.
   * POR QUÉ SE CREÓ:
   *   Retirar Resumen general de Captura grupal/individual y promoverlo como pestaña principal.
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: getStudentsList, evaluateGroupDeliveryReadiness, renderMatrizResumen, ensureReorganizedModuleNavigation.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   *   - 06/12/2026 (Modificación funcional — Etapa 7B): Avance académico con 2 decimales (2.86%),
   *     filtro de 4 estados (Incompletos, Completos, Cerrados, Publicados) y bloqueo de entrega en Etapa 7B.
   */
  function renderResumenGeneralTab() {return paintOnceJ(renderResumenGeneralTabBodyJ);}
  function renderResumenGeneralTabBodyJ() {
    ensureReorganizedModuleNavigation();
    const tabEl = document.getElementById('evalTabResumenGeneral');
    if (!tabEl) return;

    const t = evalState.trimester;
    const allStudents = [...(getStudentsList() || [])].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const deliveryReadiness = evaluateGroupDeliveryReadiness(t);

    if (!document.getElementById('evalResumenGeneralShell')) {
      tabEl.innerHTML = `
        <div class="eval-grupal-container" id="evalResumenGeneralShell">
          <article class="panel eval-grupal-toolbar-panel eval-resumen-toolbar-panel">
            <div class="eval-resumen-delivery-banner" id="evalResumenDeliveryBanner"></div>
            <div class="eval-grupal-toolbar-bottom eval-resumen-filters-row">
              <div class="eval-filter-group eval-inline-control">
                <span class="eval-inline-prefix">Vista:</span>
                <select id="evalResumenTabDisplaySelect" class="input compact-input" aria-label="Visualización de calificaciones">
                  <option value="both">Ambas (Exactas y Oficiales)</option>
                  <option value="exact">Solo exactas (hasta 3 dec.)</option>
                  <option value="official">Solo oficiales (5–10)</option>
                </select>
              </div>
              <div class="eval-filter-group eval-inline-control">
                <span class="eval-inline-prefix">Estado:</span>
                <select id="evalResumenTabStatusSelect" class="input compact-input" aria-label="Filtrar estado de alumno">
                  <option value="all">Todos los estados</option>
                  <option value="incomplete">Incompletos</option>
                  <option value="complete">Completos</option>
                  <option value="closed">Cerrados</option>
                  <option value="published">Publicados</option>
                </select>
              </div>
              <div class="eval-filter-group eval-inline-control eval-inline-search">
                <input id="evalResumenTabSearchInput" class="input compact-input" placeholder="🔍 Buscar alumno (nombre o No.)…">
              </div>
              <span class="badge" id="evalResumenCountBadge" style="margin-left: auto;">0 de 0 alumnos</span>
            </div>
          </article>
          <article class="panel eval-grupal-table-panel">
            <div class="eval-matrix-table-wrap" id="evalResumenGeneralTableWrap"></div>
          </article>
        </div>
      `;

      document.getElementById('evalResumenTabDisplaySelect')?.addEventListener('change', e => {
        evalState.resumenDisplayMode = e.target.value || 'both';
        renderResumenGeneralTab();
      });
      document.getElementById('evalResumenTabStatusSelect')?.addEventListener('change', e => {
        evalState.resumenStatusFilter = e.target.value || 'all';
        renderResumenGeneralTab();
      });
      document.getElementById('evalResumenTabSearchInput')?.addEventListener('input', e => {
        evalState.resumenSearch = (e.target.value || '').trim().toLowerCase();
        renderResumenGeneralTab();
      });
    }

    const dispSel = document.getElementById('evalResumenTabDisplaySelect');
    const stSel = document.getElementById('evalResumenTabStatusSelect');
    const qInp = document.getElementById('evalResumenTabSearchInput');
    if (dispSel) dispSel.value = evalState.resumenDisplayMode || 'both';
    if (stSel) stSel.value = evalState.resumenStatusFilter || 'all';
    if (qInp && qInp.value.trim().toLowerCase() !== (evalState.resumenSearch || '')) {
      qInp.value = evalState.resumenSearch || '';
    }

    // Banner de avance académico grupal y botón único de publicación grupal (Etapa 7C)
    const bannerEl = document.getElementById('evalResumenDeliveryBanner');
    if (bannerEl) {
      const canPub = deliveryReadiness.canPublishGroup;
      const isPublishedAll = deliveryReadiness.allPublished;
      const pubMeta = deliveryReadiness.pubMeta;
      const syncLabel = deliveryReadiness.isSynced ? '✓ Sincronizado con Google Sheets' : '● Pendiente de sincronizar con Google Sheets';
      const extraStatusCounters =
        (deliveryReadiness.closedCount > 0 ? ` · Cerrados: <b style="color:#1d4ed8;">${deliveryReadiness.closedCount}</b>` : '') +
        (deliveryReadiness.publishedCount > 0 ? ` · Publicados: <b style="color:#15803d;">${deliveryReadiness.publishedCount}</b>` : '');

      let pubMetaChipHtml = '';
      if (pubMeta && pubMeta.publicada) {
        const pubDateFmt = pubMeta.publicadoEn
          ? new Date(pubMeta.publicadoEn).toLocaleString('es-MX', { timeZone: 'America/Cancun', dateStyle: 'short', timeStyle: 'short' })
          : '—';
        if (isPublishedAll) {
          pubMetaChipHtml = `<span class="eval-pub-meta-chip" id="evalGroupPublishedMeta">✓ Publicado v${pubMeta.publicacionVersion} · ${pubMeta.totalPublicados || deliveryReadiness.publishedCount} informes · ${escapeHtml(pubDateFmt)} · ${escapeHtml(pubMeta.publicadoPor || '')}</span>`;
        } else {
          pubMetaChipHtml = `<span class="eval-pub-meta-chip is-repub-notice" id="evalGroupPublishedMeta">ℹ️ Versión visible vigente: v${pubMeta.publicacionVersion} (${escapeHtml(pubDateFmt)}) · Las correcciones no alteran lo publicado hasta confirmar una nueva publicación grupal.</span>`;
        }
      }

      let btnClass = 'eval-btn-deliver-blocked';
      let btnState = 'blocked';
      let btnLabel = '🔒 Enviar calificaciones a tutores';
      let stagePillText = deliveryReadiness.incompleteCount > 0
        ? `Bloqueado · Faltan ${deliveryReadiness.incompleteCount}`
        : (!deliveryReadiness.isSynced
          ? 'Bloqueado · Sin sincronizar'
          : (!deliveryReadiness.allClosedOrPublished
            ? 'Bloqueado · Falta cierre grupal'
            : 'Bloqueado · Sin versión'));
      let btnDisabledAttr = 'disabled aria-disabled="true"';
      let btnTitle = deliveryReadiness.blockReason;

      if (isPublishedAll) {
        const pubV = pubMeta?.publicacionVersion || 1;
        btnClass = 'eval-btn-deliver-published';
        btnState = 'published';
        btnLabel = `✓ Publicado (v${pubV})`;
        stagePillText = `${deliveryReadiness.publishedCount}/${deliveryReadiness.totalStudents} publicados`;
        btnDisabledAttr = 'disabled aria-disabled="true"';
        btnTitle = deliveryReadiness.blockReason;
      } else if (canPub) {
        const nextPubV = (pubMeta?.publicacionVersion || 0) + 1;
        btnClass = 'eval-btn-deliver-ready';
        btnState = 'ready';
        btnLabel = deliveryReadiness.isRepublication
          ? `✓ Enviar calificaciones a tutores`
          : '✓ Enviar calificaciones a tutores';
        stagePillText = deliveryReadiness.isRepublication ? `Nueva publicación v${nextPubV}` : 'Listo para publicar';
        btnDisabledAttr = '';
        btnTitle = deliveryReadiness.isRepublication
          ? `Abrir confirmación para emitir la nueva publicación grupal v${nextPubV}`
          : 'Abrir ventana de confirmación para publicación grupal a tutores';
      }

      bannerEl.innerHTML = `
        <div class="eval-delivery-progress-col">
          <div class="eval-delivery-headline">
            <strong id="evalGroupDeliveryHeadline">${deliveryReadiness.completeCount} de ${deliveryReadiness.totalStudents} alumnos completos — ${deliveryReadiness.progressPct}% de avance</strong>
            <span class="eval-delivery-sync-chip ${deliveryReadiness.isSynced ? 'is-synced' : 'is-pending'}">${syncLabel}</span>
          </div>
          <div class="eval-progress-bar-bg" style="height: 8px; margin: 6px 0 4px;">
            <div class="eval-progress-bar-fill ${deliveryReadiness.allAcademicComplete ? 'is-ready-green' : ''}" style="width: ${deliveryReadiness.progressPctNumeric}%;"></div>
          </div>
          <div class="eval-delivery-meta">
            <span>Total: <b>${deliveryReadiness.totalStudents}</b> · Completos: <b style="color:#15803d;">${deliveryReadiness.completeCount}</b> · Incompletos: <b style="color:#b45309;">${deliveryReadiness.incompleteCount}</b>${extraStatusCounters}</span>
            <span class="${deliveryReadiness.incompleteCount === 0 && deliveryReadiness.isSynced ? 'eval-delivery-ready-note' : 'eval-delivery-block-note'}" id="evalGroupProgressNote">${escapeHtml(deliveryReadiness.progressSummaryNote)}</span>
            ${pubMetaChipHtml}
          </div>
        </div>
        <div class="eval-delivery-cta-col">
          <button type="button"
                  id="evalBtnDeliverToTutors"
                  class="btn ${btnClass}"
                  data-delivery-state="${btnState}"
                  data-publication-version="${pubMeta?.publicacionVersion || 0}"
                  data-action="eval-open-group-publish-modal"
                  ${btnDisabledAttr}
                  title="${escapeHtml(btnTitle)}">
            ${btnLabel}
            <span class="eval-stage-pill ${canPub ? 'is-ready' : ''}">${escapeHtml(stagePillText)}</span>
          </button>
        </div>
      `;
    }

    // Filtrar vista visual (nunca altera deliveryReadiness)
    const q = evalState.resumenSearch || '';
    const stFilter = evalState.resumenStatusFilter || 'all';
    const filtered = allStudents.filter(s => {
      const num = resolveOfficialListNumber(s);
      const name = String(resolveStudentDisplayName(s)).toLowerCase();
      if (q) {
        const matchesName = name.includes(q);
        const matchesNum = String(num) === q || `${num < 10 ? '0' + num : num}` === q;
        if (!matchesName && !matchesNum) return false;
      }
      const r = deliveryReadiness.byStudentId[String(s.id)];
      if (stFilter === 'incomplete' && r?.generalState !== 'incomplete') return false;
      if (stFilter === 'complete' && r?.generalState !== 'complete') return false;
      if (stFilter === 'closed' && r?.generalState !== 'closed') return false;
      if (stFilter === 'published' && r?.generalState !== 'published') return false;
      return true;
    });

    const countBadge = document.getElementById('evalResumenCountBadge');
    if (countBadge) countBadge.textContent = `${filtered.length} de ${allStudents.length} alumnos`;

    const tableWrap = document.getElementById('evalResumenGeneralTableWrap');
    if (!tableWrap) return;

    if (!allStudents.length) {
      const msg = evalState.sourcesState?.students === 'loading'
        ? '⏳ Cargando padrón oficial desde Google Sheets…'
        : 'No hay alumnos activos disponibles en el padrón autorizado.';
      tableWrap.innerHTML = `<p class="muted" style="padding: 24px; text-align: center;">${msg}</p>`;
      return;
    }

    if (!filtered.length) {
      tableWrap.innerHTML = `
        <div class="eval-empty-filter-state">
          <div class="eval-empty-filter-icon">🔎</div>
          <div class="eval-empty-filter-title">0 alumnos coinciden con los filtros de Resumen general</div>
          <p class="eval-empty-filter-desc">El filtro visual no altera la elegibilidad grupal del padrón (${deliveryReadiness.completeCount} de ${deliveryReadiness.totalStudents} completos).</p>
          <button type="button" class="btn small primary" data-action="eval-clear-resumen-filters">Ver todos los alumnos</button>
        </div>
      `;
      return;
    }

    renderMatrizResumen(tableWrap, filtered, t, deliveryReadiness);
  }

  /**
   * TÍTULO: Renderizado de la tabla de 10 columnas de Resumen General
   * NOMBRE TÉCNICO: renderMatrizResumen
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Renderiza la tabla de 10 columnas en orden oficial de lista con calificaciones exactas/oficiales
   *   sin ceros innecesarios, medallas del Cuadro de Honor, acceso contextual al desglose ponderado,
   *   enlaces directos a criterios/indicadores/mensajes pendientes y estado simplificado Completo/Incompleto
   *   con motivos específicos, acciones de revisión y cero botones de entrega individual.
   * PARÁMETROS:
   *   @param {HTMLElement} container
   *   @param {Array} studentsList
   *   @param {number} trimester
   *   @param {Object} [precomputedDelivery]
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evaluateGroupDeliveryReadiness, buildHonorRollLookupMap, getGroupAuthorizationState.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Promoción a pestaña principal con estado
   *     Completo/Incompleto estricto, acceso al desglose contextual y entrega exclusivamente grupal.
   */
  function renderMatrizResumen(container, studentsList, trimester, precomputedDelivery = null) {
    const t = trimester;
    const displayMode = evalState.resumenDisplayMode || 'both';
    const highPrec = Boolean(evalState.resumenHighPrecision);
    const { report: hrReport, byStudentId: honorMap } = buildHonorRollLookupMap(t);
    const delivery = precomputedDelivery || evaluateGroupDeliveryReadiness(t);
    const grpAuthState = getGroupAuthorizationState(getStudentsList() || studentsList, t);

    const statusBadgeClass = hrReport.status === 'definitivo' ? 'status-completed' : 'status-review';
    const showPrecBtn = Boolean(hrReport.hasVisualTieAt3 || hrReport.hasVisualTieResolvedByPrecision || highPrec);

    const hrBannerHtml = `
      <div class="eval-resumen-honor-strip">
        <div class="eval-resumen-honor-left">
          <span class="eval-status-pill ${statusBadgeClass}" style="font-size: 11px;">
            🏆 Cuadro de Honor: ${hrReport.statusLabel}
          </span>
          <span class="muted" style="font-size: 12px;">
            ${escapeHtml(hrReport.statusReason)}
          </span>
          ${hrReport.hasUnresolvedTop3Tie ? '<span class="eval-honor-tie-badge" style="margin-left: 4px;">⚠️ Empate real en Top 3</span>' : ''}
          ${showPrecBtn ? `
            <button type="button" class="btn small" data-action="eval-toggle-resumen-precision" title="Consultar precisión interna completa (6 decimales)">
              ${highPrec ? 'Ver 3 dec.' : 'Precisión 6 dec.'}
            </button>
          ` : ''}
        </div>
        <div class="eval-resumen-honor-right">
          <button type="button"
                  id="evalBtnResumenAuthGroup"
                  class="${escapeHtml(grpAuthState.cssClass)}"
                  data-action="eval-authorize-group"
                  data-auth-state="${escapeHtml(grpAuthState.state)}"
                  ${grpAuthState.disabled ? 'disabled aria-disabled="true"' : ''}
                  title="${escapeHtml(grpAuthState.title)}">
            ${escapeHtml(grpAuthState.label)}
          </button>
          <button type="button"
                  id="evalBtnResumenGroupClose"
                  class="btn small ${delivery.allClosedOrPublished ? 'eval-btn-group-close-done' : (delivery.canExecuteGroupClose ? 'eval-btn-group-close-ready' : 'secondary')}"
                  data-action="eval-open-group-close-modal"
                  data-group-close-state="${delivery.allClosedOrPublished ? 'closed' : (delivery.canExecuteGroupClose ? 'ready' : 'blocked')}"
                  ${delivery.canExecuteGroupClose ? '' : 'disabled aria-disabled="true"'}
                  title="${escapeHtml(delivery.canExecuteGroupClose ? 'Ejecutar cierre grupal del trimestre completo (trimestre_completo)' : delivery.groupCloseBlockReason)}">
            ${delivery.allClosedOrPublished
              ? `✓ Cerrado (${delivery.closedCount + delivery.publishedCount}/${delivery.totalStudents})`
              : (delivery.canExecuteGroupClose
                ? '🔒 Cierre grupal'
                : (delivery.incompleteCount > 0
                  ? `🔒 Cierre grupal (faltan ${delivery.incompleteCount})`
                  : '🔒 Cierre grupal (sin sincronizar)'))}
          </button>
          <button type="button"
                  id="evalBtnGrupalPrint"
                  class="btn small"
                  data-action="eval-open-print-modal"
                  title="Configurar vista previa e imprimir lista de calificaciones del grupo">
            🖨️ Imprimir lista
          </button>
          <button type="button"
                  class="btn small"
                  data-action="eval-view-trimester-history"
                  title="Consultar historial de versiones y cierres del trimestre">
            📜 Historial
          </button>
        </div>
      </div>
    `;

    let html = `
      ${hrBannerHtml}
      <table class="eval-tracking-table eval-matrix-table eval-resumen-compact-table" id="evalResumenMatrixTable">
        <thead>
          <tr>
            <th class="eval-sticky-col eval-sticky-no" style="width: 44px; text-align: center;">No.</th>
            <th class="eval-sticky-col eval-sticky-name" style="min-width: 156px;">Nombre del alumno</th>
            <th style="text-align: center; min-width: 72px;">Lenguajes</th>
            <th style="text-align: center; min-width: 78px;">Saberes y P. C.</th>
            <th style="text-align: center; min-width: 78px;">Ética, Nat. y Soc.</th>
            <th style="text-align: center; min-width: 78px;">De lo Hum. y Com.</th>
            <th style="text-align: center; min-width: 98px;">Promedio general<div class="eval-th-sub">${displayMode === 'official' ? 'Oficial' : (highPrec ? '6 dec. · Ofic.' : 'Exacto · Ofic.')}</div></th>
            <th style="text-align: center; min-width: 102px;">Desempeño integral</th>
            <th style="text-align: center; min-width: 98px;">Mensajes familiares</th>
            <th style="text-align: center; min-width: 175px;">Estado general</th>
          </tr>
        </thead>
        <tbody id="evalResumenTableBody">
    `;

    studentsList.forEach(s => {
      const num = resolveOfficialListNumber(s);
      const name = escapeHtml(resolveStudentDisplayName(s));
      const r = delivery.byStudentId[String(s.id)] || evaluateStudentReportReadiness(s.id, t);
      const evalData = r.evalData;
      const lockState = r.lockState;
      const jointState = r.jointState;
      const honor = honorMap[String(s.id)] || null;
      const desemp = r.desemp;
      const msg = r.msg;

      const subCells = EVAL_FIELDS.map(f => {
        const sub = evalData.subjects[f];
        const needsRev = Boolean(sub.scaleReview?.requiresReview);
        const exactNum = sub.isAuthorized && sub.exactAuthorizedGrade !== null
          ? sub.exactAuthorizedGrade
          : (sub.isComplete ? (sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade) : null);
        const exactTxt = exactNum !== null ? EvaluacionEngine.formatGradeTrim(exactNum, 3) : 'Pend.';
        const officialTxt = sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? `${sub.suggestedOfficialGrade}` : 'Pend.');
        const color = needsRev ? '#b45309' : (sub.isAuthorized ? '#15803d' : (sub.isComplete ? 'var(--navy)' : '#b45309'));

        if (!sub.isComplete) {
          return `
            <td style="text-align: center;">
              <button type="button" class="eval-pending-link-pill"
                      data-action="eval-jump-to-pending"
                      data-target-subview="criterios"
                      data-subject="${escapeHtml(f)}"
                      data-student-id="${escapeHtml(String(s.id))}"
                      title="Ir a capturar ${escapeHtml(f)} para ${name} (Trimestre ${t})">
                Pend.
              </button>
            </td>
          `;
        }

        let cellInner = '';
        if (displayMode === 'exact') {
          cellInner = `<div>${exactTxt}${needsRev ? ' ⚠️' : ''}</div>` + (!sub.isAuthorized ? '<div class="eval-grupal-micro">Sin aut.</div>' : '');
        } else if (displayMode === 'official') {
          cellInner = `<div>${sub.isAuthorized ? officialTxt : `Sug. ${officialTxt}`}${needsRev ? ' ⚠️' : ''}</div>`;
        } else {
          cellInner = `<div>${sub.isAuthorized ? officialTxt : `Sug. ${officialTxt}`}${needsRev ? ' ⚠️' : ''}</div><div class="eval-grupal-micro">${exactTxt}</div>`;
        }

        return `
          <td style="text-align: center; font-weight: 800; color: ${color};">
            <button type="button"
                    class="eval-resumen-grade-btn"
                    data-action="eval-open-grade-breakdown"
                    data-student-id="${escapeHtml(String(s.id))}"
                    data-subject="${escapeHtml(f)}"
                    style="color: ${color};"
                    title="${escapeHtml(f)} · Exacta: ${exactTxt} · Oficial: ${officialTxt} (clic para ver desglose ponderado)">
              ${cellInner}
            </button>
          </td>
        `;
      }).join('');

      let avgCellHtml = '<span class="muted" style="font-size: 11px;">Pendiente</span>';
      if (r.exactAvgVal !== null) {
        const displayExact = highPrec
          ? EvaluacionEngine.formatGrade(r.exactAvgVal, 6)
          : EvaluacionEngine.formatGradeTrim(r.exactAvgVal, 3);
        const displayOfficial = EvaluacionEngine.formatGradeTrim(r.officialAvgVal, 2);
        const fullExactTitle = `Precisión interna completa: ${EvaluacionEngine.formatGrade(r.exactAvgVal, 6)} · Oficial: ${EvaluacionEngine.formatGrade(r.officialAvgVal, 2)}`;
        const medalHtml = honor
          ? `<span class="eval-resumen-medal eval-medal-${honor.tierClass}" title="${escapeHtml(honor.label)} (${hrReport.statusLabel})${honor.isRealTie ? ' · Empate real' : ''} · ${fullExactTitle}">${honor.medal}</span>`
          : '';
        const tieTag = honor?.isRealTie
          ? '<div class="eval-grupal-micro" style="color:#9a3412; font-weight:700;">Empate real</div>'
          : ((honor?.visualTieAt3 || honor?.visualTieResolved)
            ? `<div class="eval-grupal-micro" style="color:#0d8389;">6 dec: ${EvaluacionEngine.formatGrade(r.exactAvgVal, 6)}</div>`
            : '');

        if (displayMode === 'exact') {
          avgCellHtml = `<div class="eval-resumen-avg-wrap" title="${fullExactTitle}">${medalHtml}<b>${displayExact}</b></div>${tieTag}`;
        } else if (displayMode === 'official') {
          avgCellHtml = `<div class="eval-resumen-avg-wrap" title="${fullExactTitle}">${medalHtml}<b style="color:var(--teal);">${displayOfficial}</b></div>${tieTag}`;
        } else {
          avgCellHtml = `<div class="eval-resumen-avg-wrap" title="${fullExactTitle}">${medalHtml}<b>${displayExact}</b></div><div class="eval-grupal-micro" style="color:var(--teal);">Ofic: ${displayOfficial}</div>${tieTag}`;
        }
      } else if (r.missingFields.length === 0 && !r.anyReviewNeeded) {
        avgCellHtml = '<span class="muted" style="font-size: 11px;" title="Requiere autorización de los 4 campos para emitir promedio definitivo">Provisional</span>';
      }

      // Columna Desempeño integral (clic directo si pendiente)
      const desempCellHtml = (desemp.isComplete && desemp.isReviewed !== false)
        ? `<span class="eval-fulfill-pill is-done" title="23 de 23 indicadores valorados y revisados">✓ Completo</span>`
        : `<button type="button" class="eval-pending-link-pill" data-action="eval-jump-to-pending" data-target-subview="desempeno" data-student-id="${escapeHtml(String(s.id))}" title="Completar desempeño integral de ${name}">${desemp.isComplete ? 'Revisar 23/23' : `${desemp.completedCount}/23 ind.`}</button>`;

      // Columna Mensajes familiares (clic directo si pendiente)
      const msgCellHtml = msg.isAllThreeComplete
        ? `<span class="eval-fulfill-pill is-done" title="3 de 3 mensajes redactados dentro del límite de 245 caracteres">✓ Completo</span>`
        : (msg.filledCount > 0 && !msg.anyOverLimit
          ? `<button type="button" class="eval-pending-link-pill is-partial" data-action="eval-jump-to-pending" data-target-subview="mensajes" data-student-id="${escapeHtml(String(s.id))}" title="Completar mensajes familiares de ${name}">${msg.filledCount}/3 mensajes</button>`
          : `<button type="button" class="eval-pending-link-pill" data-action="eval-jump-to-pending" data-target-subview="mensajes" data-student-id="${escapeHtml(String(s.id))}" title="Redactar mensajes familiares de ${name}">${msg.anyOverLimit ? '⚠️ Límite 245' : '0/3 mensajes'}</button>`);

      // Columna Estado general con 4 estados diferenciados (INCOMPLETO gris, COMPLETO verde, CERRADO azul, PUBLICADO verde)
      const reasonsTooltip = r.generalState === 'incomplete'
        ? `Requisitos pendientes: ${r.missingReasons.join(' · ')}`
        : (r.generalState === 'complete'
          ? 'Todos los requisitos académicos están completos. Listo para cierre grupal.'
          : (r.generalState === 'closed'
            ? 'Evaluación cerrada grupalmente y bloqueada contra ediciones.'
            : 'Informe publicado y entregado a los tutores.'));

      let primaryBadgeHtml = `<span class="eval-status-pill ${r.statusBadgeClass}" data-report-state="${r.generalState}" style="font-size: 11px;" title="${escapeHtml(reasonsTooltip)}">${r.statusLabel}</span>`;

      let actionBtnHtml = '';
      if (lockState.isPublished || lockState.isLocked) {
        const lockTip = lockState.isPublished
          ? 'Evaluación publicada · Reapertura justificada para corrección'
          : 'Evaluación cerrada · Reapertura justificada';
        actionBtnHtml = `<button type="button" class="eval-discrete-detail-btn" data-action="eval-open-reopen-modal" data-student-id="${escapeHtml(String(s.id))}" title="${lockTip}">🔓</button>`;
      } else if (r.missingFields.length === 0 && !r.anyReviewNeeded && jointState.state === 'pending_auth') {
        const hasReauth = r.unauthorizedFields.some(f => evalData.subjects[f]?.fieldData?.needsReauthorization);
        actionBtnHtml = `<button type="button" class="btn small primary eval-resumen-auth-btn" data-action="eval-authorize-student" data-id="${escapeHtml(String(s.id))}" title="${escapeHtml(jointState.title)}">${hasReauth ? 'Reautorizar' : `Autorizar (${jointState.pendingAuthFields.length})`}</button>`;
      }

      const subtitleClass = r.generalState === 'complete'
        ? 'is-ready-close'
        : (r.generalState === 'closed'
          ? 'is-closed-note'
          : (r.generalState === 'published' ? 'is-published-note' : ''));
      const reasonMicroHtml = r.statusSubtitle
        ? `<div class="eval-resumen-reason-micro ${subtitleClass}" title="${escapeHtml(reasonsTooltip)}">${escapeHtml(r.statusSubtitle)}</div>`
        : '';

      html += `
        <tr class="eval-tr-student ${honor ? 'eval-tr-honor-' + honor.tierClass : ''}" data-student-id="${escapeHtml(String(s.id))}" data-report-complete="${r.isAcademicallyComplete ? '1' : '0'}" data-report-state="${r.generalState}">
          <td class="eval-sticky-col eval-sticky-no" style="text-align: center; font-weight: 800; color: var(--navy);">${num < 10 ? '0' + num : num}</td>
          <td class="eval-sticky-col eval-sticky-name" style="font-weight: 700; color: var(--navy);">${name}</td>
          ${subCells}
          <td style="text-align: center; color: var(--navy); font-size: 13px;">${avgCellHtml}</td>
          <td style="text-align: center;">${desempCellHtml}</td>
          <td style="text-align: center;">${msgCellHtml}</td>
          <td style="text-align: center;">
            <div class="eval-resumen-status-stack">
              <div class="eval-resumen-status-cell">
                ${primaryBadgeHtml}
                ${actionBtnHtml}
                <button type="button" class="eval-discrete-detail-btn" data-action="eval-open-grade-breakdown" data-student-id="${escapeHtml(String(s.id))}" data-subject="Lenguajes" title="Consultar desglose ponderado de ${name}" aria-label="Ver desglose de ${name}">
                  🔎
                </button>
              </div>
              ${reasonMicroHtml}
            </div>
          </td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
  }

  /**
   * TÍTULO: Navegación tipo Excel, seguimiento de celda activa y pegado directo en la matriz grupal
   * NOMBRE TÉCNICO: attachMatrixKeyboardNavigation
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Conecta navegación rápida por teclado (Tab, Shift+Tab, Enter, Shift+Enter, Flechas,
   *   Escape para cancelar edición sin borrar valor anterior), selección automática al enfocar,
   *   resaltado de fila/columna/celda activa, salto automático de celdas bloqueadas o de solo
   *   lectura, actualización en tiempo real en sitio y pegado directo de bloques desde Excel/Sheets
   *   respetando estrictamente los IDs oficiales de las filas visibles.
   * PARÁMETROS: @param {HTMLElement} container
   * RESULTADO: @return {void}
   * DEPENDENCIAS: highlightMatrixCell, applyGrupalRubricValue, refreshGrupalRowInPlace.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial básica.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Navegación Excel completa, distinción
   *     navegación vs edición, Escape, crosshair visual, salto de bloqueadas y pegado directo seguro.
   */
  function attachMatrixKeyboardNavigation(container) {
    const table = container.querySelector('#evalMatrixTable');
    if (!table) return;
    const allInputs = [...table.querySelectorAll('.eval-cell-input:not(:disabled)')];

    const findEditableInput = (row, col) => {
      return table.querySelector(`.eval-cell-input:not(:disabled)[data-row="${row}"][data-col="${col}"]`);
    };

    const moveFocus = (startRow, startCol, dRow, dCol, wrapHorizontal = false) => {
      const rows = [...table.querySelectorAll('tbody tr.eval-tr-student')].length;
      const cols = [...table.querySelectorAll('thead th.eval-th-col')].length || 4;
      if (rows === 0 || cols === 0) return;

      if (wrapHorizontal) {
        const idx = allInputs.findIndex(el => parseInt(el.dataset.row, 10) === startRow && parseInt(el.dataset.col, 10) === startCol);
        if (idx >= 0) {
          const nextIdx = idx + (dCol > 0 ? 1 : -1);
          if (nextIdx >= 0 && nextIdx < allInputs.length) {
            allInputs[nextIdx].focus();
          }
        }
        return;
      }

      let r = startRow + dRow;
      let c = startCol + dCol;
      while (r >= 0 && r < rows && c >= 0 && c < cols) {
        const candidate = findEditableInput(r, c);
        if (candidate) {
          candidate.focus();
          return;
        }
        r += dRow;
        c += dCol;
      }
    };

    const commitInputValue = (input) => {
      if (input.dataset.cancelled === '1') {
        input.dataset.cancelled = '0';
        return;
      }
      const prevVal = input.dataset.prevValue ?? '';
      const curVal = input.value.trim();
      if (curVal === prevVal) return;

      const studentId = input.dataset.studentId;
      const field = input.dataset.field;
      const criterion = input.dataset.criterion || 'examen';
      const res = applyGrupalRubricValue(studentId, field, criterion, curVal, evalState.trimester);
      if (!res.ok) {
        if (typeof toast === 'function') toast(res.error, true);
        input.value = prevVal;
        return;
      }
      input.dataset.prevValue = curVal;
      input.dataset.editing = 'false';
      const tr = input.closest('tr');
      refreshGrupalRowInPlace(tr, studentId, field, evalState.trimester);
    };

    allInputs.forEach(input => {
      input.addEventListener('focus', () => {
        input.dataset.prevValue = input.value.trim();
        input.dataset.editing = 'false';
        input.dataset.cancelled = '0';
        const r = parseInt(input.dataset.row, 10);
        const c = parseInt(input.dataset.col, 10);
        highlightMatrixCell(table, r, c);
        requestAnimationFrame(() => {
          try { input.select(); } catch (_) {}
        });
      });

      input.addEventListener('input', () => {
        input.dataset.editing = 'true';
      });

      input.addEventListener('blur', () => {
        commitInputValue(input);
      });

      input.addEventListener('keydown', e => {
        const r = parseInt(input.dataset.row, 10);
        const c = parseInt(input.dataset.col, 10);

        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          input.dataset.cancelled = '1';
          input.value = input.dataset.prevValue ?? '';
          input.dataset.editing = 'false';
          try { input.select(); } catch (_) {}
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          commitInputValue(input);
          moveFocus(r, c, e.shiftKey ? -1 : 1, 0, false);
          return;
        }

        if (e.key === 'Tab') {
          e.preventDefault();
          commitInputValue(input);
          moveFocus(r, c, 0, e.shiftKey ? -1 : 1, true);
          return;
        }

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          commitInputValue(input);
          moveFocus(r, c, 1, 0, false);
          return;
        }

        if (e.key === 'ArrowUp') {
          e.preventDefault();
          commitInputValue(input);
          moveFocus(r, c, -1, 0, false);
          return;
        }

        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const isEditing = input.dataset.editing === 'true';
          const selStart = input.selectionStart;
          const selEnd = input.selectionEnd;
          const allSelected = (selStart === 0 && selEnd === input.value.length);
          const atEdge = e.key === 'ArrowRight' ? (selEnd === input.value.length) : (selStart === 0);
          if (!isEditing || allSelected || atEdge) {
            e.preventDefault();
            commitInputValue(input);
            moveFocus(r, c, 0, e.key === 'ArrowRight' ? 1 : -1, false);
          }
        }
      });

      // Pegado directo de bloques desde Excel o Google Sheets respetando estrictamente las filas visibles
      input.addEventListener('paste', e => {
        const rawText = (e.clipboardData || window.clipboardData)?.getData('text') || '';
        if (!rawText || (!rawText.includes('\n') && !rawText.includes('\t'))) return;

        e.preventDefault();
        const startRow = parseInt(input.dataset.row, 10);
        const startCol = parseInt(input.dataset.col, 10);
        const lines = rawText.replace(/\r/g, '').split('\n').filter((line, idx, arr) => !(idx === arr.length - 1 && line === ''));
        if (!lines.length) return;

        let applied = 0;
        let skippedInvalid = 0;
        let skippedBlocked = 0;
        const touchedRows = new Map();

        lines.forEach((line, rOffset) => {
          const cells = line.split('\t');
          const targetRowIdx = startRow + rOffset;
          const targetTr = table.querySelector(`tbody tr.eval-tr-student[data-row-idx="${targetRowIdx}"]`);
          if (!targetTr) return;

          cells.forEach((rawCell, cOffset) => {
            const valStr = rawCell.trim().replace(',', '.');
            if (valStr === '') return; // Las celdas vacías no se convierten en cero
            const num = Number(valStr);
            if (isNaN(num) || !isFinite(num) || num < 0 || num > 10) {
              skippedInvalid++;
              return;
            }
            const targetColIdx = startCol + cOffset;
            const targetInput = findEditableInput(targetRowIdx, targetColIdx);
            if (!targetInput) {
              skippedBlocked++;
              return;
            }
            const sId = targetInput.dataset.studentId;
            const f = targetInput.dataset.field;
            const crit = targetInput.dataset.criterion || 'examen';
            const res = applyGrupalRubricValue(sId, f, crit, num, evalState.trimester);
            if (res.ok) {
              targetInput.value = String(num);
              targetInput.dataset.prevValue = String(num);
              applied++;
              touchedRows.set(`${sId}|${f}`, { tr: targetTr, studentId: sId, field: f });
            } else {
              skippedBlocked++;
            }
          });
        });

        touchedRows.forEach(({ tr, studentId, field }) => {
          refreshGrupalRowInPlace(tr, studentId, field, evalState.trimester);
        });

        if (typeof toast === 'function') {
          let msg = `✓ ${applied} calificación(es) pegada(s) correctamente.`;
          if (skippedInvalid > 0) msg += ` (${skippedInvalid} valor(es) fuera de 0–10 omitidos)`;
          if (skippedBlocked > 0) msg += ` (${skippedBlocked} celda(s) bloqueadas o de solo lectura omitidas)`;
          toast(msg, skippedInvalid > 0 && applied === 0);
        }
      });
    });

    // Permitir resaltar fila/columna también al hacer clic en cualquier celda de datos (aunque sea solo lectura)
    table.querySelectorAll('tbody td.eval-td-cell').forEach(td => {
      td.addEventListener('click', () => {
        const r = parseInt(td.dataset.rowIdx, 10);
        const c = parseInt(td.dataset.colIdx, 10);
        highlightMatrixCell(table, r, c);
      });
    });
  }

  /**
   * TÍTULO: Activación exclusiva de la subpestaña seleccionada en Captura Individual
   * NOMBRE TÉCNICO: applyIndividualSubtabVisibility
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Muestra exclusivamente el contenedor de la subpestaña activa ('academicas', 'desempeno',
   *   'mensaje' o 'resumen') y oculta los otros tres sin destruir ni perder borradores capturados.
   *
   * PARÁMETROS: @param {string} activeSubtab Clave de subpestaña.
   * RESULTADO: @return {string} Subpestaña validada y activada.
   * HISTORIAL DE MODIFICACIONES:
   *   - 05/12/2026 (Etapa 7B Correcciones Manuales): Creación inicial.
   */
  function applyIndividualSubtabVisibility(activeSubtab) {
    const subtabsMap = {
      academicas: 'evalIndSubtabAcademicas',
      desempeno: 'evalIndSubtabDesempeno',
      mensaje: 'evalIndSubtabMensaje',
      resumen: 'evalIndSubtabResumen'
    };
    const curSubtab = subtabsMap[activeSubtab] ? activeSubtab : 'academicas';
    evalState.indSubtab = curSubtab;

    Object.entries(subtabsMap).forEach(([k, id]) => {
      const pane = document.getElementById(id);
      if (pane) {
        const isCurrent = (k === curSubtab);
        pane.classList.toggle('active', isCurrent);
        pane.classList.toggle('hidden-tab', !isCurrent);
        pane.hidden = !isCurrent;
      }
    });

    document.querySelectorAll('.eval-ind-subtab-btn').forEach(btn => {
      const isCurrent = btn.dataset.subtab === curSubtab;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });
    return curSubtab;
  }

  /**
   * Renderiza la pestaña de Captura Individual (Etapa 5)
   */
  function renderCapturaIndividual() {return paintOnceJ(renderCapturaIndividualBodyJ);}
  function renderCapturaIndividualBodyJ() {
    const curSubtab = applyIndividualSubtabVisibility(evalState.indSubtab || 'academicas');
    const students = getStudentsList();
    if (!students || students.length === 0) return;

    const sortedStudents = [...students].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const currentId = evalState.indStudentId || evalState.selectedStudentId || sortedStudents[0]?.id;
    evalState.indStudentId = currentId;

    const student = sortedStudents.find(s => String(s.id) === String(currentId)) || sortedStudents[0];
    if (!student) return;

    const num = resolveOfficialListNumber(student);
    const fullNameText = resolveStudentDisplayName(student);

    // 1. Selector de Alumno en la barra de navegación
    const selEl = document.getElementById('evalIndStudentSelect');
    if (selEl) {
      selEl.innerHTML = sortedStudents.map(s => {
        const sNum = resolveOfficialListNumber(s);
        const sName = escapeHtml(resolveStudentDisplayName(s));
        const isSel = String(s.id) === String(student.id);
        return `<option value="${s.id}" ${isSel ? 'selected' : ''}>${sNum < 10 ? '0' + sNum : sNum}. ${sName}</option>`;
      }).join('');
    }

    // 2. Barra de perfil del alumno
    const profileBar = document.getElementById('evalIndStudentProfileBar');
    const t = evalState.trimester;
    const evalData = calculateStudentFullEvaluation(student.id, t);
    const cStatus = getStudentClosureStatus(student.id, t);

    if (profileBar) {
      let statusBadgeHtml = '';
      if (cStatus.isClosed) {
        statusBadgeHtml = '<span class="eval-status-pill status-completed">🔒 Evaluación Cerrada</span>';
      } else if (cStatus.isCorrection) {
        statusBadgeHtml = '<span class="eval-status-pill status-correction">⚠️ En corrección</span>';
      } else if (evalData.isAllAuthorized) {
        statusBadgeHtml = '<span class="eval-status-pill status-ready">Calificaciones autorizadas ✓</span>';
      } else {
        statusBadgeHtml = '<span class="eval-status-pill status-pending">En proceso de captura</span>';
      }

      let bannerHtml = '';
      if (cStatus.isClosed) {
        bannerHtml = `
          <div style="width: 100%; margin-top: 10px;">
            <div class="eval-locked-banner">
              <div>
                <b style="color: #1b7c4b; font-size: 13px;">🔒 Evaluación Cerrada Institucionalmente</b>
                <p style="margin: 2px 0 0; font-size: 11px; color: #166534;">
                  Esta evaluación está sellada y protegida contra modificaciones accidentales. Para editarla solicite una reapertura justificada.
                </p>
              </div>
              <div style="display: flex; gap: 8px;">
                <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-view-student-history" data-student-id="${student.id}" title="Ver historial">
                  📜 Historial
                </button>
                <button type="button" class="btn primary eval-btn-tactile" data-action="eval-open-reopen-modal" data-student-id="${student.id}" style="background: #dc2626; border-color: #dc2626;" title="Reabrir evaluación">
                  🔓 Reabrir
                </button>
              </div>
            </div>
          </div>
        `;
      } else if (cStatus.isCorrection) {
        bannerHtml = `
          <div style="width: 100%; margin-top: 10px;">
            <div class="eval-correction-banner">
              <b style="color: #a46d00; font-size: 13px;">⚠️ Evaluación en Corrección / Reabierta:</b>
              <p style="margin: 2px 0 0; font-size: 11px; color: #78350f;">
                Motivo: <em>${escapeHtml(cStatus.data?.motivoReapertura || 'Reapertura autorizada')}</em>. Es obligatorio revisar y confirmar nuevamente los 23 indicadores antes de volver a cerrar.
              </p>
            </div>
          </div>
        `;
      }

      profileBar.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; width: 100%; flex-wrap: wrap; gap: 8px;">
          <div>
            <h3 style="margin: 0; font-size: 16px; color: var(--navy);">${num < 10 ? '0' + num : num}. ${escapeHtml(fullNameText)}</h3>
            <span class="muted" style="font-size: 12px;">${escapeHtml(resolveStudentMetaLabel(student))}</span>
          </div>
          <div style="display: flex; gap: 8px; align-items: center;">
            ${statusBadgeHtml}
            <span class="badge">Trimestre ${t}</span>
          </div>
          ${bannerHtml}
        </div>
      `;
    }

    // 3. Selector compacto de Campo formativo en Captura individual + Grid de campos con desglose ponderado
    const subtabAcad = document.getElementById('evalIndSubtabAcademicas');
    if (subtabAcad && !document.getElementById('evalIndFieldFilterBar')) {
      const fBar = document.createElement('div');
      fBar.id = 'evalIndFieldFilterBar';
      fBar.className = 'eval-ind-field-filter-bar';
      fBar.innerHTML = `
        <div class="eval-inline-control" style="flex: 1 1 220px;">
          <span class="eval-inline-prefix">Campo:</span>
          <select id="evalIndFieldFilterSelect" class="input compact-input" aria-label="Filtrar campo formativo">
            <option value="all">Todos los campos (4)</option>
            ${EVAL_FIELDS.map(f => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('')}
          </select>
        </div>
        <div class="eval-ind-save-mini-row">
          <button type="button" class="btn small" data-action="eval-discard-section-changes">Descartar</button>
          <button type="button" class="btn small primary" data-action="eval-save-section-changes">Guardar cambios</button>
        </div>
      `;
      subtabAcad.prepend(fBar);
      fBar.querySelector('#evalIndFieldFilterSelect')?.addEventListener('change', e => {
        evalState.indFieldFilter = e.target.value || 'all';
        renderCapturaIndividual();
      });
    }
    const indFieldSel = document.getElementById('evalIndFieldFilterSelect');
    if (indFieldSel) indFieldSel.value = evalState.indFieldFilter || 'all';

    const lockState = getStudentAuthorizationLockState(student.id, t);
    const gridEl = document.getElementById('evalIndSubjectsGrid');
    if (gridEl) {
      const percentages = evalState.config?.porcentajes?.[t] || { tareas: 50, examen: 30, conducta: 10, participacion: 10 };
      const fieldsToShow = (evalState.indFieldFilter && evalState.indFieldFilter !== 'all' && EVAL_FIELDS.includes(evalState.indFieldFilter))
        ? [evalState.indFieldFilter]
        : EVAL_FIELDS;
      gridEl.innerHTML = fieldsToShow.map(field => {
        const sub = evalData.subjects[field];
        const fieldData = sub.fieldData;
        const isAuth = sub.isAuthorized;
        const isLocked = lockState.isLocked;
        const needsReview = Boolean(sub.scaleReview?.requiresReview);
        const needsReauth = Boolean(fieldData.needsReauthorization && !isAuth);
        const subjBtnState = getSubjectAuthorizationButtonState(sub, lockState);

        const calcDisplay = sub.isComplete ? EvaluacionEngine.formatGrade(sub.calculatedGrade) : 'Pendiente';
        const calcSubText = sub.isComplete
          ? `${EvaluacionEngine.formatPercent(sub.totalPercentObtained)} obtenido`
          : (sub.isPartial
            ? `${EvaluacionEngine.formatGrade(sub.partialContribution)} pts · ${EvaluacionEngine.formatPercent(sub.partialPercentObtained)} (${sub.evaluatedWeightPct}% eval.)`
            : 'Sin datos');
        const adjDisplay = sub.isAdjusted ? EvaluacionEngine.formatGrade(sub.manualAdjustment?.adjustedGrade) : '—';
        const exactAuthDisplay = isAuth ? EvaluacionEngine.formatGrade(sub.exactAuthorizedGrade) : 'Pendiente';
        const officialDisplay = isAuth
          ? sub.displayGrade
          : (sub.suggestedOfficialGrade !== null ? String(sub.suggestedOfficialGrade) : 'Pendiente');
        const officialSubText = isAuth
          ? (needsReview ? '⚠️ Revisar escala' : '✓ Oficial 5–10')
          : (sub.suggestedOfficialGrade !== null ? 'Sugerida (sin autorizar)' : (needsReauth ? 'Reautorizar' : 'Faltan rubros'));

        const pendingNames = (sub.pendingCriteria || []).map(p => `${p.nombre} (${p.weightPct}%)`).join(', ');

        let pillClass = 'status-pending';
        let pillText = 'Pendiente';
        if (isLocked) {
          pillClass = 'status-completed';
          pillText = lockState.isPublished ? '🔒 Publicada' : '🔒 Cerrada';
        } else if (isAuth && needsReview) {
          pillClass = 'status-review';
          pillText = '⚠️ Requiere revisión';
        } else if (isAuth) {
          pillClass = 'status-completed';
          pillText = `Oficial ${sub.displayGrade} ✓`;
        } else if (needsReauth) {
          pillClass = 'status-review';
          pillText = 'Requiere nueva autorización';
        } else if (sub.isComplete) {
          pillClass = 'status-review';
          pillText = `Completa · Sug. ${sub.suggestedOfficialGrade}`;
        } else if (sub.isPartial) {
          pillClass = 'status-pending';
          pillText = `Pendiente (${sub.evaluatedWeightPct}% eval.)`;
        }

        return `
          <div class="eval-ind-subject-card ${isLocked ? 'eval-locked-overlay' : ''}">
            <div class="eval-ind-subject-header">
              <div>
                <h4 style="margin: 0; font-size: 15px; color: var(--navy);">${escapeHtml(field)} ${isLocked ? '🔒' : ''}</h4>
                <div class="eval-ind-mode-row">
                  <label class="muted" style="font-size: 11px;">Modalidad:</label>
                  <select class="eval-ind-mode-select"
                          data-action="eval-ind-mode-change"
                          data-student-id="${escapeHtml(String(student.id))}"
                          data-field="${escapeHtml(field)}"
                          ${isLocked ? 'disabled' : ''}>
                    <option value="asistida" ${fieldData.mode === 'asistida' ? 'selected' : ''}>Asistida</option>
                    <option value="mixta" ${fieldData.mode === 'mixta' ? 'selected' : ''}>Mixta</option>
                    <option value="manual" ${fieldData.mode === 'manual' ? 'selected' : ''}>Manual</option>
                  </select>
                </div>
              </div>
              <span class="eval-status-pill ${pillClass}" style="font-size: 11px;">
                ${pillText}
              </span>
            </div>

            <div class="eval-four-grades-strip">
              <div class="eval-grade-tier ${sub.isPartial ? 'is-partial-tier' : ''}">
                <span class="eval-tier-label">Calculada exacta</span>
                <b class="eval-tier-value ${!sub.isComplete ? 'is-pending-text' : ''}">${calcDisplay}</b>
                <span class="eval-tier-sub" title="${escapeHtml(calcSubText)}">${escapeHtml(calcSubText)}</span>
              </div>
              <div class="eval-grade-tier ${sub.isAdjusted ? 'is-active' : ''}">
                <span class="eval-tier-label">Ajustada docente</span>
                <b class="eval-tier-value">${adjDisplay}</b>
                <span class="eval-tier-sub">${sub.isAdjusted ? escapeHtml((sub.manualAdjustment?.reason || 'Con ajuste').slice(0, 26)) : 'Sin ajuste'}</span>
              </div>
              <div class="eval-grade-tier ${isAuth ? 'is-exact-auth' : ''}">
                <span class="eval-tier-label">Definitiva exacta</span>
                <b class="eval-tier-value ${!isAuth ? 'is-pending-text' : ''}">${exactAuthDisplay}</b>
                <span class="eval-tier-sub">${isAuth ? 'Antes de redondeo' : 'Sin autorizar'}</span>
              </div>
              <div class="eval-grade-tier ${isAuth ? (needsReview ? 'is-warning' : 'is-authorized') : (sub.suggestedOfficialGrade !== null ? 'is-suggested' : '')}">
                <span class="eval-tier-label">Definitiva oficial</span>
                <b class="eval-tier-value ${!isAuth && sub.suggestedOfficialGrade === null ? 'is-pending-text' : ''}">${officialDisplay}</b>
                <span class="eval-tier-sub">${officialSubText}</span>
              </div>
            </div>

            ${needsReview ? `
              <div class="eval-scale-review-banner">
                ⚠️ <b>Requiere revisión:</b> ${escapeHtml(sub.scaleReview.reason)} (No se ha modificado automáticamente).
              </div>
            ` : ''}

            ${(!sub.canAuthorize && pendingNames) ? `
              <div class="eval-pending-criteria-banner">
                ⏳ <b>Criterios obligatorios pendientes:</b> ${escapeHtml(pendingNames)}. ${sub.isPartial ? `Acumulado parcial: <b>${EvaluacionEngine.formatGrade(sub.partialContribution)} pts</b> (${EvaluacionEngine.formatPercent(sub.partialPercentObtained)} sobre ${sub.evaluatedWeightPct}% evaluado).` : ''} No se convierten en cero; resuélvelos antes de autorizar.
              </div>
            ` : ''}

            <div class="eval-breakdown-scroll">
              <table class="eval-weighted-table">
                <thead>
                  <tr>
                    <th>Rubro</th>
                    <th class="eval-col-num">Ponderación</th>
                    <th class="eval-col-num">Calif. obtenida</th>
                    <th class="eval-col-num">% obtenido</th>
                    <th class="eval-col-num">Aportación</th>
                    <th>Origen / Estado</th>
                  </tr>
                </thead>
                <tbody>
                  ${renderWeightedBreakdownRowsHtml(sub, percentages, {
                    interactive: true,
                    studentId: student.id,
                    subject: field,
                    isLocked,
                    showZeroWeight: false
                  })}
                </tbody>
              </table>
            </div>

            <div class="eval-ind-subject-footer">
              <span class="muted" style="font-size: 11px;">
                ${fieldData.mode === 'manual' ? 'Captura directa por rubro (0–10)' : (fieldData.mode === 'asistida' ? 'Registros originales + examen' : 'Registros originales + captura docente')}
              </span>
              <button class="${escapeHtml(subjBtnState.cssClass)}"
                      data-action="eval-authorize-subject"
                      data-student-id="${escapeHtml(String(student.id))}"
                      data-field="${escapeHtml(field)}"
                      data-auth-state="${escapeHtml(subjBtnState.state)}"
                      ${subjBtnState.disabled ? 'disabled aria-disabled="true"' : ''}
                      title="${escapeHtml(subjBtnState.title)}">
                ${escapeHtml(subjBtnState.label)}
              </button>
            </div>
          </div>
        `;
      }).join('');

      // Escuchar cambios de modalidad por campo formativo
      gridEl.querySelectorAll('[data-action="eval-ind-mode-change"]').forEach(selEl => {
        selEl.addEventListener('change', () => {
          const sId = selEl.dataset.studentId;
          const f = selEl.dataset.field;
          const nextMode = selEl.value;
          applyGradeEditWithReauthCheck(sId, f, { mode: nextMode });
          renderCapturaIndividual();
          renderCapturaGrupal();
          renderTrackingPanel();
        });
      });

      // Escuchar cambios en calificaciones por rubro (examen o rubros manuales/mixtos) con actualización inmediata
      gridEl.querySelectorAll('[data-action="eval-ind-rubric-change"]').forEach(inp => {
        inp.addEventListener('change', () => {
          const sId = inp.dataset.studentId;
          const f = inp.dataset.field;
          const crit = inp.dataset.criterion;
          const rawVal = inp.value.trim();
          const numVal = rawVal === '' ? null : Number(rawVal);

          if (numVal !== null && (isNaN(numVal) || !isFinite(numVal) || numVal < 0 || numVal > 10)) {
            if (typeof toast === 'function') toast('La calificación debe ser un número entre 0 y 10.');
            renderCapturaIndividual();
            return;
          }

          const existing = getStudentFieldData(sId, f, t);
          if (crit === 'examen') {
            const nextRubrics = Object.assign({}, existing.manualRubrics || {});
            if (numVal === null) delete nextRubrics.examen;
            else nextRubrics.examen = numVal;
            applyGradeEditWithReauthCheck(sId, f, { manualExam: numVal, manualRubrics: nextRubrics }, t);
          } else {
            const nextRubrics = Object.assign({}, existing.manualRubrics || {});
            if (numVal === null) delete nextRubrics[crit];
            else nextRubrics[crit] = numVal;
            applyGradeEditWithReauthCheck(sId, f, { manualRubrics: nextRubrics }, t);
          }

          renderCapturaIndividual();
          renderCapturaGrupal();
          renderTrackingPanel();
        });
      });
    }

    // 4. Promedio general trimestral y estado real del botón de autorización conjunta
    const avgDisplay = document.getElementById('evalIndTrimesterAvgDisplay');
    const avgStatus = document.getElementById('evalIndTrimesterAvgStatus');
    if (avgDisplay) {
      avgDisplay.textContent = evalData.isAllAuthorized 
        ? evalData.trimesterAverage.displayAverage 
        : (evalData.trimesterAverage.isComplete ? `${evalData.trimesterAverage.displayAverage} (Preliminar)` : '—');
    }
    if (avgStatus) {
      avgStatus.textContent = evalData.isAllAuthorized 
        ? '(Definitivo y autorizado)' 
        : (evalData.trimesterAverage.isComplete ? '(Pendiente de autorización)' : '(Requiere autorizar los 4 campos)');
    }
    updateStudentJointAuthorizeButtonUI(student.id, t, evalData);

    // 5. Resumen consolidado del alumno en Subtab 4
    const summaryPanel = document.getElementById('evalIndSummaryPanel');
    if (summaryPanel) {
      summaryPanel.innerHTML = `
        <div class="section-head">
          <h3>Resumen del Alumno · Trimestre ${t}</h3>
          <span class="badge">${fullNameText}</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 14px;">
          <div class="eval-stat-card"><span>Lenguajes</span><b>${evalData.subjects['Lenguajes'].displayGrade}</b></div>
          <div class="eval-stat-card"><span>Saberes y Pensamiento</span><b>${evalData.subjects['Saberes y Pensamiento Científico'].displayGrade}</b></div>
          <div class="eval-stat-card"><span>Ética y Naturaleza</span><b>${evalData.subjects['Ética, Naturaleza y Sociedades'].displayGrade}</b></div>
          <div class="eval-stat-card"><span>De lo Humano</span><b>${evalData.subjects['De lo Humano y lo Comunitario'].displayGrade}</b></div>
        </div>
      `;
    }

    // 6. Garantizar visibilidad exclusiva del subtab activo y renderizar su contenido específico
    applyIndividualSubtabVisibility(curSubtab);

    // Renderizar contenidos específicos del subtab activo (Etapa 6)
    if (curSubtab === 'desempeno') {
      renderDesempenoIndividual(student, t);
    } else if (curSubtab === 'mensaje') {
      renderMensajeIndividual(student, t);
    } else if (curSubtab === 'resumen') {
      renderResumenIndividual(student, t);
    }
  }

  // =========================================================================
  // MOTOR DE DESEMPEÑO INTEGRAL Y MENSAJES PERSONALIZADOS (ETAPA 6)
  // =========================================================================

  const DesempenoEngine = {
    INDICADORES: INDICADORES_DESEMPENO,
    CATEGORIAS: CATEGORIAS_DESEMPENO,
    NIVELES: NIVELES_DESEMPENO,

    getStudentEvaluation(studentId, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      const studentStore = evalState.desempenoStore?.[t]?.[sId] || { ratings: {}, source: 'manual', isReviewed: true };
      const ratings = studentStore.ratings || {};

      let completedCount = 0;
      const pendingIndicators = [];
      const distribution = { E: 0, B: 0, R: 0, A: 0, none: 0 };

      INDICADORES_DESEMPENO.forEach(ind => {
        const val = ratings[ind.id] || null;
        if (val && NIVELES_DESEMPENO[val]) {
          completedCount++;
          distribution[val]++;
        } else {
          pendingIndicators.push(ind.id);
          distribution.none++;
        }
      });

      const isComplete = (completedCount === 23);

      return {
        ratings,
        completedCount,
        pendingCount: 23 - completedCount,
        isComplete,
        distribution,
        pendingIndicators,
        source: studentStore.source || 'manual',
        isReviewed: studentStore.isReviewed !== false,
        updatedAt: studentStore.updatedAt || null
      };
    },

    setIndicatorRating(studentId, indicatorId, rating, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      if (!evalState.desempenoStore[t]) evalState.desempenoStore[t] = {};
      if (!evalState.desempenoStore[t][sId]) {
        evalState.desempenoStore[t][sId] = { ratings: {}, source: 'manual', isReviewed: true };
      }

      if (rating === null || rating === '' || rating === 'none') {
        delete evalState.desempenoStore[t][sId].ratings[indicatorId];
      } else if (NIVELES_DESEMPENO[rating]) {
        evalState.desempenoStore[t][sId].ratings[indicatorId] = rating;
      }
      evalState.desempenoStore[t][sId].updatedAt = new Date().toISOString();
      evalState.desempenoStore[t][sId].isDirty = true;
      markUnsavedDesempeno();
    },

    setCategoryRating(studentId, category, rating, onlyPending = false, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      if (!evalState.desempenoStore[t]) evalState.desempenoStore[t] = {};
      if (!evalState.desempenoStore[t][sId]) {
        evalState.desempenoStore[t][sId] = { ratings: {}, source: 'manual', isReviewed: true };
      }

      evalState.lastDesempenoUndo = {
        studentId: sId,
        trimester: t,
        ratings: { ...evalState.desempenoStore[t][sId].ratings }
      };

      const catIndicators = INDICADORES_DESEMPENO.filter(i => i.categoria === category);
      catIndicators.forEach(ind => {
        const cur = evalState.desempenoStore[t][sId].ratings[ind.id];
        if (onlyPending) {
          if (!cur) evalState.desempenoStore[t][sId].ratings[ind.id] = rating;
        } else {
          evalState.desempenoStore[t][sId].ratings[ind.id] = rating;
        }
      });
      evalState.desempenoStore[t][sId].updatedAt = new Date().toISOString();
      evalState.desempenoStore[t][sId].isDirty = true;
      markUnsavedDesempeno();
    },

    setGeneralRating(studentId, rating, onlyPending = false, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      if (!evalState.desempenoStore[t]) evalState.desempenoStore[t] = {};
      if (!evalState.desempenoStore[t][sId]) {
        evalState.desempenoStore[t][sId] = { ratings: {}, source: 'manual', isReviewed: true };
      }

      evalState.lastDesempenoUndo = {
        studentId: sId,
        trimester: t,
        ratings: { ...evalState.desempenoStore[t][sId].ratings }
      };

      INDICADORES_DESEMPENO.forEach(ind => {
        const cur = evalState.desempenoStore[t][sId].ratings[ind.id];
        if (onlyPending) {
          if (!cur) evalState.desempenoStore[t][sId].ratings[ind.id] = rating;
        } else {
          evalState.desempenoStore[t][sId].ratings[ind.id] = rating;
        }
      });
      evalState.desempenoStore[t][sId].updatedAt = new Date().toISOString();
      evalState.desempenoStore[t][sId].isDirty = true;
      markUnsavedDesempeno();
    },

    setGroupIndicatorRating(studentIds, indicatorId, rating, trimester = evalState.trimester) {
      const t = trimester;
      studentIds.forEach(sId => {
        this.setIndicatorRating(sId, indicatorId, rating, t);
      });
    },

    undoLastOperation(studentId, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      if (evalState.lastDesempenoUndo && 
          String(evalState.lastDesempenoUndo.studentId) === sId && 
          evalState.lastDesempenoUndo.trimester === t) {
        if (!evalState.desempenoStore[t]) evalState.desempenoStore[t] = {};
        if (!evalState.desempenoStore[t][sId]) evalState.desempenoStore[t][sId] = { ratings: {} };
        evalState.desempenoStore[t][sId].ratings = { ...evalState.lastDesempenoUndo.ratings };
        evalState.desempenoStore[t][sId].isDirty = true;
        evalState.lastDesempenoUndo = null;
        markUnsavedDesempeno();
        return true;
      }
      return false;
    },

    copyFromTrimester(studentId, fromTrimester, toTrimester = evalState.trimester, onlyPending = false) {
      const sId = String(studentId);
      const sourceData = evalState.desempenoStore?.[fromTrimester]?.[sId]?.ratings || {};
      const sourceKeys = Object.keys(sourceData).filter(k => Boolean(sourceData[k]));
      if (sourceKeys.length === 0) {
        return { success: false, copiedCount: 0, reason: 'El trimestre de origen no tiene valoraciones capturadas.' };
      }

      if (!evalState.desempenoStore[toTrimester]) evalState.desempenoStore[toTrimester] = {};
      if (!evalState.desempenoStore[toTrimester][sId]) {
        evalState.desempenoStore[toTrimester][sId] = { ratings: {}, source: 'manual', isReviewed: true };
      }

      let copiedCount = 0;
      INDICADORES_DESEMPENO.forEach(ind => {
        const srcVal = sourceData[ind.id];
        const tgtVal = evalState.desempenoStore[toTrimester][sId].ratings[ind.id];
        if (srcVal) {
          if (onlyPending) {
            if (!tgtVal) {
              evalState.desempenoStore[toTrimester][sId].ratings[ind.id] = srcVal;
              copiedCount++;
            }
          } else {
            evalState.desempenoStore[toTrimester][sId].ratings[ind.id] = srcVal;
            copiedCount++;
          }
        }
      });

      evalState.desempenoStore[toTrimester][sId].source = `copia_t${fromTrimester}`;
      evalState.desempenoStore[toTrimester][sId].isReviewed = false;
      evalState.desempenoStore[toTrimester][sId].updatedAt = new Date().toISOString();
      evalState.desempenoStore[toTrimester][sId].isDirty = true;
      markUnsavedDesempeno();

      return { success: true, copiedCount };
    },

    validateMessageText(text) {
      if (!text || typeof text !== 'string') {
        return { isValid: false, charCount: 0, isOverLimit: false, isEmpty: true };
      }
      const trim = text.trim();
      const count = text.length;
      const isOver = count > 245;
      const isEmpty = trim.length === 0;
      return {
        isValid: (!isEmpty && !isOver),
        charCount: count,
        isOverLimit: isOver,
        isEmpty
      };
    },

    getStudentMessage(studentId, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      const data = evalState.mensajesStore?.[t]?.[sId] || { message: '', messages: null, templateId: null, updatedAt: null };
      const rawText = (data.message !== undefined) ? String(data.message || '') : String(data.mensaje || '');
      const slots = Array.isArray(data.messages)
        ? [String(data.messages[0] || ''), String(data.messages[1] || ''), String(data.messages[2] || '')]
        : [rawText, '', ''];
      const charCounts = slots.map(m => m.length);
      const filledCount = slots.filter(m => m.trim().length > 0).length;
      const anyOverLimit = charCounts.some(c => c > 245);
      const primaryMsg = slots[0].trim() ? slots[0] : (slots.find(m => m.trim()) || '');
      const valRes = this.validateMessageText(primaryMsg);
      return {
        message: primaryMsg,
        messages: slots,
        charCounts,
        filledCount,
        totalSlots: 3,
        isAllThreeComplete: (filledCount === 3 && !anyOverLimit),
        anyOverLimit,
        templateId: data.templateId || null,
        charCount: valRes.charCount,
        isValid: (filledCount >= 1 && !anyOverLimit),
        isOverLimit: anyOverLimit || valRes.isOverLimit,
        isEmpty: filledCount === 0,
        isComplete: (filledCount >= 1 && !anyOverLimit),
        isReviewed: (data.isReviewed === true || data.estadoRevision === 'revisado'),
        updatedAt: data.updatedAt
      };
    },

    setStudentMessage(studentId, message, trimester = evalState.trimester, templateId = null) {
      const t = trimester;
      const sId = String(studentId);
      if (!evalState.mensajesStore[t]) evalState.mensajesStore[t] = {};
      const prev = this.getStudentMessage(sId, t);
      const nextSlots = [...prev.messages];
      nextSlots[0] = String(message || '');
      const primaryMsg = nextSlots[0].trim() ? nextSlots[0] : (nextSlots.find(m => m.trim()) || '');
      const allThreeReady = nextSlots.every(m => m.trim().length > 0 && m.length <= 245);
      evalState.mensajesStore[t][sId] = {
        message: primaryMsg,
        messages: nextSlots,
        templateId: templateId || null,
        isReviewed: allThreeReady,
        estadoRevision: allThreeReady ? 'revisado' : 'pendiente',
        updatedAt: new Date().toISOString(),
        isDirty: true
      };
      markUnsavedMensaje();
    },

    setStudentMessageSlot(studentId, slotIndex, message, trimester = evalState.trimester, templateId = null) {
      const t = trimester;
      const sId = String(studentId);
      const idx = Math.max(0, Math.min(2, Number(slotIndex) || 0));
      if (!evalState.mensajesStore[t]) evalState.mensajesStore[t] = {};
      const prev = this.getStudentMessage(sId, t);
      const nextSlots = [...prev.messages];
      nextSlots[idx] = String(message || '');
      const primaryMsg = nextSlots[0].trim() ? nextSlots[0] : (nextSlots.find(m => m.trim()) || '');
      const allThreeReady = nextSlots.every(m => m.trim().length > 0 && m.length <= 245);
      evalState.mensajesStore[t][sId] = {
        message: primaryMsg,
        messages: nextSlots,
        templateId: templateId || prev.templateId || null,
        isReviewed: allThreeReady,
        estadoRevision: allThreeReady ? 'revisado' : 'pendiente',
        updatedAt: new Date().toISOString(),
        isDirty: true
      };
      markUnsavedMensaje();
    },

    setGroupMessage(studentIds, message, trimester = evalState.trimester) {
      studentIds.forEach(sId => {
        this.setStudentMessage(sId, message, trimester);
      });
    },

    getBancoMensajes() {
      return evalState.bancoMensajesStore || BANCO_MENSAJES_DEFAULT;
    },

    normalizeDraftRatings(ratings) {
      if (!ratings || typeof ratings !== 'object') return { cleanRatings: {}, legacyRatings: {}, hasUnknown: false, requiresReview: false };
      const cleanRatings = {};
      const legacyRatings = {};
      let hasUnknown = false;
      const validIds = new Set(INDICADORES_DESEMPENO.map(i => i.id));

      // Mapeo canónico explícito entre identificadores de etapas previas y los 23 oficiales aprobados
      const CANONICAL_MAPPING = {
        ind_01_lectura_comprension: 'acad_lectura',
        ind_02_escritura_ortografia: 'acad_escritura',
        ind_03_habilidades_matematicas: 'acad_matematicas',
        ind_04_comprension_contenidos: 'acad_contenidos',
        ind_05_cumplimiento_tareas: 'hab_tareas',
        ind_06_finalizacion_actividades: 'hab_actividades',
        ind_07_entrega_trabajos_completos: 'hab_completos',
        ind_08_materiales_escolares_completos: 'hab_materiales',
        ind_09_limpieza_presentacion_trabajos: 'hab_limpieza',
        ind_10_seguimiento_indicaciones: 'hab_indicaciones',
        ind_11_organizacion_autonomia: 'hab_autonomia',
        ind_12_atencion_concentracion: 'hab_concentracion',
        ind_13_participacion_activa: 'hab_participacion',
        ind_14_respeto_companeros: 'cond_companeros',
        ind_15_respeto_docente: 'cond_docente',
        ind_16_cumplimiento_acuerdos: 'cond_acuerdos',
        ind_17_autorregulacion_emocional_conductual: 'cond_autorregulacion',
        ind_18_resolucion_pacifica_conflictos: 'cond_conflictos',
        ind_19_trabajo_colaborativo: 'cond_colaborativo',
        ind_20_actitud_disposicion_aprender: 'cond_actitud',
        ind_21_cuidado_mobiliario_escolar: 'cond_mobiliario',
        ind_22_asistencia_regular: 'asis_regular',
        ind_23_puntualidad: 'asis_puntualidad'
      };

      for (const [k, v] of Object.entries(ratings)) {
        if (!NIVELES_DESEMPENO[v]) continue;

        if (validIds.has(k)) {
          cleanRatings[k] = v;
        } else if (CANONICAL_MAPPING[k] && validIds.has(CANONICAL_MAPPING[k])) {
          cleanRatings[CANONICAL_MAPPING[k]] = v;
        } else {
          // Conceptos no reconocidos, modificados o retirados se conservan como datos legados
          hasUnknown = true;
          legacyRatings[k] = v;
        }
      }

      return {
        cleanRatings,
        legacyRatings,
        hasUnknown,
        requiresReview: hasUnknown
      };
    },

    confirmReview(studentId, trimester = evalState.trimester) {
      const sId = String(studentId);
      const t = trimester;
      if (evalState.desempenoStore?.[t]?.[sId]) {
        evalState.desempenoStore[t][sId].isReviewed = true;
        evalState.desempenoStore[t][sId].requiresReview = false;
        evalState.desempenoStore[t][sId].updatedAt = new Date().toISOString();
        markUnsavedDesempeno();
        return true;
      }
      return false;
    },

    approveBancoMessage(id) {
      const bank = this.getBancoMensajes();
      const item = bank.find(m => m.id === id);
      if (item) {
        item.approved = true;
        item.status = 'aprobada';
        item.updatedAt = new Date().toISOString();
        saveBancoMensajesStore(bank);
        return true;
      }
      return false;
    },

    toggleBancoMessageActive(id) {
      const bank = this.getBancoMensajes();
      const item = bank.find(m => m.id === id);
      if (item) {
        item.active = !item.active;
        item.updatedAt = new Date().toISOString();
        saveBancoMensajesStore(bank);
        return item.active;
      }
      return false;
    },

    importBancoMensajes(newItems, replace = false) {
      if (!Array.isArray(newItems)) return { success: false, count: 0 };
      const validItems = [];
      for (const raw of newItems) {
        if (!raw.text || typeof raw.text !== 'string') continue;
        const text = raw.text.trim();
        if (text.length > 245) continue;
        validItems.push({
          id: raw.id || 'rec_imp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          category: raw.category || 'general',
          level: raw.level || 'E',
          text,
          approved: Boolean(raw.approved),
          status: raw.approved ? 'aprobada' : 'propuesta',
          active: raw.active !== false,
          createdAt: raw.createdAt || new Date().toISOString()
        });
      }
      if (replace) {
        evalState.bancoMensajesStore = validItems;
      } else {
        const current = evalState.bancoMensajesStore || [...BANCO_MENSAJES_DEFAULT];
        evalState.bancoMensajesStore = [...current, ...validItems];
      }
      saveBancoMensajesStore(evalState.bancoMensajesStore);
      return { success: true, count: validItems.length };
    },

    updateBancoMessage(id, updates) {
      const bank = this.getBancoMensajes();
      const idx = bank.findIndex(m => m.id === id);
      if (idx !== -1) {
        // Si se modifica el texto de una recomendación previamente aprobada, requerir nueva revisión docente
        const textChanged = updates.text !== undefined && updates.text.trim() !== (bank[idx].text || '').trim();
        const newApproved = textChanged ? false : (updates.approved !== undefined ? Boolean(updates.approved) : bank[idx].approved);
        const newStatus = textChanged ? 'propuesta' : (updates.status || (newApproved ? 'aprobada' : 'propuesta'));

        bank[idx] = {
          ...bank[idx],
          ...updates,
          approved: newApproved,
          status: newStatus,
          updatedAt: new Date().toISOString()
        };
        saveBancoMensajesStore(bank);
        return true;
      }
      return false;
    },

    addBancoMessage(msgObj) {
      const bank = this.getBancoMensajes();
      const newId = 'rec_' + Date.now();
      const newItem = {
        id: newId,
        category: msgObj.category || 'general',
        level: msgObj.level || 'E',
        text: (msgObj.text || '').slice(0, 245),
        approved: false,
        status: 'propuesta',
        active: true,
        isCustom: true
      };
      bank.push(newItem);
      saveBancoMensajesStore(bank);
      return newItem;
    },

    saveDrafts() {
      saveDesempenoStore();
      saveMensajesStore();
    },

    loadDesempenoStore: () => loadDesempenoStore(),
    loadMensajesStore: () => loadMensajesStore(),
    hasUnsavedChanges: () => Boolean(evalState.hasUnsavedDesempeno || evalState.hasUnsavedMensajes),

    getStudentOverallStatus(studentId, trimester = evalState.trimester) {
      const t = trimester;
      const sId = String(studentId);
      const evalData = calculateStudentFullEvaluation(sId, t);
      const desempeno = this.getStudentEvaluation(sId, t);
      const msg = this.getStudentMessage(sId, t);

      const isReviewed = desempeno.isReviewed !== false && desempeno.requiresReview !== true;
      const isAcademicAuth = Boolean(evalData && evalData.isAllAuthorized);
      const isDesempDone = Boolean(desempeno && desempeno.isComplete && isReviewed);
      const isMsgValid = Boolean(msg && msg.isValid);

      const isReadyToClose = isAcademicAuth && isDesempDone && isMsgValid;
      const hasAnyData = (evalData && evalData.subjects && Object.values(evalData.subjects).some(s => s.finalGrade !== null)) || 
                         desempeno.completedCount > 0 || 
                         !msg.isEmpty;

      let code = 'pendiente';
      let label = 'Pendiente';
      let badgeClass = 'status-pending';

      if (isReadyToClose) {
        code = 'ready_to_close';
        label = 'Lista para cerrar';
        badgeClass = 'status-ready';
      } else if (hasAnyData) {
        code = 'incompleta';
        label = 'Incompleta';
        badgeClass = 'status-incomplete';
      }

      return {
        code,
        label,
        badgeClass,
        isReadyToClose,
        isAcademicAuth,
        isDesempDone,
        isMsgValid,
        isReviewed,
        requiresReview: !isReviewed,
        academicAverage: evalData.trimesterAverage?.displayAverage || '—'
      };
    },

    calculateTrackingMetrics(trimester = evalState.trimester) {
      const t = trimester;
      const students = getStudentsList();
      let academicComplete = 0;
      let desempenoComplete = 0;
      let messagesComplete = 0;
      let readyToClose = 0;
      let incomplete = 0;
      let pending = 0;

      students.forEach(s => {
        const st = this.getStudentOverallStatus(s.id, t);
        if (st.isAcademicAuth) academicComplete++;
        if (st.isDesempDone) desempenoComplete++;
        if (st.isMsgValid) messagesComplete++;
        if (st.isReadyToClose) readyToClose++;
        else if (st.code === 'incompleta') incomplete++;
        else pending++;
      });

      return {
        total: students.length,
        academicComplete,
        desempenoComplete,
        messagesComplete,
        readyToClose,
        incomplete,
        pending
      };
    }
  };

  // =========================================================================
  // MOTOR DE PERSISTENCIA Y SINCRONIZACIÓN REMOTA (ETAPA 7A)
  // =========================================================================

  const EvalSyncEngine = {
    STATUS: {
      SIN_GUARDAR: 'sin_guardar',
      BORRADOR_LOCAL: 'borrador_local',
      PENDIENTE_SYNC: 'pendiente_sync',
      SINCRONIZANDO: 'sincronizando',
      GUARDADO_SERVIDOR: 'guardado_servidor',
      SIMULACION_LOCAL: 'simulacion_local',
      ERROR_SYNC: 'error_sync',
      CONFLICTO_VERSION: 'conflicto_version'
    },

    status: 'sin_confirmar',
    lastSyncTimestamp: null,
    inFlight: false,
    retryCount: 0,
    maxRetries: 3,

    getSyncStatus() {
      return {
        status: this.status,
        lastSyncTimestamp: this.lastSyncTimestamp,
        hasUnsavedChanges: Boolean(evalState.hasUnsavedChanges || evalState.hasUnsavedActivityChanges || evalState.hasUnsavedCaptura || evalState.hasUnsavedDesempeno || evalState.hasUnsavedMensajes),
        inFlight: this.inFlight
      };
    },

    setSyncStatus(status, text = '') {
      this.status = status;
      const indicator = document.getElementById('evalSyncStatusIndicator');
      const label = document.getElementById('evalSyncStatusText');
      if (label) {
        const textMap = {
          sin_confirmar: 'Sin sincronizar aún',
          cargando: 'Recuperando datos de Google Sheets…',
          recuperado_servidor: '✓ Sincronizado correctamente',
          sin_guardar: 'Cambios sin guardar',
          borrador_local: 'Borrador guardado en este dispositivo',
          pendiente_sync: 'Pendiente de sincronizar con Google Sheets',
          sincronizando: 'Sincronizando…',
          guardado_servidor: '✓ Sincronizado correctamente',
          simulacion_local: '[SIMULACIÓN] Guardado de prueba (No persistido en Google Sheets)',
          error_sync: 'Error de sincronización: borrador conservado',
          conflicto_version: '⚠️ Conflicto de versiones'
        };
        label.textContent = text || textMap[status] || status;
      }
      if (indicator) {
        indicator.className = `eval-sync-pill eval-sync-${status}`;
      }
    },

    buildTrimesterBundle(trimester = evalState.trimester) {
      const t = trimester;
      const cfg = evalState.config || {};
      const rawStudents = getStudentsList();
      const sortedStudents = [...rawStudents].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
      const periodState = String(cfg.periodos?.[t]?.estado || '').toLowerCase();
      const isPeriodLocked = (
        periodState === 'completed' ||
        periodState === 'cerrado' ||
        periodState === 'published' ||
        periodState === 'publicado' ||
        Boolean(evalState.publicationStore?.[t]?.publicada)
      );

      // Excluir alumnos CERRADOS/PUBLICADOS del lote ordinario (el servidor los conserva íntegros por fusión)
      const targetStudents = sortedStudents.filter(s => {
        const cSt = getStudentClosureStatus(s.id, t);
        if (cSt && cSt.isClosed && !cSt.isCorrection) return false;
        if (isPeriodLocked && (!cSt || !cSt.isCorrection)) return false;
        return true;
      });

      const calificaciones = [];
      targetStudents.forEach(s => {
        const num = resolveOfficialListNumber(s);
        const sEval = calculateStudentFullEvaluation(s.id, t);
        EVAL_FIELDS.forEach(f => {
          const sField = sEval?.subjects?.[f] || {};
          const fd = sField.fieldData || {};
          const desgloseAuto = {};
          const desgloseManual = {};
          Object.entries(sField.breakdown || {}).forEach(([cKey, cItem]) => {
            if (!cItem) return;
            const snap = {
              weightPct: cItem.weightPct,
              grade10: cItem.grade10,
              percentObtained: cItem.percentObtained,
              contribution: cItem.contribution,
              status: cItem.status,
              origin: cItem.origin
            };
            if (cItem.isManualOverride || cItem.origin === 'manual' || cItem.origin === 'mixta_manual' || cItem.origin === 'examen_capturado') {
              desgloseManual[cKey] = snap;
            } else {
              desgloseAuto[cKey] = snap;
            }
          });
          const exactAuth = sField.isAuthorized
            ? EvaluacionEngine.cleanExactNumber(sField.exactAuthorizedGrade ?? fd.exactAuthorizedGrade ?? sField.authorizedGrade)
            : null;
          const officialAuth = sField.isAuthorized
            ? (sField.authorizedGrade ?? fd.authorizedGrade ?? null)
            : null;
          calificaciones.push({
            alumnoId: s.id,
            numeroLista: num,
            campoFormativo: f,
            modalidad: sField.mode || fd.mode || 'asistida',
            examenGrade: fd.manualExam ?? sField.manualExam ?? null,
            desgloseAuto,
            desgloseManual,
            desgloseCriterios: sField.breakdown || {},
            configAplicada: {
              ponderaciones: cfg.porcentajes?.[t] || {},
              exactPrecision: {
                calcGradeOriginal: sField.originalCalculated ?? null,
                ajusteManual: sField.isAdjusted ? (sField.manualAdjustment?.adjustedGrade ?? null) : null,
                exactAuthorizedGrade: exactAuth,
                officialGrade: officialAuth,
                evaluatedWeightPct: sField.evaluatedWeightPct ?? 0,
                partialContribution: sField.partialContribution ?? null,
                ruleVersion: 'SEP_4P_V1'
              }
            },
            calcGradeOriginal: sField.originalCalculated ?? null,
            calcGradePreliminar: exactAuth !== null ? exactAuth : (sField.calculatedGrade ?? null),
            calcGrade: sField.calculatedGrade ?? null,
            exactAuthorizedGrade: exactAuth,
            ajusteManual: sField.isAdjusted ? (sField.manualAdjustment?.adjustedGrade ?? null) : null,
            manualGrade: fd.manualGrade ?? null,
            motivoAjuste: fd.adjustmentReason || sField.manualAdjustment?.reason || '',
            authorizedGrade: officialAuth,
            officialGrade: officialAuth,
            isAuthorized: Boolean(sField.isAuthorized),
            hasPendingCriteria: Boolean(sField.hasPending || sField.hasMissingInfo),
            status: sField.isAuthorized ? 'AUTORIZADA' : (sField.status || 'PENDIENTE')
          });
        });
      });

      const desempeno = [];
      targetStudents.forEach(s => {
        const num = resolveOfficialListNumber(s);
        const dStore = evalState.desempenoStore?.[t]?.[s.id] || {};
        desempeno.push({
          alumnoId: s.id,
          numeroLista: num,
          ratings: dStore.ratings || {},
          source: dStore.source || 'manual',
          isReviewed: dStore.isReviewed !== false
        });
      });

      const mensajes = [];
      targetStudents.forEach(s => {
        const num = resolveOfficialListNumber(s);
        const msgObj = DesempenoEngine.getStudentMessage(s.id, t);
        const mStore = evalState.mensajesStore?.[t]?.[s.id] || {};
        const primaryMsg = String(msgObj.message || '').trim();
        const isRev = Boolean(msgObj.isAllThreeComplete && msgObj.isReviewed !== false);
        mensajes.push({
          alumnoId: s.id,
          numeroLista: num,
          mensaje: primaryMsg,
          mensajes: msgObj.messages || [primaryMsg, '', ''],
          templateId: mStore.templateId || msgObj.templateId || null,
          estadoRevision: isRev ? 'revisado' : 'pendiente'
        });
      });

      const scope = getNormalizedAcademicScope();
      const baseVer = (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0;

      const payloadOut = {
        batchId: 'BATCH_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9),
        consolidationState: 'en_preparacion',
        cicloEscolar: scope.cicloEscolar,
        ciclo: scope.cicloEscolar,
        grupo: scope.grupo,
        trimestre: t,
        baseVersion: baseVer,
        version: baseVer,
        calificaciones,
        desempeno,
        mensajes,
        clientTimestamp: new Date().toISOString()
      };
      // En periodos cerrados/publicados no enviar config general para respetar el bloqueo institucional
      if (!isPeriodLocked) {
        const curStart = normalizeIsoDate(cfg.periodos?.[t]?.inicio) || '';
        const curEnd = normalizeIsoDate(cfg.periodos?.[t]?.fin) || '';
        const explicitCalendarUpdate = Boolean(evalState.calendarDatesAuthorizedForSync === true && validatePeriods());

        payloadOut.config = {
          estado: cfg.periodos?.[t]?.estado || 'in-progress',
          ponderaciones: cfg.porcentajes?.[t] || {},
          valoresTareas: cfg.valoresTareas || {},
          valoresConducta: cfg.valoresConducta || {},
          valoresParticipacion: cfg.valoresParticipacion || {},
          ajustesAdmin: {}
        };

        // Solo enviar actualización del calendario institucional cuando exista guardado explícito desde Criterios y periodos
        if (explicitCalendarUpdate) {
          const periodosFechas = {};
          [1, 2, 3].forEach(pNum => {
            const pS = normalizeIsoDate(cfg.periodos?.[pNum]?.inicio) || '';
            const pE = normalizeIsoDate(cfg.periodos?.[pNum]?.fin) || '';
            if (pS || pE) {
              periodosFechas[pNum] = { fechaInicio: pS, fechaFin: pE };
            }
          });
          if (Object.keys(periodosFechas).length > 0) {
            payloadOut.config.actualizarCalendarioInstitucional = true;
            payloadOut.config.origenCalendario = 'criterios_y_periodos';
            payloadOut.config.calendarioBaseActualizadoEn = String(evalState.calendarBaseActualizadoEn || '').trim();
            payloadOut.config.fechaInicio = periodosFechas[t]?.fechaInicio || curStart;
            payloadOut.config.fechaFin = periodosFechas[t]?.fechaFin || curEnd;
            payloadOut.config.inicio = payloadOut.config.fechaInicio;
            payloadOut.config.fin = payloadOut.config.fechaFin;
            payloadOut.config.periodosFechas = periodosFechas;
          }
        }
      }
      return payloadOut;
    },

    async syncTrimesterBatch(trimester = evalState.trimester, forceSimulation = false) {
      if (this.inFlight) {
        if (typeof toast === 'function') toast('Ya existe una sincronización en proceso. Por favor, espera.');
        return { success: false, reason: 'in_flight' };
      }

      this.inFlight = true;
      this.setSyncStatus(this.STATUS.SINCRONIZANDO, 'Sincronizando…');

      const payload = this.buildTrimesterBundle(trimester);
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();

      try {
        let serverRes = null;
        const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
        const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
        const allowTestSim = Boolean(forceSimulation || window.__EVAL_TEST_ENV__ === true);
        if (typeof window.server === 'function' && !forceSimulation && hasSession && hasApiUrl) {
          serverRes = await window.server('syncTrimesterEvaluationBatch', payload);
        } else if (allowTestSim) {
          // Simulación controlada exclusivamente en pruebas explícitas (jamás en producción sin servidor)
          await new Promise(r => setTimeout(r, 150));
          serverRes = {
            ok: true,
            data: {
              batchId: payload.batchId,
              configSaved: true,
              calificacionesCount: payload.calificaciones.length,
              desempenoCount: payload.desempeno.length,
              mensajesCount: payload.mensajes.length,
              timestamp: new Date().toISOString(),
              version: (payload.version || 0) + 1,
              simulated: true,
              consolidationState: 'consolidado_simulado'
            }
          };
        } else {
          throw new Error('Se requiere sesión docente activa y conexión con Google Sheets para sincronizar. Tus borradores locales permanecen a salvo en este dispositivo.');
        }

        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
          console.warn('[EvalSyncEngine] Sesión modificada durante sincronización; descartando respuesta tardía.');
          return { success: false, error: 'SESSION_CHANGED' };
        }

        if (serverRes && (serverRes.ok || serverRes.data)) {
          const isSimulated = Boolean(serverRes.data?.simulated);
          this.lastSyncTimestamp = new Date().toISOString();
          const resData = serverRes.data || {};
          if (typeof resData.version === 'number') {
            evalState.syncVersion = resData.version;
            invalidateTrimesterBundleCache(payload.trimestre);
            invalidateEvaluationHistory(payload.trimestre);
          } else {
            invalidateTrimesterBundleCache(payload.trimestre);
            const freshBundle = await hydrateTrimesterBundleFromServer(payload.trimestre, { force: true });
            if (freshBundle && typeof freshBundle.version === 'number') {
              evalState.syncVersion = freshBundle.version;
            } else {
              throw new Error('VERSION_INVALIDA: El servidor no confirmó una versión oficial válida tras la sincronización.');
            }
          }
          evalState.hasUnsavedChanges = false;
          evalState.hasUnsavedActivityChanges = false;
          evalState.hasUnsavedCaptura = false;
          evalState.hasUnsavedDesempeno = false;
          evalState.hasUnsavedMensajes = false;
          if (!isSimulated) {
            if (resData.calendarActualizadoEn !== undefined && resData.calendarActualizadoEn !== null) {
              evalState.calendarBaseActualizadoEn = String(resData.calendarActualizadoEn).trim();
              evalState.serverCalendarConfigured = true;
            }
            if(evalState.config.calendarDraftJ && payload.config?.actualizarCalendarioInstitucional && resData.calendarActualizadoEn!=null){
              delete evalState.config.calendarDraftJ;
              setLocalStorageItem('config',JSON.stringify(evalState.config));
            }
            evalState.calendarDatesPendingEdit = false;
            evalState.calendarDatesAuthorizedForSync = false;
          }

          if (!isSimulated) {
            // Depurar banderas dirty y eliminar borradores ya consolidados en servidor de localStorage
            Object.values(evalState.capturaStore || {}).forEach(c => { if (c) c.isDirty = false; });
            Object.values(evalState.manualAdjustments || {}).forEach(a => { if (a) a.isDirty = false; });
            [1, 2, 3].forEach(tk => {
              Object.values(evalState.desempenoStore?.[tk] || {}).forEach(d => { if (d) d.isDirty = false; });
              Object.values(evalState.mensajesStore?.[tk] || {}).forEach(m => { if (m) m.isDirty = false; });
            });
            Object.values(evalState.activitySelections || {}).forEach(sel => { if (sel) sel.isDirty = false; });
            if (evalState.sectionDirty) {
              evalState.sectionDirty.criterios = false;
              evalState.sectionDirty.desempeno = false;
              evalState.sectionDirty.mensajes = false;
            }
            ['captura', 'adjustments', 'desempeno', 'mensajes', 'activityDraft', 'activitySelection', 'draft', 'config', 'evals', 'closureStore'].forEach(k => {
              removeLocalStorageItem(k);
            });
            const scopeKey = getTrimesterKey(payload.trimestre);
            evalState.serverConfirmedBundleByScope = evalState.serverConfirmedBundleByScope || {};
            evalState.serverConfirmedBundleByScope[scopeKey] = {
              version: evalState.syncVersion,
              hydratedAt: new Date().toISOString()
            };
          }

          if (isSimulated) {
            this.setSyncStatus(this.STATUS.SIMULACION_LOCAL, '[SIMULACIÓN] Guardado de prueba (No persistido en Google Sheets)');
          } else {
            this.setSyncStatus(this.STATUS.GUARDADO_SERVIDOR, '✓ Sincronizado correctamente');
            refreshTruthfulSyncIndicators();
            renderTrackingPanel();
            if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
            if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
            if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
          }
          this.retryCount = 0;
          if (typeof toast === 'function') {
            const countMsg = `${payload.calificaciones.length} calificaciones, ${payload.desempeno.length} valoraciones integrales y ${payload.mensajes.length} mensajes ${isSimulated ? 'simulados' : 'sincronizados'}.`;
            toast(`${isSimulated ? '[SIMULACIÓN LOCAL] ' : ''}Operación completada (${countMsg}).`);
          }
          return { success: true, data: serverRes.data, isSimulated };
        } else {
          throw new Error(serverRes?.error || 'Respuesta inválida del servidor.');
        }
      } catch (err) {
        console.error('[EvalSyncEngine] Error durante la sincronización:', err);
        this.setSyncStatus(this.STATUS.ERROR_SYNC, 'Error de sincronización: borrador conservado');
        if (typeof toast === 'function') {
          toast(`Error de sincronización: ${err.message}. Se conservan los borradores locales.`);
        }
        return { success: false, error: err.message };
      } finally {
        this.inFlight = false;
      }
    },

    /**
     * TÍTULO: Diagnóstico previo y conteo real de borradores locales pendientes
     * NOMBRE TÉCNICO: prepareDraftMigrationPreview
     * FECHA DE CREACIÓN: 27/11/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
     *
     * QUÉ HACE:
     *   Inspecciona en modo estrictamente de solo lectura los borradores locales aislados del
     *   docente autenticado (calificaciones, ajustes manuales, desempeño, mensajes y configuración)
     *   y contabiliza únicamente registros válidos no vacíos.
     *
     * PARA QUÉ SIRVE:
     *   Mostrar en la ventana de recuperación de borradores cifras exactas y reales (sin contar
     *   propiedades internas de cada registro ni objetos vacíos).
     *
     * PARÁMETROS: Ninguno.
     * RESULTADO: @return {{ hasDataToMigrate: boolean, academicCount: number, desempCount: number, msgCount: number, warnings: string[], canMigrate: boolean }}
     * DEPENDENCIAS: getLocalStorageItem, isValidCapturaDraftRecord, isValidEvalGradeValue, canonicalizeSubjectStoreKey.
     * HISTORIAL DE MODIFICACIONES:
     *   - 27/11/2026: Creación inicial.
     *   - 05/12/2026 (Modificación funcional — Etapa 7B Recuperación de Borradores): Corrección
     *     del conteo de calificaciones (antes iteraba sobre las 10 propiedades internas de cada registro),
     *     inclusión deduplicada de ajustes manuales y filtrado estricto de registros vacíos.
     */
    prepareDraftMigrationPreview() {
      const configRaw = getLocalStorageItem("draft") || getLocalStorageItem("config");
      const capturaRaw = getLocalStorageItem("captura");
      const adjustmentsRaw = getLocalStorageItem("adjustments");
      const desempRaw = getLocalStorageItem("desempeno");
      const msgRaw = getLocalStorageItem("mensajes");

      let configParsed = null, capturaParsed = null, adjustmentsParsed = null, desempParsed = null, msgParsed = null;
      try { configParsed = configRaw ? JSON.parse(configRaw) : null; } catch (e) {}
      try { capturaParsed = capturaRaw ? JSON.parse(capturaRaw) : null; } catch (e) {}
      try { adjustmentsParsed = adjustmentsRaw ? JSON.parse(adjustmentsRaw) : null; } catch (e) {}
      try { desempParsed = desempRaw ? JSON.parse(desempRaw) : null; } catch (e) {}
      try { msgParsed = msgRaw ? JSON.parse(msgRaw) : null; } catch (e) {}

      const scope = getNormalizedAcademicScope();
      const isKeyInActiveScope = (rawKey) => {
        const m = String(rawKey || '').match(/^([^_]+)_([^_]+)_T(\d+)_([^_]+)_(.+)$/);
        if (!m) return true;
        return evalNormalizeCycle_(m[1]) === scope.cicloEscolar && evalNormalizeGroup_(m[2]) === scope.grupo;
      };

      const warnings = [];
      const validAcademicKeys = new Set();
      let desempCount = 0;
      let msgCount = 0;

      if (capturaParsed && typeof capturaParsed === 'object' && !Array.isArray(capturaParsed)) {
        for (const [rawKey, entry] of Object.entries(capturaParsed)) {
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
          const isFlatRecord = (
            'manualExam' in entry ||
            'manualGrade' in entry ||
            'adjustedGrade' in entry ||
            'authorizedGrade' in entry ||
            'isAuthorized' in entry ||
            'mode' in entry
          );
          if (isFlatRecord) {
            if (isKeyInActiveScope(rawKey) && isValidCapturaDraftRecord(entry)) {
              validAcademicKeys.add(canonicalizeSubjectStoreKey(rawKey));
            }
          } else {
            // Compatibilidad defensiva de lectura con posibles estructuras anidadas [t][sId]
            for (const [subKey, subEntry] of Object.entries(entry)) {
              if (isValidCapturaDraftRecord(subEntry)) {
                validAcademicKeys.add(`${rawKey}_${subKey}`);
              }
            }
          }
        }
      }

      if (adjustmentsParsed && typeof adjustmentsParsed === 'object' && !Array.isArray(adjustmentsParsed)) {
        for (const [rawKey, entry] of Object.entries(adjustmentsParsed)) {
          if (entry && typeof entry === 'object' && isKeyInActiveScope(rawKey) && isValidEvalGradeValue(entry.adjustedGrade)) {
            validAcademicKeys.add(canonicalizeSubjectStoreKey(rawKey));
          }
        }
      }

      const academicCount = validAcademicKeys.size;

      if (desempParsed && typeof desempParsed === 'object') {
        for (const t in desempParsed) {
          const trimObj = desempParsed[t];
          if (!trimObj || typeof trimObj !== 'object') continue;
          for (const sId in trimObj) {
            const ratings = trimObj[sId]?.ratings || {};
            let hasUnknown = false;
            let validRatingsCount = 0;
            for (const k in ratings) {
              const lvl = String(ratings[k] || '').trim().toUpperCase();
              if (!INDICADORES_DESEMPENO.some(i => i.id === k)) {
                hasUnknown = true;
              } else if (lvl === 'E' || lvl === 'B' || lvl === 'R' || lvl === 'A') {
                validRatingsCount++;
              }
            }
            if (hasUnknown) {
              warnings.push(`Alumno ${sId} en T${t}: contiene valoraciones previas que no corresponden exactamente al catálogo oficial.`);
            }
            if (validRatingsCount > 0) {
              desempCount++;
            }
          }
        }
      }

      if (msgParsed && typeof msgParsed === 'object') {
        for (const t in msgParsed) {
          const trimObj = msgParsed[t];
          if (!trimObj || typeof trimObj !== 'object') continue;
          for (const sId in trimObj) {
            const m = String(trimObj[sId]?.message || trimObj[sId]?.mensaje || '');
            if (m.length > 245) {
              warnings.push(`Alumno ${sId} en T${t}: el mensaje supera 245 caracteres (${m.length} car). Requiere ajuste.`);
            }
            if (m.trim().length > 0) msgCount++;
          }
        }
      }

      return {
        hasDataToMigrate: Boolean(configParsed || academicCount > 0 || desempCount > 0 || msgCount > 0),
        academicCount,
        desempCount,
        msgCount,
        warnings,
        canMigrate: true
      };
    },

    renderDraftMigrationModal() {
      const box = document.getElementById('evalDraftMigrationPreviewBox');
      if (!box) return;
      const preview = this.prepareDraftMigrationPreview();

      let warnHtml = '';
      if (preview.warnings.length > 0) {
        warnHtml = `
          <div style="background: #fff7ed; border: 1px solid #fdba74; padding: 10px; border-radius: 6px; margin-top: 10px;">
            <b style="color: #c2410c; font-size: 12px;">Advertencias de integridad detectadas:</b>
            <ul style="margin: 4px 0 0 16px; padding: 0; font-size: 11px; color: #7c2d12;">
              ${preview.warnings.map(w => `<li>${w}</li>`).join('')}
            </ul>
          </div>
        `;
      }

      box.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; text-align: center; margin-bottom: 12px;">
          <div style="background: #ffffff; border: 1px solid var(--line); padding: 8px; border-radius: 6px;">
            <span class="muted" style="font-size: 11px;">Calificaciones</span>
            <b style="display: block; font-size: 18px; color: var(--navy);">${preview.academicCount}</b>
          </div>
          <div style="background: #ffffff; border: 1px solid var(--line); padding: 8px; border-radius: 6px;">
            <span class="muted" style="font-size: 11px;">Desempeño</span>
            <b style="display: block; font-size: 18px; color: var(--teal);">${preview.desempCount}</b>
          </div>
          <div style="background: #ffffff; border: 1px solid var(--line); padding: 8px; border-radius: 6px;">
            <span class="muted" style="font-size: 11px;">Mensajes</span>
            <b style="display: block; font-size: 18px; color: var(--primary);">${preview.msgCount}</b>
          </div>
        </div>
        <p style="margin: 0; font-size: 12px; color: var(--navy);">
          ${preview.hasDataToMigrate 
            ? 'Los borradores locales analizados son compatibles con la estructura oficial y están listos para persistirse en Google Sheets.' 
            : 'No se encontraron borradores locales pendientes en este dispositivo.'}
        </p>
        ${warnHtml}
      `;
    },

    openDraftMigrationModal() {
      const modal = document.getElementById('evalDraftRecoveryModal');
      if (modal) {
        modal.style.display = 'flex';
        modal.classList.remove('hidden-control');
        this.renderDraftMigrationModal();
      }
    },

    closeDraftMigrationModal() {
      const modal = document.getElementById('evalDraftRecoveryModal');
      if (modal) {
        modal.style.display = 'none';
        modal.classList.add('hidden-control');
      }
    },

    async executeDraftMigration() {
      this.closeDraftMigrationModal();
      if (typeof toast === 'function') toast('Iniciando migración y sincronización de borradores...');
      return await this.syncTrimesterBatch(evalState.trimester);
    }
  };

  // =========================================================================
  // SECCIÓN 10: MOTOR DE CIERRE TRIMESTRAL, BLOQUEO, REAPERTURA E HISTORIAL (ETAPA 7B)
  // =========================================================================

  /**
   * Motor de gestión institucional de cierres y reaperturas
   */
  const EvalClosureEngine = {
    /**
     * Genera un identificador idempotente determinista y estable (Etapa 7B.2)
     */
    generateOperationId(tipo, ciclo, grupo, t, targetId, fingerprint) {
      const base = `${tipo}_${ciclo}_${grupo}_T${t}_${targetId || 'ALL'}`;
      let hash = 0;
      const str = `${base}_${fingerprint || ''}`;
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
      }
      const hex = Math.abs(hash).toString(16).padStart(8, '0');
      return `OP_${base}_${hex}`;
    },
    /**
     * Reconstruye el estado de cierre y sincronización desde el servidor
     */
    async hydrateFromServer(trimester = evalState.trimester, options = {}) {
      return await hydrateTrimesterBundleFromServer(trimester, options);
    },

    /**
     * Ejecuta el cierre individual de la evaluación de un alumno
     */
    async closeIndividual(studentId, motivo = '') {
      const sId = String(studentId);
      const t = evalState.trimester;
      const scope = getNormalizedAcademicScope();
      const ciclo = scope.cicloEscolar;
      const grupo = scope.grupo;

      // 1. Validar en cliente
      const check = evalValidateStudentEligibilityClient(sId, t);
      if (!check.elegible) {
        if (typeof toast === 'function') {
          toast('No se puede cerrar la evaluación: ' + check.motivos.join('; '));
        }
        openStudentRequirementsModal(sId);
        return { success: false, motivos: check.motivos };
      }

      // 2. Ejecutar exclusivamente vía servidor autenticado
      let serverRes = null;
      const isTestEnv = (window.__EVAL_TEST_ENV__ === true);
      const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
      const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
      const canCallServer = (typeof window.server === 'function' && hasSession && hasApiUrl);

      if (!canCallServer && !isTestEnv) {
        if (typeof toast === 'function') toast('No se puede cerrar la evaluación: Se requiere sesión docente activa y conexión con el servidor.');
        return { success: false, error: 'NO_SESSION_OR_OFFLINE' };
      }

      const opId = this.generateOperationId('CLOSE', ciclo, grupo, t, sId, (typeof evalState.syncVersion === 'number' ? evalState.syncVersion : 0) + '_' + (motivo || ''));
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();
      if (canCallServer) {
        try {
          serverRes = await window.server('closeStudentEvaluation', {
            cicloEscolar: ciclo,
            grupo: grupo,
            trimestre: t,
            alumnoId: sId,
            baseVersion: (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0,
            motivo: motivo || 'Cierre individual formal de evaluación trimestral',
            operacionId: opId
          });
          if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
            console.warn('[EvaluacionesTrimestrales] Sesión modificada durante cierre individual; descartando respuesta.');
            return { success: false, error: 'SESSION_CHANGED' };
          }
        } catch (err) {
          if (typeof toast === 'function') toast('Error al cerrar evaluación: ' + err.message);
          return { success: false, error: err.message };
        }
      } else if (isTestEnv) {
        const curVer = (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0;
        serverRes = {
          ok: true,
          data: {
            batchId: 'CLOSE_TEST_' + Date.now(),
            version: curVer + 1,
            studentId: sId,
            status: 'CERRADA'
          }
        };
      }

      if (serverRes && serverRes.ok === true && serverRes.data) {
        const resData = serverRes.data;
        if (typeof resData.version !== 'number') {
          invalidateTrimesterBundleCache(t);
          const freshBundle = await hydrateTrimesterBundleFromServer(t, { force: true });
          if (!freshBundle || typeof freshBundle.version !== 'number') {
            return { success: false, error: 'VERSION_INVALIDA: El servidor no confirmó una versión oficial válida.' };
          }
          evalState.syncVersion = freshBundle.version;
        } else {
          evalState.syncVersion = resData.version;
        }

        if (!evalState.closureStore[t]) evalState.closureStore[t] = {};
        evalState.closureStore[t][sId] = {
          status: 'CERRADA',
          cerradoEn: new Date().toISOString(),
          version: evalState.syncVersion
        };
        saveClosureStore();

        const evalKey = `${ciclo}_${grupo}_T${t}_${sId}`;
        if (!evalState.evaluations[evalKey]) {
          evalState.evaluations[evalKey] = { modalidad: 'Mixta', estado: 'cerrada' };
        } else {
          evalState.evaluations[evalKey].estado = 'cerrada';
        }
        saveEvaluationsStore();

        evalState.historyStore.unshift({
          id: 'HIST_' + Date.now(),
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          alumnoId: sId,
          tipoOperacion: 'cierre_individual',
          versionAnterior: evalState.syncVersion - 1,
          versionNueva: evalState.syncVersion,
          motivoModificacion: motivo || 'Cierre individual formal de evaluación trimestral',
          creadoEn: new Date().toISOString(),
          usuario: getAuthenticatedUser() || 'docente'
        });
        invalidateTrimesterBundleCache(t);
        invalidateEvaluationHistory(t, { preserveLocalTestStore: true });

        if (typeof toast === 'function') toast('✓ Evaluación del alumno cerrada y sellada exitosamente.');
        renderTrackingPanel();
        if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
        return { success: true, data: resData };
      } else {
        const errMsg = serverRes?.error || 'No se pudo cerrar la evaluación.';
        if (typeof toast === 'function') toast('Error: ' + errMsg);
        return { success: false, error: errMsg };
      }
    },

    /**
     * Ejecuta la reapertura controlada con motivo obligatorio
     */
    async reopenIndividual(studentId, motivo) {
      const sId = String(studentId);
      const t = evalState.trimester;
      const scope = getNormalizedAcademicScope();
      const ciclo = scope.cicloEscolar;
      const grupo = scope.grupo;

      if (!motivo || motivo.trim().length < 10) {
        if (typeof toast === 'function') toast('El motivo de reapertura debe contener al menos 10 caracteres.');
        return { success: false, error: 'MOTIVO_INVALIDO' };
      }

      let serverRes = null;
      const isTestEnv = (window.__EVAL_TEST_ENV__ === true);
      const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
      const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
      const canCallServer = (typeof window.server === 'function' && hasSession && hasApiUrl);

      if (!canCallServer && !isTestEnv) {
        if (typeof toast === 'function') toast('No se puede reabrir la evaluación: Se requiere sesión docente activa y conexión con el servidor.');
        return { success: false, error: 'NO_SESSION_OR_OFFLINE' };
      }

      const opId = this.generateOperationId('REOPEN', ciclo, grupo, t, sId, (typeof evalState.syncVersion === 'number' ? evalState.syncVersion : 0) + '_' + motivo.trim());
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();
      if (canCallServer) {
        try {
          serverRes = await window.server('reopenStudentEvaluation', {
            cicloEscolar: ciclo,
            grupo: grupo,
            trimestre: t,
            alumnoId: sId,
            baseVersion: (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0,
            motivo: motivo.trim(),
            operacionId: opId
          });
          if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
            console.warn('[EvaluacionesTrimestrales] Sesión modificada durante reapertura individual; descartando respuesta.');
            return { success: false, error: 'SESSION_CHANGED' };
          }
        } catch (err) {
          if (typeof toast === 'function') toast('Error al reabrir evaluación: ' + err.message);
          return { success: false, error: err.message };
        }
      } else if (isTestEnv) {
        const curVer = (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0;
        serverRes = {
          ok: true,
          data: {
            batchId: 'REOPEN_TEST_' + Date.now(),
            version: curVer + 1,
            studentId: sId,
            status: 'EN_CORRECCION'
          }
        };
      }

      if (serverRes && serverRes.ok === true && serverRes.data) {
        const resData = serverRes.data;
        if (typeof resData.version !== 'number') {
          invalidateTrimesterBundleCache(t);
          const freshBundle = await hydrateTrimesterBundleFromServer(t, { force: true });
          if (!freshBundle || typeof freshBundle.version !== 'number') {
            return { success: false, error: 'VERSION_INVALIDA: El servidor no confirmó una versión oficial válida.' };
          }
          evalState.syncVersion = freshBundle.version;
        } else {
          evalState.syncVersion = resData.version;
        }

        if (!evalState.closureStore[t]) evalState.closureStore[t] = {};
        evalState.closureStore[t][sId] = {
          status: 'EN_CORRECCION',
          motivoReapertura: motivo.trim(),
          reabiertoEn: new Date().toISOString(),
          version: evalState.syncVersion
        };
        saveClosureStore();

        if (evalState.desempenoStore?.[t]?.[sId]) {
          evalState.desempenoStore[t][sId].isReviewed = false;
          saveDesempenoStore();
        }

        const evalKey = `${ciclo}_${grupo}_T${t}_${sId}`;
        if (evalState.evaluations[evalKey]) {
          evalState.evaluations[evalKey].estado = 'en_correccion';
          saveEvaluationsStore();
        }

        evalState.historyStore.unshift({
          id: 'HIST_' + Date.now(),
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          alumnoId: sId,
          tipoOperacion: 'reapertura_individual',
          versionAnterior: evalState.syncVersion - 1,
          versionNueva: evalState.syncVersion,
          motivoModificacion: motivo.trim(),
          creadoEn: new Date().toISOString(),
          usuario: getAuthenticatedUser() || 'docente'
        });
        invalidateTrimesterBundleCache(t);
        invalidateEvaluationHistory(t, { preserveLocalTestStore: true });

        if (typeof toast === 'function') toast('🔓 Evaluación reabierta en corrección. Se exige nueva revisión de los 23 indicadores.');
        renderTrackingPanel();
        if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
        return { success: true, data: resData };
      } else {
        const errMsg = serverRes?.error || 'No se pudo reabrir la evaluación.';
        if (typeof toast === 'function') toast('Error: ' + errMsg);
        return { success: false, error: errMsg };
      }
    },

    /**
     * Genera la vista previa del cierre grupal sin realizar escrituras
     */
    async previewGroupClose(trimester = evalState.trimester) {
      const t = trimester;
      const students = getStudentsList();
      const cerradas = [];
      const elegibles = [];
      const pendientes = [];

      students.forEach(s => {
        const cStatus = getStudentClosureStatus(s.id, t);
        const num = resolveOfficialListNumber(s);
        const sName = typeof fullName === 'function' ? fullName(s) : (s.nombreCompleto || s.nombres || 'Alumno');
        if (cStatus.isClosed) {
          cerradas.push({ id: s.id, nombre: sName, numeroLista: num });
        } else {
          const check = evalValidateStudentEligibilityClient(s.id, t);
          if (check.elegible) {
            elegibles.push({ id: s.id, nombre: sName, numeroLista: num });
          } else {
            pendientes.push({ id: s.id, nombre: sName, numeroLista: num, motivos: check.motivos });
          }
        }
      });

      return {
        total: students.length,
        cerradasCount: cerradas.length,
        elegiblesCount: elegibles.length,
        pendientesCount: pendientes.length,
        cerradas,
        elegibles,
        pendientes
      };
    },

    /**
     * TÍTULO: Ejecución controlada del cierre grupal (trimestre_completo) con validación previa y confirmación real del servidor
     * NOMBRE TÉCNICO: EvalClosureEngine.executeGroupClose
     * FECHA DE CREACIÓN: 27/11/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
     * QUÉ HACE:
     *   Revalida el 100% de los requisitos académicos y la sincronización confirmada del trimestre antes de
     *   invocar 'closeTrimesterBatch' en el servidor; cambia estados a CERRADA exclusivamente tras recibir
     *   confirmación real del servidor (jamás ante rechazo o fallo).
     * HISTORIAL:
     *   - 27/11/2026: Creación inicial.
     *   - 06/12/2026 (Modificación funcional — Etapa 7B): Exigencia estricta de sincronización confirmada previa,
     *     validación de modo 'trimestre_completo' y compatibilidad con window.API_URL.
     */
    async executeGroupClose(modo = 'trimestre_completo', motivo = '', trimester = evalState.trimester) {
      const t = trimester;
      const scope = getNormalizedAcademicScope();
      const ciclo = scope.cicloEscolar;
      const grupo = scope.grupo;

      const readiness = evaluateGroupDeliveryReadiness(t);
      if (!readiness.isSynced) {
        if (typeof toast === 'function') toast('No se puede ejecutar el cierre grupal: existen cambios pendientes de sincronizar con Google Sheets.');
        return { success: false, error: 'UNSYNCED_CHANGES' };
      }

      const preview = await this.previewGroupClose(t);
      if (modo === 'trimestre_completo' && (preview.total === 0 || preview.pendientesCount > 0 || readiness.incompleteCount > 0)) {
        const faltantes = Math.max(preview.pendientesCount, readiness.incompleteCount);
        if (typeof toast === 'function') toast(`No se puede cerrar el trimestre completo: existen ${faltantes} alumnos con requisitos pendientes.`);
        return { success: false, error: 'TRIMESTRE_INCOMPLETO', pendientes: preview.pendientes };
      }
      if (preview.elegiblesCount === 0 && modo !== 'trimestre_completo') {
        if (typeof toast === 'function') toast('No hay evaluaciones pendientes elegibles para cierre.');
        return { success: false, error: 'SIN_ELEGIBLES' };
      }

      let serverRes = null;
      const isTestEnv = (window.__EVAL_TEST_ENV__ === true);
      const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
      const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
      const canCallServer = (typeof window.server === 'function' && hasSession && hasApiUrl);

      if (!canCallServer && !isTestEnv) {
        if (typeof toast === 'function') toast('No se puede realizar el cierre grupal: Se requiere sesión docente activa y conexión con el servidor.');
        return { success: false, error: 'NO_SESSION_OR_OFFLINE' };
      }

      const opId = this.generateOperationId('GROUP_' + modo, ciclo, grupo, t, 'ALL', (typeof evalState.syncVersion === 'number' ? evalState.syncVersion : 0) + '_' + (motivo || '') + '_' + preview.elegiblesCount);
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();
      if (canCallServer) {
        try {
          serverRes = await window.server('closeTrimesterBatch', {
            cicloEscolar: ciclo,
            grupo: grupo,
            trimestre: t,
            baseVersion: (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0,
            modo: modo,
            preview: false,
            motivo: motivo || (modo === 'trimestre_completo' ? 'Cierre oficial institucional del trimestre completo' : `Cierre grupal de ${preview.elegiblesCount} evaluaciones completas`),
            operacionId: opId
          });
          if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
            console.warn('[EvaluacionesTrimestrales] Sesión modificada durante cierre grupal; descartando respuesta.');
            return { success: false, error: 'SESSION_CHANGED' };
          }
        } catch (err) {
          if (typeof toast === 'function') toast('Error en cierre grupal: ' + err.message);
          return { success: false, error: err.message };
        }
      } else if (isTestEnv) {
        const curVer = (typeof evalState.syncVersion === 'number') ? evalState.syncVersion : 0;
        serverRes = {
          ok: true,
          data: {
            batchId: 'GROUP_CLOSE_TEST_' + Date.now(),
            version: curVer + 1,
            modo: modo,
            cerradasCount: preview.elegiblesCount,
            cerradas: (preview.elegibles || []).map(e => e.id),
            estadoPeriodo: modo === 'trimestre_completo' ? 'cerrado' : 'activo'
          }
        };
      }

      if (serverRes && serverRes.ok === true && serverRes.data) {
        const resData = serverRes.data;
        if (typeof resData.version !== 'number') {
          invalidateTrimesterBundleCache(t);
          const freshBundle = await hydrateTrimesterBundleFromServer(t, { force: true });
          if (!freshBundle || typeof freshBundle.version !== 'number') {
            return { success: false, error: 'VERSION_INVALIDA: El servidor no confirmó una versión oficial válida.' };
          }
          evalState.syncVersion = freshBundle.version;
        } else {
          evalState.syncVersion = resData.version;
        }

        if (!evalState.closureStore[t]) evalState.closureStore[t] = {};
        // No utilizar elegibles de la vista previa como respaldo del resultado oficial
        if (!Array.isArray(resData.cerradas)) {
          invalidateTrimesterBundleCache(t);
          const freshBundle = await hydrateTrimesterBundleFromServer(t, { force: true });
          if (freshBundle && Array.isArray(freshBundle.calificaciones)) {
            resData.cerradas = Array.from(new Set(freshBundle.calificaciones.filter(c => c.status === 'CERRADA').map(c => String(c.alumnoId))));
          } else {
            return { success: false, error: 'RESPUESTA_INCOMPLETA: El servidor no proporcionó la lista oficial de alumnos cerrados.' };
          }
        }
        const closedIds = resData.cerradas;

        closedIds.forEach(cId => {
          evalState.closureStore[t][cId] = {
            status: 'CERRADA',
            cerradoEn: new Date().toISOString(),
            version: evalState.syncVersion
          };
          const evalKey = `${ciclo}_${grupo}_T${t}_${cId}`;
          if (evalState.evaluations[evalKey]) evalState.evaluations[evalKey].estado = 'cerrada';
        });
        saveClosureStore();
        saveEvaluationsStore();

        const scopeKey = getTrimesterKey(t);
        evalState.serverConfirmedBundleByScope = evalState.serverConfirmedBundleByScope || {};
        evalState.serverConfirmedBundleByScope[scopeKey] = {
          version: evalState.syncVersion,
          hydratedAt: new Date().toISOString()
        };

        if (modo === 'trimestre_completo' && evalState.config?.periodos?.[t]) {
          evalState.config.periodos[t].estado = 'completed';
          saveConfigStore();
        }

        evalState.historyStore.unshift({
          id: 'HIST_' + Date.now(),
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          alumnoId: 'GRUPO_COMPLETO',
          tipoOperacion: modo === 'trimestre_completo' ? 'cierre_trimestre' : 'cierre_grupal',
          versionAnterior: evalState.syncVersion - 1,
          versionNueva: evalState.syncVersion,
          motivoModificacion: motivo || `Cierre grupal de ${preview.elegiblesCount} alumnos`,
          creadoEn: new Date().toISOString(),
          usuario: getAuthenticatedUser() || 'docente'
        });
        invalidateTrimesterBundleCache(t);
        invalidateEvaluationHistory(t, { preserveLocalTestStore: true });

        if (typeof toast === 'function') {
          toast(modo === 'trimestre_completo' ? '🏆 Trimestre completo cerrado institucionalmente.' : `✓ Cierre grupal completado: ${preview.elegiblesCount} evaluaciones selladas.`);
        }
        renderTrackingPanel();
        renderTrimesterSelector();
        if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
        return { success: true, data: resData };
      } else {
        const errMsg = serverRes?.error || 'No se pudo ejecutar el cierre grupal.';
        if (typeof toast === 'function') toast('Error: ' + errMsg);
        return { success: false, error: errMsg };
      }
    },

    /**
     * TÍTULO: Publicación grupal segura e idempotente de Evaluaciones Trimestrales a tutores (Etapa 7C)
     * NOMBRE TÉCNICO: EvalClosureEngine.publishGroup
     * FECHA DE CREACIÓN: 06/12/2026
     * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
     * QUÉ HACE:
     *   Revalida en cliente todos los requisitos de publicación grupal (padrón no vacío, 100% completos,
     *   cerrados, sincronizados, versión consolidada válida y autorización docente), invoca
     *   'publishTrimesterGroup' en Apps Script con identificador determinista 'operacionId' y actualiza
     *   los estados a PUBLICADO exclusivamente tras recibir confirmación real y sin ambigüedades del servidor.
     * PARA QUÉ SIRVE:
     *   Emitir versiones publicadas inmutables (v1, v2, ...) independientes de borradores o correcciones.
     * PARÁMETROS:
     *   @param {string} [motivo=''] Motivo de publicación (obligatorio >= 10 car en republicación).
     *   @param {number} [trimester=evalState.trimester] Trimestre escolar.
     * RESULTADO: @return {Promise<Object>} { success: boolean, data?: Object, error?: string }
     * HISTORIAL: - 06/12/2026 (Modificación funcional — Etapa 7C): Creación inicial.
     */
    publishInFlight: false,
    async publishGroup(motivo = '', trimester = evalState.trimester) {
      if (this.publishInFlight) {
        if (typeof toast === 'function') toast('Ya existe una publicación grupal en proceso. Espera confirmación del servidor.');
        return { success: false, error: 'PUBLISH_IN_FLIGHT' };
      }

      const t = Number(trimester) || 1;
      const scope = getNormalizedAcademicScope();
      const ciclo = scope.cicloEscolar;
      const grupo = scope.grupo;
      const students = getStudentsList() || [];

      if (students.length === 0) {
        if (typeof toast === 'function') toast('No se puede publicar: el padrón autorizado está vacío.');
        return { success: false, error: 'PADRON_VACIO' };
      }

      const readiness = evaluateGroupDeliveryReadiness(t);
      if (!readiness.canPublishGroup) {
        if (typeof toast === 'function') toast(readiness.blockReason || 'No se cumplen los requisitos para publicar.');
        return { success: false, error: 'REQUISITOS_PUBLICACION_NO_CUMPLIDOS', reason: readiness.blockReason };
      }

      const motivoClean = String(motivo || '').trim();
      if (readiness.isRepublication && motivoClean.length < 10) {
        if (typeof toast === 'function') toast('Debes indicar el motivo de la nueva publicación (mínimo 10 caracteres).');
        return { success: false, error: 'MOTIVO_REPUBLICACION_OBLIGATORIO' };
      }

      const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
      const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
      const canCallServer = (typeof window.server === 'function' && hasSession && hasApiUrl);

      if (!canCallServer) {
        if (typeof toast === 'function') toast('No se puede publicar: se requiere sesión docente activa y conexión confirmada con el servidor.');
        return { success: false, error: 'NO_SESSION_OR_OFFLINE' };
      }

      const baseVer = readiness.serverVersion;
      const opId = this.generateOperationId('PUB_GRUPO', ciclo, grupo, t, 'ALL', `${baseVer}_${motivoClean}_${students.length}`);
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();

      this.publishInFlight = true;
      let serverRes = null;
      try {
        serverRes = await window.server('publishTrimesterGroup', {
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          baseVersion: baseVer,
          operacionId: opId,
          motivo: motivoClean || `Publicación grupal oficial de evaluaciones del trimestre ${t}`,
          alumnosEsperados: students.map(s => String(s.id))
        });

        if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen) {
          console.warn('[EvaluacionesTrimestrales] Sesión modificada durante publicación grupal; descartando respuesta.');
          return { success: false, error: 'SESSION_CHANGED' };
        }
      } catch (err) {
        if (typeof toast === 'function') toast('Error de conexión al publicar: ' + err.message);
        return { success: false, error: err.message };
      } finally {
        this.publishInFlight = false;
      }

      // Cambiar a PUBLICADO EXCLUSIVAMENTE tras confirmación explícita y no ambigua del servidor
      if (serverRes && serverRes.ok === true && serverRes.data && typeof serverRes.data.version === 'number' && Array.isArray(serverRes.data.publicados) && serverRes.data.publicados.length === students.length) {
        const resData = serverRes.data;
        evalState.syncVersion = resData.version;
        const scopeKey = getTrimesterKey(t);
        evalState.syncVersions = evalState.syncVersions || {};
        evalState.syncVersions[scopeKey] = resData.version;
        evalState.serverConfirmedBundleByScope = evalState.serverConfirmedBundleByScope || {};
        evalState.serverConfirmedBundleByScope[scopeKey] = {
          version: resData.version,
          hydratedAt: new Date().toISOString()
        };

        if (!evalState.closureStore[t]) evalState.closureStore[t] = {};
        resData.publicados.forEach(pId => {
          evalState.closureStore[t][String(pId)] = {
            status: 'PUBLICADA',
            publicada: true,
            publicadoEn: resData.publicadoEn || new Date().toISOString(),
            publicacionVersion: resData.publicacionVersion || 1,
            version: resData.version
          };
          const evalKey = `${ciclo}_${grupo}_T${t}_${pId}`;
          if (evalState.evaluations[evalKey]) evalState.evaluations[evalKey].estado = 'publicada';
        });
        saveClosureStore();
        saveEvaluationsStore();

        evalState.publicationStore = evalState.publicationStore || { 1: null, 2: null, 3: null };
        evalState.publicationStore[t] = {
          publicada: true,
          publicacionVersion: resData.publicacionVersion || 1,
          versionLote: resData.version,
          batchIdPublicado: resData.batchId,
          publicadoEn: resData.publicadoEn || new Date().toISOString(),
          publicadoPor: resData.publicadoPor || requestUser || 'docente',
          totalPublicados: resData.totalPublicados || resData.publicados.length,
          notificacionesEnviadas: false,
          hayCambiosPosteriores: false
        };

        if (evalState.config?.periodos?.[t]) {
          evalState.config.periodos[t].estado = 'published';
          saveConfigStore();
        }

        evalState.historyStore.unshift({
          id: 'HIST_' + Date.now(),
          cicloEscolar: ciclo,
          grupo: grupo,
          trimestre: t,
          alumnoId: 'GRUPO_COMPLETO',
          tipoOperacion: resData.tipoOperacion || 'publicacion_grupal',
          versionAnterior: resData.version - 1,
          versionNueva: resData.version,
          motivoModificacion: motivoClean || `Publicación grupal oficial v${resData.publicacionVersion || 1} (${resData.publicados.length} informes)`,
          creadoEn: resData.publicadoEn || new Date().toISOString(),
          usuario: resData.publicadoPor || requestUser || 'docente'
        });
        invalidateTrimesterBundleCache(t);
        invalidateEvaluationHistory(t, { preserveLocalTestStore: true });

        if (typeof toast === 'function') {
          toast(`✓ Publicación grupal v${resData.publicacionVersion || 1} confirmada: ${resData.publicados.length} informes publicados.`);
        }
        renderTrackingPanel();
        renderTrimesterSelector();
        if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') renderCapturaIndividual();
        return { success: true, data: resData };
      }

      const errMsg = serverRes?.error || 'Respuesta ambigua o incompleta del servidor. No se confirmó la publicación.';
      if (typeof toast === 'function') toast('Publicación no confirmada: ' + errMsg);
      return { success: false, error: errMsg };
    },

    /**
     * Consulta bajo demanda el historial inmutable de auditoría (Etapa 9.2.D.4).
     * Distingue estados idle/loading/loaded/empty/error, evita solicitudes duplicadas
     * y descarta respuestas obsoletas al cambiar de trimestre, invalidar o cerrar sesión.
     */
    async fetchHistory(studentId = null, trimester = evalState.trimester, options = {}) {
      const t = Number(trimester) || evalState.trimester || 1;
      const sKey = studentId ? String(studentId).trim() : 'ALL';
      const scope = getNormalizedAcademicScope();
      const ciclo = scope.cicloEscolar;
      const grupo = scope.grupo;
      const cacheKey = `${ciclo}_${grupo}_T${t}_${sKey}`;

      evalState.historyMetaByScope = evalState.historyMetaByScope || {};
      const requestUser = getAuthenticatedUser();
      const requestGen = getActiveSessionGeneration();

      const existing = evalState.historyMetaByScope[cacheKey];
      const sameSession = Boolean(existing && existing.user === requestUser && existing.sessionGen === requestGen);

      // Reutilizar historial ya cargado/vacío sin duplicar solicitudes (salvo force: true)
      if (!options.force && sameSession && (existing.status === 'loaded' || existing.status === 'empty') && Array.isArray(existing.items)) {
        return existing.items.slice();
      }

      // Deduplicar solicitud concurrente en vuelo para exactamente el mismo ámbito y sesión
      if (!options.force && sameSession && existing.status === 'loading' && existing.inFlightPromise) {
        return existing.inFlightPromise;
      }

      const isTestEnv = (window.__EVAL_TEST_ENV__ === true);
      const hasSession = (typeof sessionToken === 'string' && sessionToken.length >= 8) || (typeof window.sessionToken === 'string' && window.sessionToken.length >= 8);
      const hasApiUrl = (typeof API_URL === 'string' && API_URL.length > 10) || (typeof window.API_URL === 'string' && window.API_URL.length > 10);
      const canCallServer = (typeof window.server === 'function' && hasSession && hasApiUrl);

      if (canCallServer) {
        const nextSeq = (existing?.seq || 0) + 1;
        const entry = {
          status: 'loading',
          count: existing ? existing.count : null,
          items: null,
          error: null,
          user: requestUser,
          sessionGen: requestGen,
          seq: nextSeq,
          inFlightPromise: null
        };
        evalState.historyMetaByScope[cacheKey] = entry;

        const runPromise = (async () => {
          try {
            const res = await window.server('getEvaluationHistory', {
              cicloEscolar: ciclo,
              grupo: grupo,
              trimestre: t,
              alumnoId: studentId || null
            });
            const currentEntry = evalState.historyMetaByScope[cacheKey];
            if (getAuthenticatedUser() !== requestUser || getActiveSessionGeneration() !== requestGen || !currentEntry || currentEntry.seq !== nextSeq) {
              console.warn('[EvaluacionesTrimestrales] Respuesta obsoleta de historial descartada (sesión o versión modificada).');
              return [];
            }
            if (res && res.ok && Array.isArray(res.data)) {
              const items = res.data.slice();
              currentEntry.status = items.length > 0 ? 'loaded' : 'empty';
              currentEntry.count = items.length;
              currentEntry.items = items;
              currentEntry.error = null;
              currentEntry.inFlightPromise = null;
              if (sKey === 'ALL' && evalState.trimester === t) {
                evalState.historyStore = items.slice();
              }
              return items.slice();
            }
            currentEntry.status = 'error';
            currentEntry.error = (res && res.error) ? String(res.error) : 'No fue posible recuperar el historial desde el servidor.';
            currentEntry.inFlightPromise = null;
            return [];
          } catch (e) {
            const currentEntry = evalState.historyMetaByScope[cacheKey];
            if (currentEntry && currentEntry.seq === nextSeq) {
              currentEntry.status = 'error';
              currentEntry.error = (e && e.message) ? String(e.message) : 'Error de conexión al consultar historial.';
              currentEntry.inFlightPromise = null;
            }
            console.warn('Error al consultar historial remoto:', e);
            return [];
          }
        })();

        entry.inFlightPromise = runPromise;
        return runPromise;
      }

      if (isTestEnv) {
        return evalState.historyStore.filter(h => {
          if (studentId && h.alumnoId !== studentId && h.alumnoId !== 'GRUPO_COMPLETO') return false;
          return true;
        });
      }

      return [];
    }
  };

  /**
   * TÍTULO: Invalidación de caché de historial diferido por trimestre
   * NOMBRE TÉCNICO: invalidateEvaluationHistory
   * FECHA DE CREACIÓN: 12/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   * QUÉ HACE: Invalida todas las entradas de historyMetaByScope del trimestre indicado (grupo y alumnos),
   *           incrementa su secuencia para descartar respuestas en vuelo y opcionalmente limpia historyStore.
   * PARA QUÉ SIRVE: Asegurar que tras guardar, cerrar, reabrir o publicar, la siguiente consulta de historial
   *                 obtenga la versión actualizada desde EvalVersiones.
   * PARÁMETROS:
   *   @param {number} [trimester=evalState.trimester] Trimestre a invalidar.
   *   @param {Object} [opts] { preserveLocalTestStore?: boolean }.
   * RESULTADO: @return {void}
   */
  function invalidateEvaluationHistory(trimester = evalState.trimester, opts = {}) {
    const t = Number(trimester) || evalState.trimester || 1;
    const scope = getNormalizedAcademicScope();
    const prefix = `${scope.cicloEscolar}_${scope.grupo}_T${t}_`;
    evalState.historyMetaByScope = evalState.historyMetaByScope || {};
    Object.keys(evalState.historyMetaByScope).forEach(k => {
      if (k.startsWith(prefix)) {
        const prev = evalState.historyMetaByScope[k];
        evalState.historyMetaByScope[k] = {
          status: 'idle',
          count: null,
          items: null,
          error: null,
          user: null,
          sessionGen: null,
          seq: (prev?.seq || 0) + 1,
          inFlightPromise: null
        };
      }
    });
    if (!opts.preserveLocalTestStore && evalState.trimester === t) {
      evalState.historyStore = [];
    }
  }

  /**
   * TÍTULO: Consulta del estado actual de carga diferida del historial
   * NOMBRE TÉCNICO: getEvaluationHistoryState
   * FECHA DE CREACIÓN: 12/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 12/12/2026
   * QUÉ HACE: Devuelve una instantánea sanitizada del estado ('idle'|'loading'|'loaded'|'empty'|'error'),
   *           conteo y mensaje de error del historial para un alumno/trimestre.
   * PARÁMETROS:
   *   @param {string|null} [studentId=null] Alumno o null para historial grupal.
   *   @param {number} [trimester=evalState.trimester] Trimestre.
   * RESULTADO: @return {{ status: string, count: number|null, error: string|null }}
   */
  function getEvaluationHistoryState(studentId = null, trimester = evalState.trimester) {
    const t = Number(trimester) || evalState.trimester || 1;
    const sKey = studentId ? String(studentId).trim() : 'ALL';
    const scope = getNormalizedAcademicScope();
    const cacheKey = `${scope.cicloEscolar}_${scope.grupo}_T${t}_${sKey}`;
    const entry = (evalState.historyMetaByScope || {})[cacheKey];
    if (!entry) return { status: 'idle', count: null, error: null };
    return { status: entry.status, count: entry.count, error: entry.error || null };
  }

  /**
   * Asegura la existencia en el DOM de los contenedores modales para las acciones de la Etapa 7B
   */
  function ensureClosureModalsInDom() {
    if (document.getElementById('evalClosureModalsRoot')) return;

    const root = document.createElement('div');
    root.id = 'evalClosureModalsRoot';

    root.innerHTML = `
      <!-- Modal 1: Cierre Grupal y Vista Previa -->
      <div id="evalGroupCloseModal" class="eval-custom-modal-backdrop" style="display: none;">
        <div class="eval-custom-modal" role="dialog" aria-modal="true" aria-labelledby="evalGroupCloseTitle">
          <div class="eval-custom-modal-header">
            <h3 id="evalGroupCloseTitle">⚙️ Cierre Grupal de Evaluaciones Trimestrales</h3>
            <button type="button" class="btn small" data-action="eval-close-group-close-modal" aria-label="Cerrar modal">✕</button>
          </div>
          <div class="eval-custom-modal-body">
            <div class="eval-group-close-tabs">
              <button type="button" class="eval-group-close-tab-btn active" data-action="eval-tab-group-close-mode" data-mode="trimestre_completo">
                Cerrar trimestre completo
              </button>
              <button type="button" class="eval-group-close-tab-btn" data-action="eval-tab-group-close-mode" data-mode="pendientes">
                Consultar pendientes
              </button>
            </div>
            <div id="evalGroupCloseModalContent">
              <p class="muted" style="text-align: center; padding: 20px;">Cargando vista previa...</p>
            </div>
          </div>
          <div class="eval-custom-modal-footer">
            <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-close-group-close-modal">Cancelar</button>
            <button type="button" class="btn primary eval-btn-tactile" id="evalBtnExecuteGroupClose" data-action="eval-execute-group-close">
              Confirmar Cierre Grupal
            </button>
          </div>
        </div>
      </div>

      <!-- Modal 2: Requisitos Institucionales de Evaluación -->
      <div id="evalStudentRequirementsModal" class="eval-custom-modal-backdrop" style="display: none;">
        <div class="eval-custom-modal" role="dialog" aria-modal="true" aria-labelledby="evalReqModalTitle">
          <div class="eval-custom-modal-header">
            <h3 id="evalReqModalTitle">📋 Requisitos de Evaluación</h3>
            <button type="button" class="btn small" data-action="eval-close-student-requirements" aria-label="Cerrar modal">✕</button>
          </div>
          <div class="eval-custom-modal-body" id="evalReqModalBody">
            <p class="muted" style="text-align: center; padding: 20px;">Cargando requisitos...</p>
          </div>
          <div class="eval-custom-modal-footer">
            <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-close-student-requirements">Cerrar</button>
          </div>
        </div>
      </div>

      <!-- Modal 3: Reapertura Justificada -->
      <div id="evalReopenModal" class="eval-custom-modal-backdrop" style="display: none;">
        <div class="eval-custom-modal" role="dialog" aria-modal="true" aria-labelledby="evalReopenModalTitle">
          <div class="eval-custom-modal-header">
            <h3 id="evalReopenModalTitle">🔓 Reapertura Justificada de Evaluación</h3>
            <button type="button" class="btn small" data-action="eval-close-reopen-modal" aria-label="Cerrar modal">✕</button>
          </div>
          <div class="eval-custom-modal-body">
            <div style="background: #fff8e6; border: 1px solid #fae19d; padding: 12px; border-radius: 8px; margin-bottom: 14px;">
              <b style="color: #a46d00; font-size: 13px;">⚠️ Importante para la auditoría institucional:</b>
              <p style="margin: 4px 0 0; font-size: 12px; color: #78350f;">
                La reapertura desbloquea las calificaciones del alumno, lo coloca en estado <strong>En Corrección</strong> y exige una nueva revisión de los 23 indicadores antes de poder cerrar nuevamente.
              </p>
            </div>
            <label for="evalReopenMotivoInput" style="display: block; font-weight: 700; margin-bottom: 6px; font-size: 13px; color: var(--navy);">
              Motivo justificado de la reapertura (mínimo 10 caracteres) *:
            </label>
            <textarea id="evalReopenMotivoInput" class="input" rows="4" style="width: 100%; box-sizing: border-box; resize: vertical;"
                      placeholder="Ejemplo: Se actualiza calificación de examen y se complementan valoraciones de hábitos tras revisión médica justificada..."></textarea>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; font-size: 11px;">
              <span id="evalReopenCharCount" class="muted">0 / 10 caracteres mínimos</span>
              <span class="text-muted">Se registrará en el historial inmutable</span>
            </div>
          </div>
          <div class="eval-custom-modal-footer">
            <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-close-reopen-modal">Cancelar</button>
            <button type="button" class="btn primary eval-btn-tactile" id="evalBtnConfirmReopenAction" data-action="eval-confirm-reopen" disabled style="background: #dc2626; border-color: #dc2626;">
              Confirmar Reapertura
            </button>
          </div>
        </div>
      </div>

      <!-- Modal 4: Historial de Modificaciones y Versiones -->
      <div id="evalHistoryModal" class="eval-custom-modal-backdrop" style="display: none;">
        <div class="eval-custom-modal" style="max-width: 780px;" role="dialog" aria-modal="true" aria-labelledby="evalHistoryModalTitle">
          <div class="eval-custom-modal-header">
            <h3 id="evalHistoryModalTitle">📜 Historial de Modificaciones y Auditoría</h3>
            <button type="button" class="btn small" data-action="eval-close-history-modal" aria-label="Cerrar modal">✕</button>
          </div>
          <div class="eval-custom-modal-body" id="evalHistoryModalBody">
            <p class="muted" style="text-align: center; padding: 20px;">Cargando historial...</p>
          </div>
          <div class="eval-custom-modal-footer">
            <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-close-history-modal">Cerrar</button>
          </div>
        </div>
      </div>

      <!-- Modal 5: Confirmación de Publicación Grupal a Tutores (Etapa 7C — 0 escrituras al abrir/cancelar) -->
      <div id="evalGroupPublishModal" class="eval-custom-modal-backdrop" style="display: none;">
        <div class="eval-custom-modal" style="max-width: 560px;" role="dialog" aria-modal="true" aria-labelledby="evalGroupPublishTitle">
          <div class="eval-custom-modal-header">
            <h3 id="evalGroupPublishTitle">📤 Confirmar publicación grupal a tutores</h3>
            <button type="button" class="btn small" data-action="eval-close-group-publish-modal" aria-label="Cerrar modal">✕</button>
          </div>
          <div class="eval-custom-modal-body" id="evalGroupPublishModalBody">
            <p class="muted" style="text-align: center; padding: 16px;">Verificando resumen de publicación...</p>
          </div>
          <div class="eval-custom-modal-footer">
            <button type="button" class="btn secondary eval-btn-tactile" data-action="eval-close-group-publish-modal">Cancelar</button>
            <button type="button" class="btn eval-btn-deliver-ready eval-btn-tactile" id="evalBtnConfirmGroupPublish" data-action="eval-confirm-group-publish">
              Confirmar publicación
            </button>
          </div>
        </div>
      </div>
    `;

    const targetContainer = document.getElementById('view-evaluaciones-trimestrales') || document.body;
    targetContainer.appendChild(root);

    // Event listener para contador de caracteres de reapertura
    const reopenInput = document.getElementById('evalReopenMotivoInput');
    if (reopenInput) {
      reopenInput.addEventListener('input', e => {
        const val = e.target.value.trim();
        const countSpan = document.getElementById('evalReopenCharCount');
        const confirmBtn = document.getElementById('evalBtnConfirmReopenAction');
        if (countSpan) {
          countSpan.textContent = `${val.length} / 10 caracteres mínimos`;
          countSpan.style.color = val.length >= 10 ? '#166534' : '#dc2626';
          countSpan.style.fontWeight = val.length >= 10 ? '700' : 'normal';
        }
        if (confirmBtn) {
          confirmBtn.disabled = val.length < 10;
        }
      });
    }
  }

  /**
   * Abre y renderiza el modal de Cierre Grupal
   */
  async function openGroupCloseModal() {
    ensureClosureModalsInDom();
    const modal = document.getElementById('evalGroupCloseModal');
    if (!modal) return;
    modal.style.display = 'flex';
    evalState.groupCloseMode = 'trimestre_completo';
    await renderGroupCloseModalContent();
  }

  function closeGroupCloseModal() {
    const modal = document.getElementById('evalGroupCloseModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * TÍTULO: Ventana compacta de confirmación de publicación grupal a tutores (0 escrituras al abrir)
   * NOMBRE TÉCNICO: openGroupPublishModal
   * FECHA DE CREACIÓN: 06/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 06/12/2026
   * QUÉ HACE:
   *   Muestra el resumen exacto del trimestre, ciclo, grado/grupo, totales de alumnos/completos/pendientes,
   *   alcance de datos publicados y advertencia sobre correcciones posteriores. No realiza ninguna escritura
   *   hasta que el docente confirme expresamente la publicación.
   * PARÁMETROS: Ninguno.
   * RESULTADO: @return {void}
   * HISTORIAL: - 06/12/2026 (Modificación funcional — Etapa 7C): Creación inicial.
   */
  function openGroupPublishModal() {
    const t = evalState.trimester;
    const readiness = evaluateGroupDeliveryReadiness(t);
    if (!readiness.canPublishGroup) {
      if (typeof toast === 'function') toast(readiness.blockReason || 'No es posible publicar todavía.');
      return;
    }

    ensureClosureModalsInDom();
    const modal = document.getElementById('evalGroupPublishModal');
    const body = document.getElementById('evalGroupPublishModalBody');
    const titleEl = document.getElementById('evalGroupPublishTitle');
    const confirmBtn = document.getElementById('evalBtnConfirmGroupPublish');
    if (!modal || !body) return;

    const scope = getNormalizedAcademicScope();
    const displayGroup = state?.config?.gradoGrupo || scope.grupo || '4.° A';
    const nextPubVer = (readiness.pubMeta?.publicacionVersion || 0) + 1;
    const isRepub = readiness.isRepublication;

    if (titleEl) {
      titleEl.textContent = isRepub
        ? `📤 Confirmar nueva publicación grupal (v${nextPubVer})`
        : `📤 Confirmar publicación grupal a tutores (v${nextPubVer})`;
    }

    body.innerHTML = `
      <div class="eval-pub-confirm-grid">
        <div class="eval-pub-confirm-card">
          <span>Trimestre</span>
          <b>Trimestre ${t}</b>
        </div>
        <div class="eval-pub-confirm-card">
          <span>Ciclo escolar</span>
          <b>${escapeHtml(scope.cicloEscolar)}</b>
        </div>
        <div class="eval-pub-confirm-card">
          <span>Grado y grupo</span>
          <b>${escapeHtml(displayGroup)}</b>
        </div>
        <div class="eval-pub-confirm-card">
          <span>Total de alumnos</span>
          <b>${readiness.totalStudents}</b>
        </div>
        <div class="eval-pub-confirm-card" style="background: #f0fdf4; border-color: #bbf7d0;">
          <span style="color: #15803d;">Informes completos</span>
          <b style="color: #15803d;">${readiness.completeCount}</b>
        </div>
        <div class="eval-pub-confirm-card">
          <span>Pendientes</span>
          <b>${readiness.incompleteCount}</b>
        </div>
      </div>

      <div class="eval-pub-info-box">
        <b>Información que se publicará (versión oficial v${nextPubVer}):</b>
        <ul style="margin: 6px 0 0; padding-left: 18px; line-height: 1.45;">
          <li>Calificaciones definitivas de los 4 campos formativos (valores oficiales y exactos) y promedio general.</li>
          <li>Los 23 indicadores de desempeño integral valorados y revisados.</li>
          <li>Los 3 mensajes familiares personalizados de cada alumno.</li>
        </ul>
        <p style="margin: 6px 0 0; font-size: 11px; color: #166534;">
          Se excluyen desgloses internos de ponderaciones, borradores y notas privadas del docente. Esta acción consolida la versión publicada para tutores (sin envío automático de notificaciones en esta etapa).
        </p>
      </div>

      <div class="eval-pub-warning-box">
        <b>⚠️ Advertencia sobre la publicación y correcciones posteriores:</b>
        <p style="margin: 4px 0 0; line-height: 1.4;">
          Al confirmar, los ${readiness.totalStudents} informes pasarán al estado <strong>PUBLICADO</strong> como una versión inmutable. Si posteriormente realizas una corrección autorizada, la versión publicada vigente se conservará intacta para las familias hasta que cierres la corrección y confirmes una nueva publicación grupal (sin eliminar el historial previo).
        </p>
      </div>

      ${isRepub ? `
        <div style="margin-top: 10px;">
          <label for="evalGroupPublishMotivoInput" style="display: block; font-size: 12px; font-weight: 700; color: var(--navy); margin-bottom: 4px;">
            Motivo de la nueva publicación v${nextPubVer} (mínimo 10 caracteres) *:
          </label>
          <textarea id="evalGroupPublishMotivoInput" class="input" rows="2" style="width: 100%; box-sizing: border-box;"
                    placeholder="Describe el ajuste cerrado que sustituye a la versión publicada v${nextPubVer - 1}..."></textarea>
        </div>
      ` : ''}
    `;

    if (confirmBtn) {
      confirmBtn.textContent = 'Confirmar publicación';
      confirmBtn.disabled = isRepub;
    }

    if (isRepub) {
      const mInp = document.getElementById('evalGroupPublishMotivoInput');
      if (mInp && confirmBtn) {
        mInp.addEventListener('input', () => {
          confirmBtn.disabled = mInp.value.trim().length < 10;
        });
      }
    }

    modal.style.display = 'flex';
  }

  function closeGroupPublishModal() {
    const modal = document.getElementById('evalGroupPublishModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * Renderiza el contenido interno del modal de Cierre Grupal según la pestaña activa
   */
  async function renderGroupCloseModalContent() {
    const content = document.getElementById('evalGroupCloseModalContent');
    const confirmBtn = document.getElementById('evalBtnExecuteGroupClose');
    if (!content) return;

    content.innerHTML = '<p class="muted" style="text-align: center; padding: 24px;">Analizando requisitos de los alumnos del grupo...</p>';
    const t = evalState.trimester;
    const preview = await EvalClosureEngine.previewGroupClose(t);
    const readiness = evaluateGroupDeliveryReadiness(t);
    const mode = evalState.groupCloseMode === 'pendientes' ? 'pendientes' : 'trimestre_completo';

    // Actualizar pestañas activas
    document.querySelectorAll('[data-action="eval-tab-group-close-mode"]').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });

    let bodyHtml = `
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; text-align: center;">
        <div style="background: #f8fafc; border: 1px solid var(--line); padding: 8px; border-radius: 8px;">
          <span class="muted" style="font-size: 11px;">Total Grupo</span>
          <b style="display: block; font-size: 18px; color: var(--navy);">${readiness.totalStudents}</b>
        </div>
        <div style="background: #edf8f1; border: 1px solid #b8e5cb; padding: 8px; border-radius: 8px;">
          <span style="font-size: 11px; color: #166534; font-weight: 700;">Completos</span>
          <b style="display: block; font-size: 18px; color: #166534;">${readiness.completeCount}</b>
        </div>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 8px; border-radius: 8px;">
          <span style="font-size: 11px; color: #1d4ed8; font-weight: 700;">Ya Cerrados</span>
          <b style="display: block; font-size: 18px; color: #1d4ed8;">${readiness.closedCount + readiness.publishedCount}</b>
        </div>
        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 8px; border-radius: 8px;">
          <span style="font-size: 11px; color: #b45309; font-weight: 700;">Incompletos</span>
          <b style="display: block; font-size: 18px; color: #b45309;">${readiness.incompleteCount}</b>
        </div>
      </div>
    `;

    if (mode === 'pendientes') {
      bodyHtml += `
        <div style="margin-bottom: 12px;">
          <p style="margin: 0 0 10px; font-size: 13px; color: var(--navy);">
            Desglose de los <strong>${preview.pendientesCount} alumnos</strong> que requieren completar requisitos antes de poder ejecutar el cierre grupal:
          </p>
          ${preview.pendientesCount > 0 ? `
            <div style="max-height: 250px; overflow-y: auto; border: 1px solid var(--line); border-radius: 8px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
                <thead style="background: #f8fafc; border-bottom: 1px solid var(--line); position: sticky; top: 0;">
                  <tr>
                    <th style="padding: 6px 10px; text-align: left; width: 40px;">No.</th>
                    <th style="padding: 6px 10px; text-align: left; width: 180px;">Alumno</th>
                    <th style="padding: 6px 10px; text-align: left;">Requisitos pendientes</th>
                  </tr>
                </thead>
                <tbody>
                  ${preview.pendientes.map(p => `
                    <tr style="border-bottom: 1px solid #f1f5f9;">
                      <td style="padding: 6px 10px; font-weight: 700; vertical-align: top;">${p.numeroLista < 10 ? '0' + p.numeroLista : p.numeroLista}</td>
                      <td style="padding: 6px 10px; vertical-align: top;"><b>${escapeHtml(p.nombre)}</b></td>
                      <td style="padding: 6px 10px; vertical-align: top; color: #b45309;">
                        <ul style="margin: 0; padding-left: 16px;">
                          ${p.motivos.map(m => `<li>${escapeHtml(m)}</li>`).join('')}
                        </ul>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div style="background: #edf8f1; padding: 14px; border-radius: 8px; text-align: center; color: #166534; font-weight: 700;">
              ✓ ¡Excelente! No hay alumnos pendientes de requisitos en este trimestre.
            </div>
          `}
        </div>
      `;
      if (confirmBtn) {
        confirmBtn.style.display = 'none';
      }
    } else {
      const canCloseNow = Boolean(readiness.canExecuteGroupClose && preview.pendientesCount === 0);
      bodyHtml += `
        <div style="margin-bottom: 12px;">
          <p style="margin: 0 0 10px; font-size: 13px; color: var(--navy);">
            El cierre grupal (<code>trimestre_completo</code>) sella de forma simultánea la totalidad de las evaluaciones del grupo y bloquea ediciones en el trimestre ${t}. No se permiten cierres parciales ni individuales.
          </p>
          ${canCloseNow ? `
            <div style="background: #edf8f1; border: 1px solid #b8e5cb; padding: 14px; border-radius: 8px; color: #166534;">
              <b>✓ Todos los alumnos (${readiness.totalStudents} de ${readiness.totalStudents}) están completos y sincronizados con Google Sheets.</b>
              <p style="margin: 4px 0 0; font-size: 12px;">Al confirmar, el servidor sellará el trimestre ${t} y cambiará el estado de todo el grupo a <strong>CERRADO</strong>.</p>
            </div>
          ` : `
            <div style="background: #fff1f2; border: 1px solid #fecdd3; padding: 14px; border-radius: 8px; color: #9f1239;">
              <b>⚠️ No es posible ejecutar el cierre grupal todavía:</b>
              <p style="margin: 4px 0 0; font-size: 12px;">
                ${escapeHtml(readiness.groupCloseBlockReason)}
              </p>
            </div>
          `}
        </div>
      `;
      if (confirmBtn) {
        confirmBtn.style.display = 'inline-flex';
        confirmBtn.disabled = !canCloseNow;
        confirmBtn.textContent = 'Confirmar Cierre Grupal (Trimestre Completo)';
      }
    }

    content.innerHTML = bodyHtml;
  }

  /**
   * Abre el modal de Requisitos Institucionales para un alumno específico
   */
  function openStudentRequirementsModal(studentId) {
    ensureClosureModalsInDom();
    const modal = document.getElementById('evalStudentRequirementsModal');
    const title = document.getElementById('evalReqModalTitle');
    const body = document.getElementById('evalReqModalBody');
    const directCloseBtn = document.getElementById('evalBtnReqModalCloseDirectly');
    if (!modal) return;

    evalState.selectedClosureStudentId = studentId;
    const t = evalState.trimester;
    const student = getStudentsList().find(s => String(s.id) === String(studentId));
    const sName = student ? (typeof fullName === 'function' ? fullName(student) : (student.nombreCompleto || student.nombres)) : 'Alumno';
    const numLista = student ? resolveOfficialListNumber(student) : 0;

    if (title) title.textContent = `📋 Requisitos Institucionales · ${numLista < 10 ? '0' + numLista : numLista}. ${sName}`;

    const check = evalValidateStudentEligibilityClient(studentId, t);
    const cStatus = getStudentClosureStatus(studentId, t);
    const evalData = calculateStudentFullEvaluation(studentId, t);
    const desemp = DesempenoEngine.getStudentEvaluation(studentId, t);
    const msg = DesempenoEngine.getStudentMessage(studentId, t);

    let html = `
      <div style="margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
        <span class="muted" style="font-size: 12px;">Trimestre escolar: <b>T${t}</b></span>
        <span class="eval-status-pill ${cStatus.isClosed ? 'status-completed' : (check.elegible ? 'status-ready' : 'status-incomplete')}">
          ${cStatus.isClosed ? '🔒 Evaluación Cerrada' : (check.elegible ? '✓ Lista para cerrar' : '⚠️ Requisitos pendientes')}
        </span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        <!-- Requisito 1: Calificaciones -->
        <div style="background: #f8fafc; border: 1px solid var(--line); padding: 12px; border-radius: 8px;">
          <b style="font-size: 13px; color: var(--navy);">1. Calificaciones de los 4 campos formativos:</b>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-top: 8px; font-size: 12px;">
            ${EVAL_FIELDS.map(f => {
              const sub = evalData?.subjects?.[f];
              const isAuth = Boolean(sub && sub.isAuthorized && sub.authorizedGrade !== null);
              return `
                <div style="display: flex; justify-content: space-between; padding: 4px 8px; background: #fff; border-radius: 4px; border: 1px solid #f1f5f9;">
                  <span>${f.split(' ')[0]}:</span>
                  <span style="font-weight: 700; color: ${isAuth ? '#166534' : '#dc2626'};">
                    ${isAuth ? `✓ ${sub.authorizedGrade}` : '✗ Sin autorizar'}
                  </span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Requisito 2: Desempeño 23 indicadores -->
        <div style="background: #f8fafc; border: 1px solid var(--line); padding: 12px; border-radius: 8px;">
          <b style="font-size: 13px; color: var(--navy);">2. Desempeño integral (23 indicadores oficiales):</b>
          <div style="margin-top: 6px; font-size: 12px; display: flex; justify-content: space-between;">
            <span>Indicadores valorados:</span>
            <b style="color: ${check.validIndicatorsCount === 23 ? '#166534' : '#b45309'};">
              ${check.validIndicatorsCount} / 23 completados
            </b>
          </div>
          <div style="margin-top: 4px; font-size: 12px; display: flex; justify-content: space-between;">
            <span>Confirmación de revisión:</span>
            <b style="color: ${desemp && desemp.isReviewed !== false ? '#166534' : '#dc2626'};">
              ${desemp && desemp.isReviewed !== false ? '✓ Revisado expresamente' : '✗ Pendiente de revisar'}
            </b>
          </div>
        </div>

        <!-- Requisito 3: Mensaje Familiar -->
        <div style="background: #f8fafc; border: 1px solid var(--line); padding: 12px; border-radius: 8px;">
          <b style="font-size: 13px; color: var(--navy);">3. Mensaje personalizado para familias (máximo 245 car):</b>
          <div style="margin-top: 6px; font-size: 12px; display: flex; justify-content: space-between;">
            <span>Estado del mensaje:</span>
            <b style="color: ${msg && !msg.isEmpty && msg.isValid ? '#166534' : '#dc2626'};">
              ${msg && !msg.isEmpty ? (msg.isValid ? `✓ Válido (${msg.charCount} car)` : `✗ Excede límite (${msg.charCount} car)`) : '✗ Sin redactar'}
            </b>
          </div>
        </div>
      </div>
    `;

    if (body) body.innerHTML = html;

    if (directCloseBtn) {
      // Cierre exclusivamente grupal (Etapa 7B): nunca mostrar botón de cierre individual
      directCloseBtn.style.display = 'none';
    }

    modal.style.display = 'flex';
  }

  function closeStudentRequirementsModal() {
    const modal = document.getElementById('evalStudentRequirementsModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * Abre el modal de Reapertura Justificada
   */
  function openReopenModal(studentId) {
    ensureClosureModalsInDom();
    const modal = document.getElementById('evalReopenModal');
    const input = document.getElementById('evalReopenMotivoInput');
    const charCount = document.getElementById('evalReopenCharCount');
    const confirmBtn = document.getElementById('evalBtnConfirmReopenAction');
    if (!modal) return;

    evalState.selectedClosureStudentId = studentId;
    if (input) input.value = '';
    if (charCount) {
      charCount.textContent = '0 / 10 caracteres mínimos';
      charCount.style.color = '#dc2626';
    }
    if (confirmBtn) confirmBtn.disabled = true;

    modal.style.display = 'flex';
  }

  function closeReopenModal() {
    const modal = document.getElementById('evalReopenModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * Abre el modal de Historial de Modificaciones y Auditoría
   */
  async function openHistoryModal(studentId = null, trimester = evalState.trimester, options = {}) {
    ensureClosureModalsInDom();
    const modal = document.getElementById('evalHistoryModal');
    const body = document.getElementById('evalHistoryModalBody');
    const title = document.getElementById('evalHistoryModalTitle');
    if (!modal) return;

    const modalSeq = ++activeHistoryModalSeq;
    const requestedTrimester = Number(trimester) || evalState.trimester || 1;
    modal.style.display = 'flex';
    if (title) {
      title.textContent = studentId
        ? `📜 Historial de Auditoría · Alumno ${studentId}`
        : `📜 Historial de Modificaciones y Versiones · Trimestre ${requestedTrimester}`;
    }
    if (body) body.innerHTML = '<p class="muted" style="text-align: center; padding: 24px;">Consultando historial inmutable de auditoría en EvalVersiones...</p>';

    const records = await EvalClosureEngine.fetchHistory(studentId, requestedTrimester, options);
    // Descartar renderizado si el modal cambió de consulta, cerró sesión o cambió de trimestre activo
    if (modalSeq !== activeHistoryModalSeq || modal.style.display === 'none') return;

    const histState = getEvaluationHistoryState(studentId, requestedTrimester);
    if (histState.status === 'error') {
      if (body) {
        body.innerHTML = `
          <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; text-align: center; color: #991b1b;">
            <p style="margin: 0 0 12px 0; font-weight: 600;">No fue posible cargar el historial de auditoría.</p>
            <p style="margin: 0 0 14px 0; font-size: 0.9em;">${escapeHtml(histState.error || 'Intenta nuevamente.')}</p>
            <button type="button" class="btn secondary small" id="evalBtnRetryHistory">Reintentar</button>
          </div>
        `;
        const retryBtn = document.getElementById('evalBtnRetryHistory');
        if (retryBtn) retryBtn.onclick = () => openHistoryModal(studentId, requestedTrimester, { force: true });
      }
      return;
    }

    if (!records || records.length === 0) {
      if (body) {
        body.innerHTML = `
          <div style="background: #f8fafc; border: 1px solid var(--line); padding: 24px; border-radius: 8px; text-align: center; color: var(--muted);">
            No se registran eventos de auditoría consolidados en este periodo.
          </div>
        `;
      }
      return;
    }

    const opLabels = {
      'cierre_individual': 'Cierre Individual',
      'cierre_grupal': 'Cierre Grupal',
      'cierre_trimestre': 'Cierre de Trimestre',
      'publicacion_grupal': 'Publicación Grupal',
      'republicacion_grupal': 'Nueva Publicación Grupal',
      'reapertura_individual': 'Reapertura Justificada',
      'sincronizacion_evaluacion': 'Sincronización Lote'
    };

    let tableHtml = `
      <div style="max-height: 380px; overflow-y: auto;">
        <table class="eval-history-table">
          <thead>
            <tr>
              <th>Fecha / Hora</th>
              <th>Operación</th>
              <th>Ámbito / Alumno</th>
              <th>Versión</th>
              <th>Usuario</th>
              <th>Motivo / Detalle</th>
            </tr>
          </thead>
          <tbody>
            ${records.map(r => {
              const dt = r.creadoEn ? new Date(r.creadoEn).toLocaleString('es-MX', { timeZone: 'America/Cancun' }) : '—';
              const opCls = `eval-op-${r.tipoOperacion || 'sincronizacion_evaluacion'}`;
              const opTxt = opLabels[r.tipoOperacion] || r.tipoOperacion || 'Operación';
              return `
                <tr>
                  <td style="font-weight: 700; white-space: nowrap;">${dt}</td>
                  <td><span class="eval-history-op-pill ${opCls}">${opTxt}</span></td>
                  <td><b>${escapeHtml(r.alumnoId || 'Grupo')}</b></td>
                  <td style="white-space: nowrap;">v${r.versionAnterior || 0} → v${r.versionNueva || r.version || 1}</td>
                  <td>${escapeHtml(r.usuario || 'docente')}</td>
                  <td style="color: var(--navy);">${escapeHtml(r.motivoModificacion || 'Sin motivo')}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    if (body) body.innerHTML = tableHtml;
  }

  function closeHistoryModal() {
    const modal = document.getElementById('evalHistoryModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * Renderiza el apartado 2: Desempeño Integral Individual
   */
  function renderDesempenoIndividual(student, trimester) {
    if (!student) return;
    const t = trimester;
    const data = DesempenoEngine.getStudentEvaluation(student.id, t);
    const cStatus = getStudentClosureStatus(student.id, t);
    const isLocked = Boolean(cStatus && cStatus.isClosed);
    const isCorrection = Boolean(cStatus && cStatus.isCorrection);

    // 1. Contador y porcentaje
    const pct = Math.round((data.completedCount / 23) * 100);
    const progressTxt = document.getElementById('evalIndDesempenoProgressText');
    const progressBar = document.getElementById('evalIndDesempenoProgressBar');
    if (progressTxt) progressTxt.textContent = `${data.completedCount} de 23 indicadores completados (${pct}%)`;
    if (progressBar) progressBar.style.width = `${pct}%`;

    // 2. Pills de distribución
    const pillsWrap = document.getElementById('evalIndDesempenoPills');
    if (pillsWrap) {
      pillsWrap.innerHTML = `
        <span class="eval-pill-e">E: ${data.distribution.E}</span>
        <span class="eval-pill-b">B: ${data.distribution.B}</span>
        <span class="eval-pill-r">R: ${data.distribution.R}</span>
        <span class="eval-pill-a">A: ${data.distribution.A}</span>
        <span class="eval-pill-none">Pendientes: ${data.pendingCount}</span>
      `;
    }

    // 3. Botones Deshacer y Copiar
    const undoBtn = document.getElementById('evalBtnDesempenoUndo');
    if (undoBtn) {
      undoBtn.disabled = isLocked || !evalState.lastDesempenoUndo || String(evalState.lastDesempenoUndo.studentId) !== String(student.id);
    }
    const copyBtn = document.getElementById('evalBtnCopyTrimester');
    if (copyBtn) {
      copyBtn.style.display = (!isLocked && t > 1) ? 'inline-flex' : 'none';
    }

    // 4. Categorías e Indicadores
    const categoriesWrap = document.getElementById('evalIndDesempenoCategoriesWrap');
    if (categoriesWrap) {
      let bannerHtml = '';
      if (isLocked) {
        bannerHtml = `
          <div class="eval-locked-banner" style="margin-bottom: 12px;">
            <span class="eval-lock-icon">🔒</span>
            <div>
              <b>Evaluación de Desempeño Bloqueada</b>
              <p style="margin: 2px 0 0; font-size: 12px;">Esta evaluación fue cerrada institucionalmente. Para modificar valoraciones, utiliza «Reabrir Evaluación» con motivo justificado.</p>
            </div>
          </div>
        `;
      } else if (isCorrection) {
        bannerHtml = `
          <div class="eval-correction-banner" style="margin-bottom: 12px;">
            ⚠️ <b>Evaluación en período de corrección:</b> Es indispensable revisar y confirmar nuevamente los 23 indicadores antes del cierre.
          </div>
        `;
      }

      let reviewAlertHtml = '';
      if (!isLocked && (data.isReviewed === false || data.requiresReview === true)) {
        reviewAlertHtml = `
          <div class="eval-copied-review-alert">
            <div>
              <span style="font-size: 13px; font-weight: 700; color: #c2410c;">⚠️ Valoraciones copiadas o pendientes de revisión docente</span>
              <p class="muted" style="margin: 2px 0 0; font-size: 11px;">Es obligatorio revisar y confirmar las valoraciones antes de autorizar el cierre definitivo de este alumno.</p>
            </div>
            <button class="btn small primary" data-action="eval-confirm-review-desempeno" title="Confirmar que se han revisado las valoraciones">
              ✓ Confirmar revisión docente
            </button>
          </div>
        `;
      }

      categoriesWrap.innerHTML = bannerHtml + reviewAlertHtml + CATEGORIAS_DESEMPENO.map(cat => {
        const catIndicators = INDICADORES_DESEMPENO.filter(i => i.categoria === cat.id);
        const catDone = catIndicators.filter(i => Boolean(data.ratings[i.id])).length;

        const indicatorsHtml = catIndicators.map(ind => {
          const currentVal = data.ratings[ind.id] || null;

          return `
            <div class="eval-indicator-item" data-ind-id="${ind.id}">
              <div class="eval-indicator-title">
                <span style="color: var(--teal); font-weight: 800;">${ind.numero}.</span>
                <span>${ind.nombre}</span>
              </div>
              <div class="eval-indicator-buttons" role="group" aria-label="Nivel para ${ind.nombre}">
                <button type="button" class="eval-ind-lvl-btn btn-lvl-e ${currentVal === 'E' ? 'active' : ''}" 
                        data-action="eval-ind-set-indicator-level" data-student-id="${student.id}" data-ind="${ind.id}" data-level="E" 
                        ${isLocked ? 'disabled' : ''}
                        title="Excelente (E)">
                  E
                </button>
                <button type="button" class="eval-ind-lvl-btn btn-lvl-b ${currentVal === 'B' ? 'active' : ''}" 
                        data-action="eval-ind-set-indicator-level" data-student-id="${student.id}" data-ind="${ind.id}" data-level="B" 
                        ${isLocked ? 'disabled' : ''}
                        title="Bueno (B)">
                  B
                </button>
                <button type="button" class="eval-ind-lvl-btn btn-lvl-r ${currentVal === 'R' ? 'active' : ''}" 
                        data-action="eval-ind-set-indicator-level" data-student-id="${student.id}" data-ind="${ind.id}" data-level="R" 
                        ${isLocked ? 'disabled' : ''}
                        title="Regular (R)">
                  R
                </button>
                <button type="button" class="eval-ind-lvl-btn btn-lvl-a ${currentVal === 'A' ? 'active' : ''}" 
                        data-action="eval-ind-set-indicator-level" data-student-id="${student.id}" data-ind="${ind.id}" data-level="A" 
                        ${isLocked ? 'disabled' : ''}
                        title="Requiere apoyo (A)">
                  A
                </button>
                <button type="button" class="eval-ind-lvl-btn btn-lvl-clear" 
                        data-action="eval-ind-set-indicator-level" data-student-id="${student.id}" data-ind="${ind.id}" data-level="none" 
                        ${isLocked ? 'disabled' : ''}
                        title="Limpiar valoración (Sin valorar)">
                  ✕
                </button>
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="eval-desempeno-category-card">
            <div class="eval-desempeno-category-head">
              <div>
                <h5>${cat.icono} ${cat.nombre}</h5>
                <span class="muted" style="font-size: 11px;">${catDone} de ${cat.total} indicadores valorados</span>
              </div>
              <div class="button-row" style="gap: 4px;">
                <span style="font-size: 11px; font-weight: 700; color: var(--muted); margin-right: 4px;">Asignar a toda la categoría:</span>
                <button class="btn small eval-lvl-btn-e" data-action="eval-ind-set-cat-level" data-cat="${cat.id}" data-level="E" ${isLocked ? 'disabled' : ''} title="Asignar Excelente a la categoría">E</button>
                <button class="btn small eval-lvl-btn-b" data-action="eval-ind-set-cat-level" data-cat="${cat.id}" data-level="B" ${isLocked ? 'disabled' : ''} title="Asignar Bueno a la categoría">B</button>
                <button class="btn small eval-lvl-btn-r" data-action="eval-ind-set-cat-level" data-cat="${cat.id}" data-level="R" ${isLocked ? 'disabled' : ''} title="Asignar Regular a la categoría">R</button>
                <button class="btn small eval-lvl-btn-a" data-action="eval-ind-set-cat-level" data-cat="${cat.id}" data-level="A" ${isLocked ? 'disabled' : ''} title="Asignar Requiere apoyo a la categoría">A</button>
              </div>
            </div>
            <div class="eval-indicators-list">
              ${indicatorsHtml}
            </div>
          </div>
        `;
      }).join('');
    }
  }

  /**
   * TÍTULO: Renderizado de los 3 Mensajes Familiares en Captura Individual (adaptado a celular y tableta)
   * NOMBRE TÉCNICO: renderMensajeIndividual
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   * QUÉ HACE:
   *   Renderiza los tres espacios independientes de mensaje familiar (Mensaje 1, Mensaje 2, Mensaje 3),
   *   cada uno con contador en vivo (máx. 245 caracteres), acceso directo al banco de recomendaciones
   *   y botones independientes de guardado/descarte compartiendo el mismo almacén que Captura grupal.
   * PARA QUÉ SIRVE:
   *   Permitir redactar y revisar los 3 mensajes familiares cómodamente desde celular o tableta.
   * POR QUÉ SE CREÓ:
   *   Garantizar paridad completa entre Captura grupal e individual sobre el mismo almacenamiento.
   * PARÁMETROS: @param {Object} student @param {number} trimester
   * RESULTADO: @return {void}
   * DEPENDENCIAS: DesempenoEngine, getStudentClosureStatus, escapeHtml.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial (1 mensaje).
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Multidispositivo): Actualización a 3 mensajes
   *     independientes (1, 2 y 3) con límite de 245 caracteres y banco por espacio.
   */
  function renderMensajeIndividual(student, trimester) {
    if (!student) return;
    const t = trimester;
    const msgData = DesempenoEngine.getStudentMessage(student.id, t);
    const cStatus = getStudentClosureStatus(student.id, t);
    const isLocked = Boolean(cStatus && cStatus.isClosed);

    const wrap = document.querySelector('#evalIndSubtabMensaje .eval-message-input-wrap');
    if (wrap) {
      const slots = msgData.messages || [msgData.message || '', '', ''];
      wrap.innerHTML = `
        <div class="eval-ind-three-messages">
          ${[0, 1, 2].map(slotIdx => {
            const val = slots[slotIdx] || '';
            const count = val.length;
            const over = count > 245;
            return `
              <div class="eval-ind-msg-slot-card">
                <div class="eval-ind-msg-slot-head">
                  <label for="evalIndMsgSlot_${slotIdx}" style="font-weight: 800; color: var(--navy); font-size: 13px;">Mensaje ${slotIdx + 1}</label>
                  <button type="button"
                          class="btn small eval-btn-tactile"
                          data-action="eval-msg-slot-bank-pick"
                          data-student-id="${escapeHtml(String(student.id))}"
                          data-slot="${slotIdx}"
                          ${isLocked ? 'disabled' : ''}>
                    📚 Banco
                  </button>
                </div>
                <textarea id="evalIndMsgSlot_${slotIdx}"
                          class="input eval-ind-msg-slot-textarea ${over ? 'is-over-limit' : ''}"
                          rows="3"
                          data-student-id="${escapeHtml(String(student.id))}"
                          data-slot="${slotIdx}"
                          ${isLocked ? 'disabled readonly' : ''}
                          placeholder="Escribe el mensaje ${slotIdx + 1} o selecciona del banco (máx. 245 caracteres)...">${escapeHtml(val)}</textarea>
                <div class="eval-ind-msg-slot-foot">
                  <span class="eval-msg-slot-count ${over ? 'is-over' : ''}" data-ind-slot-count="${slotIdx}">${count} / 245 caracteres</span>
                  ${over ? '<span style="color:#dc2626; font-size:11px; font-weight:700;">⚠️ Excede el límite de 245</span>' : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="eval-message-meta-row" style="display: flex; align-items: center; justify-content: space-between; margin-top: 10px; flex-wrap: wrap; gap: 8px;">
          <span class="eval-status-pill ${msgData.isAllThreeComplete ? 'status-completed' : 'status-pending'}" id="evalIndMsgProgressPill" style="font-size: 12px;">
            ${msgData.isAllThreeComplete ? '✓ 3/3 mensajes completos' : `${msgData.filledCount}/3 mensajes capturados`}
          </span>
          <span id="evalIndMessageSaveStatus" class="muted" style="font-size: 12px;">
            ${evalState.hasUnsavedMensajes ? '● Pendiente de sincronizar con Google Sheets' : '✓ Borrador guardado localmente'}
          </span>
        </div>
      `;

      wrap.querySelectorAll('.eval-ind-msg-slot-textarea').forEach(ta => {
        ta.addEventListener('input', e => {
          const sId = e.target.dataset.studentId;
          const slotIdx = Number(e.target.dataset.slot || 0);
          const val = e.target.value;
          DesempenoEngine.setStudentMessageSlot(sId, slotIdx, val, t);
          const cnt = val.length;
          const over = cnt > 245;
          e.target.classList.toggle('is-over-limit', over);
          const cntEl = wrap.querySelector(`[data-ind-slot-count="${slotIdx}"]`);
          if (cntEl) {
            cntEl.textContent = `${cnt} / 245 caracteres`;
            cntEl.classList.toggle('is-over', over);
          }
          const updated = DesempenoEngine.getStudentMessage(sId, t);
          const pill = document.getElementById('evalIndMsgProgressPill');
          if (pill) {
            pill.className = `eval-status-pill ${updated.isAllThreeComplete ? 'status-completed' : 'status-pending'}`;
            pill.textContent = updated.isAllThreeComplete ? '✓ 3/3 mensajes completos' : `${updated.filledCount}/3 mensajes capturados`;
          }
          const saveBtnNow = document.getElementById('evalBtnSaveMessage');
          if (saveBtnNow) saveBtnNow.disabled = isLocked || updated.anyOverLimit;
        });
      });
    }

    const saveBtn = document.getElementById('evalBtnSaveMessage');
    const clearBtn = document.querySelector('[data-action="eval-clear-student-message"]');
    const bankBtn = document.querySelector('#evalIndSubtabMensaje [data-action="eval-open-message-bank-modal"]');
    if (saveBtn) {
      saveBtn.textContent = 'Guardar cambios';
      saveBtn.disabled = isLocked || msgData.anyOverLimit;
    }
    if (clearBtn) clearBtn.disabled = isLocked;
    if (bankBtn) bankBtn.disabled = isLocked;
  }

  /**
   * Renderiza el apartado 4: Resumen Consolidado Individual de Evaluación
   */
  function renderResumenIndividual(student, trimester) {
    if (!student) return;
    const t = trimester;
    const summaryPanel = document.getElementById('evalIndSummaryPanel');
    if (!summaryPanel) return;

    const num = resolveOfficialListNumber(student);
    const fullNameText = resolveStudentDisplayName(student);
    const evalData = calculateStudentFullEvaluation(student.id, t);
    const desemp = DesempenoEngine.getStudentEvaluation(student.id, t);
    const msg = DesempenoEngine.getStudentMessage(student.id, t);
    const overall = DesempenoEngine.getStudentOverallStatus(student.id, t);
    const cStatus = getStudentClosureStatus(student.id, t);
    const isLocked = Boolean(cStatus && cStatus.isClosed);

    // Pill de estado institucional
    let statusPillHtml = `<span class="eval-overall-status-pill ${overall.badgeClass}">${overall.label}</span>`;
    if (isLocked) {
      statusPillHtml = `<span class="badge status-completed" style="font-size: 13px; font-weight: 800;">🔒 Cerrada</span>`;
    } else if (cStatus.isCorrection) {
      statusPillHtml = `<span class="badge status-correction" style="font-size: 13px; font-weight: 800;">⚠️ En corrección</span>`;
    }

    // Bloque de acciones de cierre institucional (7B)
    let closureActionsHtml = '';
    if (isLocked) {
      closureActionsHtml = `
        <div style="margin-top: 20px; padding: 16px; border-radius: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <b style="color: #166534; font-size: 14px;">🔒 Evaluación Cerrada Institucionalmente</b>
            <p class="muted" style="margin: 2px 0 0; font-size: 12px;">Cerrada el ${cStatus.closedAt ? new Date(cStatus.closedAt).toLocaleString('es-MX', { timeZone: 'America/Cancun' }) : '—'} por ${escapeHtml(cStatus.closedBy || 'docente')}.</p>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn eval-btn-tactile" data-action="eval-view-student-history" data-student-id="${student.id}" title="Consultar historial de versiones y auditoría">
              📜 Ver Historial
            </button>
            <button class="btn warning eval-btn-tactile" data-action="eval-open-reopen-modal" data-student-id="${student.id}" title="Reapertura controlada con justificación obligatoria">
              🔓 Reabrir Evaluación
            </button>
          </div>
        </div>
      `;
    } else {
      closureActionsHtml = `
        <div style="margin-top: 20px; padding: 16px; border-radius: 10px; background: #fafcfd; border: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <b style="color: var(--navy); font-size: 14px;">Estado de Evaluación del Alumno</b>
            <p class="muted" style="margin: 2px 0 0; font-size: 12px;">
              ${overall.isReadyToClose 
                ? 'Todos los requisitos académicos están completos (Listo para cierre grupal desde Resumen general).' 
                : 'Completa los requisitos académicos pendientes señalados arriba.'}
            </p>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn eval-btn-tactile" data-action="eval-view-student-history" data-student-id="${student.id}" title="Consultar historial de versiones y auditoría">
              📜 Ver Historial
            </button>
          </div>
        </div>
      `;
    }

    summaryPanel.innerHTML = `
      <div class="section-head" style="align-items: center;">
        <div>
          <h3 style="margin: 0; font-size: 17px; color: var(--navy);">Resumen Consolidado de Evaluación · Trimestre ${t}</h3>
          <span class="muted" style="font-size: 12px;">${num < 10 ? '0' + num : num}. ${fullNameText}</span>
        </div>
        ${statusPillHtml}
      </div>

      <!-- 1. Calificaciones Académicas con desglose ponderado -->
      <div style="margin-top: 16px;">
        <h4 style="font-size: 14px; color: var(--navy); margin-bottom: 8px;">1. Calificaciones académicas por campo formativo</h4>
        <div class="eval-summary-fields-grid">
          ${EVAL_FIELDS.map(f => {
            const sub = evalData.subjects[f];
            const needsRev = Boolean(sub.scaleReview?.requiresReview);
            const pcts = evalState.config?.porcentajes?.[t] || { tareas: 50, examen: 30, conducta: 10, participacion: 10 };
            const headDisplay = sub.isAuthorized
              ? sub.displayGrade
              : (sub.isComplete ? `${EvaluacionEngine.formatGrade(sub.finalGrade)} → ${sub.suggestedOfficialGrade}` : 'Pendiente');
            const summaryLabel = sub.isComplete
              ? `Ver desglose ponderado (${EvaluacionEngine.formatPercent(sub.totalPercentObtained)})`
              : (sub.isPartial
                ? `Ver desglose parcial (${sub.evaluatedWeightPct}% eval. · ${EvaluacionEngine.formatGrade(sub.partialContribution)} pts)`
                : 'Ver desglose ponderado (Pendiente)');
            return `
              <div class="eval-stat-card eval-summary-field-card" style="padding: 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <span style="font-size: 12px; font-weight: 700; color: var(--navy);">${escapeHtml(f)}</span>
                  <span class="badge" style="font-size: 10px;">${(sub.mode || 'mixta').toUpperCase()}</span>
                </div>
                <b style="font-size: 22px; color: ${needsRev ? '#b45309' : (sub.isAuthorized ? '#1b7c4b' : (sub.isComplete ? 'var(--teal)' : 'var(--muted)'))};">
                  ${headDisplay}${needsRev ? ' ⚠️' : ''}
                </b>
                <div class="eval-summary-tiers">
                  <span>Calc. exacta: <b>${sub.isComplete ? EvaluacionEngine.formatGrade(sub.calculatedGrade) : 'Pend.'}</b></span>
                  <span>Ajust.: <b>${sub.isAdjusted ? EvaluacionEngine.formatGrade(sub.manualAdjustment?.adjustedGrade) : '—'}</b></span>
                  <span>Def. exacta: <b>${sub.isAuthorized ? EvaluacionEngine.formatGrade(sub.exactAuthorizedGrade) : 'Pend.'}</b></span>
                  <span>Oficial: <b>${sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? `Sug. ${sub.suggestedOfficialGrade}` : 'Pend.')}</b></span>
                </div>
                ${needsRev ? `<div class="eval-summary-review-note">⚠️ ${escapeHtml(sub.scaleReview.reason)}</div>` : ''}
                <details class="eval-summary-details">
                  <summary>${escapeHtml(summaryLabel)}</summary>
                  <div class="eval-breakdown-scroll" style="margin-top: 6px;">
                    <table class="eval-weighted-table compact">
                      <thead>
                        <tr>
                          <th>Rubro</th>
                          <th class="eval-col-num">Ponderación</th>
                          <th class="eval-col-num">Calif. obtenida</th>
                          <th class="eval-col-num">% obtenido</th>
                          <th class="eval-col-num">Aportación</th>
                          <th>Origen / Estado</th>
                        </tr>
                      </thead>
                      <tbody>${renderWeightedBreakdownRowsHtml(sub, pcts, { interactive: false, showZeroWeight: false })}</tbody>
                    </table>
                  </div>
                </details>
              </div>
            `;
          }).join('')}
        </div>
        <div style="margin-top: 8px; font-size: 12px; font-weight: 700; color: var(--navy);">
          Promedio general trimestral: <span style="color: var(--teal); font-size: 15px;">${evalData.trimesterAverage?.displayAverage || '—'}</span>
        </div>
      </div>

      <!-- 2. Desempeño Integral -->
      <div style="margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--line);">
        <h4 style="font-size: 14px; color: var(--navy); margin-bottom: 8px;">2. Desempeño integral (23 Indicadores)</h4>
        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
          <span class="badge" style="font-size: 13px;">${desemp.completedCount} de 23 evaluados</span>
          <span class="eval-pill-e">E: ${desemp.distribution.E}</span>
          <span class="eval-pill-b">B: ${desemp.distribution.B}</span>
          <span class="eval-pill-r">R: ${desemp.distribution.R}</span>
          <span class="eval-pill-a">A: ${desemp.distribution.A}</span>
          ${desemp.pendingCount > 0 ? `<span class="eval-pill-none" style="color: #dc2626; border-color: #fca5a5;">Pendientes: ${desemp.pendingCount}</span>` : '<span class="eval-pill-e">✓ 23/23 Completos</span>'}
        </div>
      </div>

      <!-- 3. Mensaje Personalizado Familiar -->
      <div style="margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--line);">
        <h4 style="font-size: 14px; color: var(--navy); margin-bottom: 8px;">3. Mensaje personalizado para la familia</h4>
        <div style="background: #f8fafc; border: 1px solid var(--line); border-radius: 8px; padding: 12px;">
          <p style="margin: 0; font-size: 13px; font-style: italic; color: var(--navy);">
            "${msg.message || '<span class=\"muted\">(Sin mensaje familiar redactado)</span>'}"
          </p>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 11px;">
            <span class="muted">${msg.charCount} / 245 caracteres</span>
            <span class="${msg.isValid ? 'text-green' : 'text-yellow'}" style="font-weight: 700;">
              ${msg.isValid ? '✓ Válido para publicación' : '⚠️ Mensaje incompleto o pendiente'}
            </span>
          </div>
        </div>
      </div>

      <!-- 4. Checklist para Cierre de Evaluación -->
      <div style="margin-top: 20px; padding: 14px; border-radius: 10px; background: #fafcfd; border: 1px solid var(--line);">
        <h4 style="font-size: 13px; color: var(--navy); margin: 0 0 8px;">Requisitos institucionales para el cierre definitivo:</h4>
        <div style="display: flex; flex-direction: column; gap: 4px; font-size: 12px;">
          <div style="color: ${overall.isAcademicAuth ? '#166534' : '#dc2626'}; font-weight: 700;">
            ${overall.isAcademicAuth ? '✓' : '✗'} 4 campos formativos autorizados con calificación definitiva.
          </div>
          <div style="color: ${overall.isDesempDone ? '#166534' : '#dc2626'}; font-weight: 700;">
            ${overall.isDesempDone ? '✓' : '✗'} 23 indicadores de desempeño integral valorados y revisados.
          </div>
          <div style="color: ${overall.isMsgValid ? '#166534' : '#dc2626'}; font-weight: 700;">
            ${overall.isMsgValid ? '✓' : '✗'} Mensaje familiar redactado dentro del límite de 245 caracteres.
          </div>
        </div>
        <p class="muted" style="margin: 10px 0 0; font-size: 11px;">
          ${overall.isReadyToClose 
            ? '✓ Esta evaluación cumple con todos los requisitos institucionales y está lista para el proceso de cierre y publicación en la Etapa 7.' 
            : '⚠️ Completa los requisitos pendientes antes del cierre institucional.'}
        </p>
      </div>

      <!-- 5. Acciones Institucionales de Cierre -->
      ${closureActionsHtml}
    `;
  }

  /**
   * TÍTULO: Matriz optimizada de Desempeño Integral (23 indicadores, 4 dimensiones, teclado y crosshair)
   * NOMBRE TÉCNICO: renderMatrizDesempeno
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Renderiza la matriz de captura grupal para los 23 indicadores oficiales (E, B, R, A y Sin valorar)
   *   con la misma dinámica de hoja de cálculo que Calificaciones por campo: encabezados/columnas
   *   fijos, navegación rápida por teclado (Flechas/Tab/E/B/R/A/Supr), resaltado de fila/columna/celda
   *   activa y actualización en sitio sin perder desplazamiento.
   * PARÁMETROS: @param {HTMLElement} container @param {Array} studentsList @param {number} trimester
   * RESULTADO: @return {void}
   * DEPENDENCIAS: INDICADORES_DESEMPENO, DesempenoEngine, getStudentAuthorizationLockState, highlightMatrixCell.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Estilo hoja de cálculo con crosshair,
   *     alternancia de círculo a Sin valorar, teclado rápido y actualización en sitio.
   */
  function renderMatrizDesempeno(container, studentsList, trimester) {
    const t = trimester;
    const catFilter = evalState.desempenoCategoryFilter || 'all';
    const indFilter = evalState.desempenoIndicatorFilter || 'all';
    const lvlFilter = evalState.desempenoLevelFilter || 'all';

    let displayIndicators = INDICADORES_DESEMPENO;
    if (catFilter !== 'all') {
      displayIndicators = displayIndicators.filter(i => i.categoria === catFilter);
    }
    if (indFilter !== 'all') {
      displayIndicators = displayIndicators.filter(i => i.id === indFilter);
    }

    const filteredStudents = studentsList.filter(s => {
      if (lvlFilter === 'all') return true;
      const des = DesempenoEngine.getStudentEvaluation(s.id, t);
      if (lvlFilter === 'pending') return des.pendingCount > 0;
      return Object.values(des.ratings).includes(lvlFilter);
    });

    if (filteredStudents.length === 0) {
      container.innerHTML = `
        <div class="eval-empty-filter-state" role="status">
          <div class="eval-empty-filter-icon">⭐</div>
          <div class="eval-empty-filter-title">Sin coincidencias en Desempeño integral</div>
          <p class="eval-empty-filter-desc">Ajusta el filtro de nivel o limpia los filtros para visualizar a los alumnos del grupo.</p>
          <button type="button" class="btn small primary" data-action="eval-clear-grupal-filters">Limpiar filtros</button>
        </div>
      `;
      return;
    }

    let html = `
      <table class="eval-tracking-table eval-matrix-table eval-spreadsheet-table eval-desemp-spreadsheet" id="evalMatrixTable" data-matrix-mode="desempeno">
        <thead>
          <tr>
            <th class="eval-sticky-col eval-sticky-no" style="width: 46px; text-align: center;">No.</th>
            <th class="eval-sticky-col eval-sticky-name" style="min-width: 162px;">Nombre del alumno</th>
            <th style="text-align: center; width: 88px;">Avance<div class="eval-th-sub">23 ind.</div></th>
            ${displayIndicators.map((ind, colIdx) => `
              <th class="eval-th-col" data-col-idx="${colIdx}" style="text-align: center; min-width: 132px;" title="${escapeHtml(ind.categoriaNombre)}: ${escapeHtml(ind.nombre)}">
                <div>${ind.numero}. ${escapeHtml(ind.nombre.slice(0, 22))}${ind.nombre.length > 22 ? '…' : ''}</div>
                <div class="eval-th-sub">${escapeHtml(ind.categoriaNombre.split(' ')[0])}</div>
              </th>
            `).join('')}
          </tr>
        </thead>
        <tbody id="evalGrupalTableBody">
    `;

    filteredStudents.forEach((s, rowIdx) => {
      const num = resolveOfficialListNumber(s);
      const name = escapeHtml(resolveStudentDisplayName(s));
      const des = DesempenoEngine.getStudentEvaluation(s.id, t);
      const lockState = getStudentAuthorizationLockState(s.id, t);
      const isLocked = lockState.isLocked;

      html += `
        <tr class="eval-tr-student" data-row-idx="${rowIdx}" data-student-id="${escapeHtml(String(s.id))}">
          <td class="eval-sticky-col eval-sticky-no" style="text-align: center; font-weight: 800; color: var(--navy);"><span class="eval-col-num-pill">${num < 10 ? '0' + num : num}</span></td>
          <td class="eval-sticky-col eval-sticky-name" style="font-weight: 700; color: var(--navy);">${name}${isLocked ? ' <span title="Bloqueada">🔒</span>' : ''}</td>
          <td style="text-align: center;" data-role="desemp-progress-cell">
            <span class="eval-status-pill ${des.isComplete ? 'status-completed' : 'status-pending'}" style="font-size: 11px;">
              ${isLocked ? '🔒 ' : (des.isComplete ? '✓ ' : '')}${des.completedCount}/23
            </span>
          </td>
          ${displayIndicators.map((ind, colIdx) => {
            const currentVal = des.ratings[ind.id] || null;
            return `
              <td class="eval-td-cell eval-desemp-cell ${isLocked ? 'is-locked-cell' : 'is-editable-cell'}"
                  data-row-idx="${rowIdx}"
                  data-col-idx="${colIdx}"
                  data-student-id="${escapeHtml(String(s.id))}"
                  data-ind="${escapeHtml(ind.id)}"
                  tabindex="${isLocked ? '-1' : '0'}"
                  style="text-align: center;">
                <div class="eval-indicator-buttons eval-desemp-circles" role="group" aria-label="${escapeHtml(ind.nombre)} para ${name}">
                  ${['E', 'B', 'R', 'A'].map(lvl => `
                    <button type="button"
                            class="eval-ind-lvl-btn btn-lvl-${lvl.toLowerCase()} ${currentVal === lvl ? 'active' : ''}"
                            ${isLocked ? 'disabled title="Evaluación bloqueada 🔒"' : `title="${NIVELES_DESEMPENO[lvl].label} (clic de nuevo para dejar Sin valorar)"`}
                            data-action="eval-grupal-desemp-toggle"
                            data-student-id="${escapeHtml(String(s.id))}"
                            data-ind="${escapeHtml(ind.id)}"
                            data-level="${lvl}"
                            data-row="${rowIdx}"
                            data-col="${colIdx}">${lvl}</button>
                  `).join('')}
                </div>
              </td>
            `;
          }).join('')}
        </tr>
      `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;

    // Navegación rápida por teclado y resaltado crosshair en matriz de Desempeño
    const table = container.querySelector('#evalMatrixTable');
    if (table) {
      const cells = [...table.querySelectorAll('td.eval-desemp-cell')];
      cells.forEach(td => {
        const activateCell = () => {
          const r = parseInt(td.dataset.rowIdx, 10);
          const c = parseInt(td.dataset.colIdx, 10);
          highlightMatrixCell(table, r, c);
        };
        td.addEventListener('focus', activateCell);
        td.addEventListener('click', activateCell);
        td.addEventListener('keydown', e => {
          const r = parseInt(td.dataset.rowIdx, 10);
          const c = parseInt(td.dataset.colIdx, 10);
          const keyUp = (e.key || '').toUpperCase();
          if (['E', 'B', 'R', 'A'].includes(keyUp)) {
            e.preventDefault();
            const targetBtn = td.querySelector(`button[data-level="${keyUp}"]:not(:disabled)`);
            if (targetBtn) targetBtn.click();
            return;
          }
          if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            const activeBtn = td.querySelector('button.active:not(:disabled)');
            if (activeBtn) activeBtn.click();
            return;
          }
          let nr = r, nc = c;
          if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); nr = e.shiftKey ? r - 1 : r + 1; }
          else if (e.key === 'ArrowUp') { e.preventDefault(); nr = r - 1; }
          else if (e.key === 'ArrowRight') { e.preventDefault(); nc = c + 1; }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); nc = c - 1; }
          else return;
          const nextTd = table.querySelector(`td.eval-desemp-cell[data-row-idx="${nr}"][data-col-idx="${nc}"]`);
          if (nextTd) nextTd.focus();
        });
      });
    }
  }

  /**
   * TÍTULO: Matriz optimizada de Mensajes Familiares (Mensaje 1, 2 y 3 con límite 245 y banco)
   * NOMBRE TÉCNICO: renderMatrizMensajes
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Presenta la captura grupal de Mensaje 1, Mensaje 2 y Mensaje 3 por alumno (límite de 245
   *   caracteres por mensaje, acceso directo al banco de recomendaciones por casilla, estado de
   *   avance en tiempo real, navegación rápida entre alumnos y adaptación cómoda en celular).
   * PARÁMETROS: @param {HTMLElement} container @param {Array} studentsList @param {number} trimester
   * RESULTADO: @return {void}
   * DEPENDENCIAS: DesempenoEngine, getStudentAuthorizationLockState, updateGrupalSectionSaveBar.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial (1 mensaje).
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Rediseño): Soporte para Mensaje 1, 2 y 3,
   *     inserción directa desde banco por casilla, contador vivo 245 y vista adaptable a celular.
   */
  function renderMatrizMensajes(container, studentsList, trimester) {
    const t = trimester;

    let html = `
      <table class="eval-tracking-table eval-matrix-table eval-spreadsheet-table eval-mensajes-table" id="evalMatrixTable" data-matrix-mode="mensajes">
        <thead>
          <tr>
            <th class="eval-sticky-col eval-sticky-no" style="width: 46px; text-align: center;">No.</th>
            <th class="eval-sticky-col eval-sticky-name" style="min-width: 162px;">Nombre del alumno</th>
            <th style="min-width: 230px;">Mensaje 1 <div class="eval-th-sub">Máx. 245 car.</div></th>
            <th style="min-width: 230px;">Mensaje 2 <div class="eval-th-sub">Máx. 245 car.</div></th>
            <th style="min-width: 230px;">Mensaje 3 <div class="eval-th-sub">Máx. 245 car.</div></th>
            <th style="width: 108px; text-align: center;">Avance</th>
          </tr>
        </thead>
        <tbody id="evalGrupalTableBody">
    `;

    studentsList.forEach((s, rowIdx) => {
      const num = resolveOfficialListNumber(s);
      const name = escapeHtml(resolveStudentDisplayName(s));
      const msg = DesempenoEngine.getStudentMessage(s.id, t);
      const lockState = getStudentAuthorizationLockState(s.id, t);
      const isLocked = lockState.isLocked;

      let statusBadge = `<span class="eval-status-pill status-pending" style="font-size: 11px;">${msg.filledCount}/3 mensajes</span>`;
      if (isLocked) {
        statusBadge = `<span class="eval-status-pill status-completed" style="font-size: 11px;">${lockState.isPublished ? '🔒 Entregada' : '🔒 Cerrada'}</span>`;
      } else if (msg.anyOverLimit) {
        statusBadge = '<span class="eval-status-pill status-review" style="font-size: 11px;">⚠️ >245 car.</span>';
      } else if (msg.isAllThreeComplete) {
        statusBadge = '<span class="eval-status-pill status-completed" style="font-size: 11px;">✓ 3/3 Completo</span>';
      } else if (msg.filledCount > 0) {
        statusBadge = `<span class="eval-status-pill status-review" style="font-size: 11px;">${msg.filledCount}/3 mensajes</span>`;
      }

      const slotTds = [0, 1, 2].map(slotIdx => {
        const val = msg.messages[slotIdx] || '';
        const cCount = val.length;
        const over = cCount > 245;
        return `
          <td class="eval-msg-slot-td" data-label="Mensaje ${slotIdx + 1}">
            <div class="eval-msg-slot-box">
              <textarea class="input eval-msg-slot-textarea ${isLocked ? 'eval-cell-locked' : ''} ${over ? 'is-over-limit' : ''}"
                        rows="2"
                        maxlength="260"
                        placeholder="${isLocked ? 'Evaluación bloqueada 🔒' : `Mensaje ${slotIdx + 1} (máx. 245 caracteres)…`}"
                        data-action="eval-grupal-msg-slot"
                        data-student-id="${escapeHtml(String(s.id))}"
                        data-slot="${slotIdx}"
                        data-row="${rowIdx}"
                        ${isLocked ? 'disabled readonly' : ''}>${escapeHtml(val)}</textarea>
              <div class="eval-msg-slot-meta">
                <span class="eval-msg-slot-count ${over ? 'is-over' : ''}" data-role="slot-count">${cCount}/245</span>
                ${!isLocked ? `
                  <button type="button" class="eval-msg-bank-mini-btn"
                          data-action="eval-msg-slot-bank-pick"
                          data-student-id="${escapeHtml(String(s.id))}"
                          data-slot="${slotIdx}"
                          title="Insertar recomendación del banco en Mensaje ${slotIdx + 1}">📚 Banco</button>
                ` : ''}
              </div>
            </div>
          </td>
        `;
      }).join('');

      html += `
        <tr class="eval-tr-student eval-msg-row" data-row-idx="${rowIdx}" data-student-id="${escapeHtml(String(s.id))}">
          <td class="eval-sticky-col eval-sticky-no" data-label="No." style="text-align: center; font-weight: 800; color: var(--navy);"><span class="eval-col-num-pill">${num < 10 ? '0' + num : num}</span></td>
          <td class="eval-sticky-col eval-sticky-name" data-label="Alumno" style="font-weight: 700; color: var(--navy);">${name}${isLocked ? ' <span title="Bloqueada">🔒</span>' : ''}</td>
          ${slotTds}
          <td style="text-align: center;" data-label="Avance" data-role="msg-status-cell">${statusBadge}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;

    // Actualización en tiempo real por casilla (sin re-renderizar toda la tabla ni perder foco)
    container.querySelectorAll('[data-action="eval-grupal-msg-slot"]').forEach(ta => {
      ta.addEventListener('focus', () => {
        const tr = ta.closest('tr');
        container.querySelectorAll('tr.is-row-highlighted').forEach(r => r.classList.remove('is-row-highlighted'));
        if (tr) tr.classList.add('is-row-highlighted');
      });
      ta.addEventListener('input', () => {
        const sId = ta.dataset.studentId;
        const slotIdx = Number(ta.dataset.slot || 0);
        const val = ta.value;
        DesempenoEngine.setStudentMessageSlot(sId, slotIdx, val, t);
        const box = ta.closest('.eval-msg-slot-box');
        const cntEl = box?.querySelector('[data-role="slot-count"]');
        const over = val.length > 245;
        ta.classList.toggle('is-over-limit', over);
        if (cntEl) {
          cntEl.textContent = `${val.length}/245`;
          cntEl.classList.toggle('is-over', over);
        }
        const tr = ta.closest('tr');
        const statusCell = tr?.querySelector('[data-role="msg-status-cell"]');
        if (statusCell) {
          const updated = DesempenoEngine.getStudentMessage(sId, t);
          if (updated.anyOverLimit) {
            statusCell.innerHTML = '<span class="eval-status-pill status-review" style="font-size: 11px;">⚠️ >245 car.</span>';
          } else if (updated.isAllThreeComplete) {
            statusCell.innerHTML = '<span class="eval-status-pill status-completed" style="font-size: 11px;">✓ 3/3 Completo</span>';
          } else if (updated.filledCount > 0) {
            statusCell.innerHTML = `<span class="eval-status-pill status-review" style="font-size: 11px;">${updated.filledCount}/3 mensajes</span>`;
          } else {
            statusCell.innerHTML = '<span class="eval-status-pill status-pending" style="font-size: 11px;">0/3 mensajes</span>';
          }
        }
      });
    });
  }

  /**
   * Modal de Banco de Recomendaciones
   */
  function renderBancoMensajesModal() {
    const listWrap = document.getElementById('evalBankListContainer');
    if (!listWrap) return;

    const bank = DesempenoEngine.getBancoMensajes();
    const q = (evalState.bancoSearch || '').toLowerCase();
    const cat = evalState.bancoCategory || 'all';
    const lvl = evalState.bancoLevel || 'all';

    const filtered = bank.filter(item => {
      if (!item.active && item.active !== undefined) return false;
      if (cat !== 'all' && item.category !== cat) return false;
      if (lvl !== 'all' && item.level !== lvl) return false;
      if (q && !item.text.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      listWrap.innerHTML = '<p class="muted" style="text-align: center; padding: 20px;">No se encontraron recomendaciones con los filtros seleccionados.</p>';
      return;
    }

    listWrap.innerHTML = filtered.map(item => {
      const lvlInfo = NIVELES_DESEMPENO[item.level] || { label: item.level, badgeClass: 'eval-pill-none' };
      const catObj = CATEGORIAS_DESEMPENO.find(c => c.id === item.category);
      const catLabel = catObj ? catObj.nombre : item.category;

      const approvalBadge = item.approved 
        ? '<span class="badge success" style="font-size: 11px;">✓ Aprobada</span>' 
        : '<span class="badge warning" style="font-size: 11px;">Propuesta pendiente</span>';

      const activeBadge = item.active === false 
        ? '<span class="badge" style="font-size: 11px; background: #e2e8f0; color: #64748b;">Inactiva</span>' 
        : '';

      const approveBtn = !item.approved 
        ? `<button class="btn small" data-action="eval-approve-banco-rec" data-rec-id="${item.id}" title="Aprobar esta propuesta">✓ Aprobar</button>` 
        : '';

      return `
        <div class="eval-bank-item">
          <div class="eval-bank-item-top">
            <span class="badge" style="font-size: 11px;">${catLabel}</span>
            <span class="${lvlInfo.badgeClass}" style="font-size: 11px;">${lvlInfo.label}</span>
            ${approvalBadge}
            ${activeBadge}
          </div>
          <div class="eval-bank-item-text">"${item.text}"</div>
          <div class="eval-bank-item-actions" style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <span class="muted" style="font-size: 11px;">${item.text.length} caracteres</span>
            <div class="button-row" style="gap: 6px;">
              ${approveBtn}
              <button class="btn small" data-action="eval-toggle-banco-rec" data-rec-id="${item.id}">
                ${item.active !== false ? 'Desactivar' : 'Activar'}
              </button>
              <button class="btn small primary" data-action="eval-insert-banco-recommendation" data-rec-id="${item.id}" title="Insertar esta recomendación en la evaluación del alumno">
                Insertar recomendación
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function openMessageBankModal() {
    const modal = document.getElementById('evalMessageBankModal');
    if (modal) {
      modal.style.display = 'flex';
      modal.classList.remove('hidden-control');
      renderBancoMensajesModal();
    }
  }

  function closeMessageBankModal() {
    const modal = document.getElementById('evalMessageBankModal');
    if (modal) {
      modal.style.display = 'none';
      modal.classList.add('hidden-control');
    }
  }

  function openCopyTrimesterModal() {
    const modal = document.getElementById('evalCopyTrimesterModal');
    if (modal) {
      modal.style.display = 'flex';
      modal.classList.remove('hidden-control');
      const srcSelect = document.getElementById('evalCopySourceTrimester');
      if (srcSelect) {
        srcSelect.value = String(Math.max(1, evalState.trimester - 1));
      }
      updateCopyPreviewNotice();
    }
  }

  function closeCopyTrimesterModal() {
    const modal = document.getElementById('evalCopyTrimesterModal');
    if (modal) {
      modal.style.display = 'none';
      modal.classList.add('hidden-control');
    }
  }

  function updateCopyPreviewNotice() {
    const notice = document.getElementById('evalCopyPreviewNotice');
    if (!notice) return;
    const srcTrimester = Number(document.getElementById('evalCopySourceTrimester')?.value) || 1;
    const curStudentId = evalState.indStudentId;
    const srcData = DesempenoEngine.getStudentEvaluation(curStudentId, srcTrimester);
    notice.textContent = `El Trimestre ${srcTrimester} tiene ${srcData.completedCount} de 23 indicadores capturados.`;
  }

  function confirmCopyTrimester() {
    const srcTrimester = Number(document.getElementById('evalCopySourceTrimester')?.value) || 1;
    const onlyPending = document.querySelector('input[name="evalCopyMode"]:checked')?.value === 'only-pending';
    const curStudentId = evalState.indStudentId;

    const res = DesempenoEngine.copyFromTrimester(curStudentId, srcTrimester, evalState.trimester, onlyPending);
    closeCopyTrimesterModal();

    if (res.success) {
      renderDesempenoIndividual(getStudentsList().find(s => s.id === curStudentId), evalState.trimester);
      if (typeof toast === 'function') toast(`Se copiaron ${res.copiedCount} valoraciones del Trimestre ${srcTrimester} como borrador.`);
    } else {
      if (typeof toast === 'function') toast(res.reason || 'No se pudieron copiar las valoraciones.');
    }
  }

  /**
   * TÍTULO: Construcción de destinos dinámicos para Pegado Masivo validado
   * NOMBRE TÉCNICO: openPasteModal
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Abre el modal de pegado masivo poblando dinámicamente los rubros activos del campo
   *   seleccionado, el bloque completo de rubros y la matriz de 4 exámenes, advirtiendo si
   *   existen filtros activos para evitar desplazamientos de alumnos.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evalState, CRITERIOS_CATALOGO, EVAL_FIELDS.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Soporte para todos los rubros activos,
   *     identificación estricta por número oficial de lista e ID y advertencia ante filtros activos.
   */
  function openPasteModal() {
    const modal = document.getElementById('evalPasteModal');
    const targetSelect = document.getElementById('evalPasteFieldSelect');
    const previewBox = document.getElementById('evalPastePreviewBox');
    const applyBtn = document.getElementById('evalBtnApplyPaste');
    if (previewBox) { previewBox.innerHTML = ''; previewBox.style.display = 'none'; }
    if (applyBtn) applyBtn.disabled = true;

    if (targetSelect) {
      const t = evalState.trimester;
      const subj = evalState.grupalSubject || 'Lenguajes';
      const pcts = evalState.config?.porcentajes?.[t] || {};
      const activeCriteria = CRITERIOS_CATALOGO.filter(c => (pcts[c.id] || 0) > 0);
      const opts = [
        `<option value="field-all-rubrics">Todos los rubros activos de ${escapeHtml(subj)} (${activeCriteria.map(c => c.nombre).join(' / ')})</option>`,
        ...activeCriteria.map(c => `<option value="rubric::${escapeHtml(subj)}::${escapeHtml(c.id)}">${escapeHtml(c.nombre)} (${pcts[c.id]}%) · ${escapeHtml(subj)}</option>`),
        `<option value="all-exams">Examen escrito de los 4 campos (4 columnas)</option>`,
        ...EVAL_FIELDS.map(f => `<option value="${escapeHtml(f)}">Examen escrito · ${escapeHtml(f)}</option>`)
      ];
      targetSelect.innerHTML = opts.join('');
      if (evalState.grupalQuickRubric === 'examen-4-campos') {
        targetSelect.value = 'all-exams';
      } else if (evalState.grupalQuickRubric && evalState.grupalQuickRubric !== 'all') {
        const wanted = `rubric::${subj}::${evalState.grupalQuickRubric}`;
        if ([...targetSelect.options].some(o => o.value === wanted)) targetSelect.value = wanted;
      } else {
        targetSelect.value = 'field-all-rubrics';
      }
    }

    if (modal) {
      modal.style.display = 'flex';
      modal.classList.remove('hidden-control');
      const body = modal.querySelector('.eval-modal-body');
      let warn = document.getElementById('evalPasteFilterWarning');
      const hasFilters = Boolean((evalState.grupalSearch || '').trim() || (evalState.grupalStatusFilter && evalState.grupalStatusFilter !== 'all') || (evalState.grupalMode && evalState.grupalMode !== 'all'));
      if (body && hasFilters) {
        if (!warn) {
          warn = document.createElement('div');
          warn.id = 'evalPasteFilterWarning';
          warn.className = 'eval-pending-criteria-banner';
          body.insertBefore(warn, body.firstChild);
        }
        warn.innerHTML = '⚠️ <b>Filtros activos detectados:</b> El pegado masivo siempre asigna las calificaciones según el <b>padrón oficial completo (No. de lista 01 al último)</b> o mediante columna explícita <code>No.Lista[TAB]Calificación</code> para evitar desplazar calificaciones a alumnos incorrectos.';
        warn.style.display = 'block';
      } else if (warn) {
        warn.style.display = 'none';
      }
    }
  }

  function closePasteModal() {
    const modal = document.getElementById('evalPasteModal');
    if (modal) {
      modal.style.display = 'none';
      modal.classList.add('hidden-control');
    }
  }

  /**
   * TÍTULO: Análisis y validación previa de bloque pegado por número oficial de lista e ID
   * NOMBRE TÉCNICO: parseValidatedPasteRows
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Analiza filas pegadas desde Excel/Google Sheets, soporta mapeo explícito por columna
   *   inicial de No. Lista (cuando existe) o por orden oficial completo, y valida cada valor 0–10.
   * PARÁMETROS: @param {string} rawText @param {string} targetSpec @param {number} trimester
   * RESULTADO: @return {{ rows: Array, validCells: number, invalidCells: number, targets: Array, matchedByListNum: boolean }}
   * DEPENDENCIAS: getStudentsList, resolveOfficialListNumber, CRITERIOS_CATALOGO, EVAL_FIELDS.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function parseValidatedPasteRows(rawText, targetSpec, trimester = evalState.trimester) {
    const t = trimester;
    const subj = evalState.grupalSubject || 'Lenguajes';
    const pcts = evalState.config?.porcentajes?.[t] || {};
    const activeCriteria = CRITERIOS_CATALOGO.filter(c => (pcts[c.id] || 0) > 0);

    let targets = [];
    if (targetSpec === 'all-exams') {
      targets = EVAL_FIELDS.map(f => ({ field: f, criterion: 'examen', label: `Examen ${f}` }));
    } else if (targetSpec === 'field-all-rubrics') {
      targets = activeCriteria.map(c => ({ field: subj, criterion: c.id, label: c.nombre }));
    } else if (String(targetSpec || '').startsWith('rubric::')) {
      const parts = String(targetSpec).split('::');
      const f = parts[1] || subj;
      const cId = parts[2] || 'examen';
      const cObj = CRITERIOS_CATALOGO.find(c => c.id === cId);
      targets = [{ field: f, criterion: cId, label: cObj ? cObj.nombre : cId }];
    } else {
      targets = [{ field: targetSpec || subj, criterion: 'examen', label: `Examen ${targetSpec || subj}` }];
    }

    const students = [...getStudentsList()].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const byListNum = new Map();
    students.forEach(s => byListNum.set(resolveOfficialListNumber(s), s));

    const rawLines = String(rawText || '').replace(/\r/g, '').split('\n').filter((l, idx, arr) => !(idx === arr.length - 1 && l.trim() === ''));
    const splitLines = rawLines.map(l => l.split('\t').map(c => c.trim()));

    // Detectar si la primera columna contiene números oficiales de lista explícitos (cuando hay exactamente targets.length + 1 columnas)
    const matchedByListNum = splitLines.length > 0 && splitLines.every(cols => {
      if (cols.length !== targets.length + 1) return false;
      const firstClean = cols[0].replace(/^#/, '').replace(/\.$/, '').trim();
      if (!/^\d{1,2}$/.test(firstClean)) return false;
      return byListNum.has(parseInt(firstClean, 10));
    });

    let validCells = 0;
    let invalidCells = 0;
    const rows = [];

    splitLines.forEach((cols, idx) => {
      let student = null;
      let valCols = cols;
      if (matchedByListNum) {
        const listNum = parseInt(cols[0].replace(/^#/, '').replace(/\.$/, '').trim(), 10);
        student = byListNum.get(listNum) || null;
        valCols = cols.slice(1);
      } else {
        student = students[idx] || null;
      }

      if (!student) {
        rows.push({ student: null, listNum: idx + 1, cells: [], status: 'Sin alumno correspondiente' });
        return;
      }

      const lockState = getStudentAuthorizationLockState(student.id, t);
      const parsedCells = targets.map((tgt, cIdx) => {
        const raw = (valCols[cIdx] ?? '').trim().replace(',', '.');
        if (raw === '') return { target: tgt, raw: '', value: null, status: 'empty' };
        const num = Number(raw);
        if (isNaN(num) || !isFinite(num) || num < 0 || num > 10) {
          invalidCells++;
          return { target: tgt, raw, value: null, status: 'invalid' };
        }
        const fData = getStudentFieldData(student.id, tgt.field, t);
        const mode = fData.mode || 'mixta';
        if (lockState.isLocked) {
          return { target: tgt, raw, value: num, status: 'locked' };
        }
        if (mode === 'asistida' && tgt.criterion !== 'examen') {
          return { target: tgt, raw, value: num, status: 'readonly_asistida' };
        }
        validCells++;
        return { target: tgt, raw, value: num, status: 'valid' };
      });

      rows.push({
        student,
        studentId: String(student.id),
        listNum: resolveOfficialListNumber(student),
        name: resolveStudentDisplayName(student),
        isLocked: lockState.isLocked,
        cells: parsedCells
      });
    });

    return { rows, validCells, invalidCells, targets, matchedByListNum };
  }

  function previewPaste() {
    const textarea = document.getElementById('evalPasteTextarea');
    const targetSelect = document.getElementById('evalPasteFieldSelect');
    const previewBox = document.getElementById('evalPastePreviewBox');
    const applyBtn = document.getElementById('evalBtnApplyPaste');
    if (!textarea || !previewBox) return;

    const text = textarea.value.trim();
    if (!text) {
      if (typeof toast === 'function') toast('Pega primero los datos antes de previsualizar.');
      return;
    }

    const parsed = parseValidatedPasteRows(text, targetSelect?.value || 'field-all-rubrics', evalState.trimester);

    let previewHtml = `
      <div style="font-size: 11px; margin-bottom: 6px; color: var(--navy);">
        <b>Identificación:</b> ${parsed.matchedByListNum ? 'Por número oficial de lista explícito + ID' : 'Por orden oficial de lista completo (01 en adelante) + ID'} ·
        <span style="color:#15803d;"><b>${parsed.validCells}</b> válidas</span>${parsed.invalidCells > 0 ? ` · <span style="color:#b91c1c;"><b>${parsed.invalidCells}</b> inválidas</span>` : ''}
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
        <thead>
          <tr style="border-bottom: 1px solid var(--line);">
            <th style="text-align: left;">No. / Alumno</th>
            ${parsed.targets.map(tgt => `<th style="text-align: center;">${escapeHtml(tgt.label)}</th>`).join('')}
            <th style="text-align: right;">Validación</th>
          </tr>
        </thead>
        <tbody>
    `;

    parsed.rows.forEach(r => {
      if (!r.student) {
        previewHtml += `<tr style="border-bottom: 1px solid #f1f5f8;"><td>#${r.listNum}</td><td colspan="${parsed.targets.length}" style="text-align:center;">—</td><td style="text-align:right; color:#b91c1c;">Sin alumno</td></tr>`;
        return;
      }
      const hasInvalid = r.cells.some(c => c.status === 'invalid');
      const hasValid = r.cells.some(c => c.status === 'valid');
      const hasReadonly = r.cells.some(c => c.status === 'readonly_asistida');
      let stHtml = '<span style="color: var(--muted);">Sin cambios</span>';
      if (r.isLocked) stHtml = '<span style="color:#64748b;">🔒 Bloqueada</span>';
      else if (hasInvalid) stHtml = '<span style="color:#b91c1c;">Valor fuera de 0–10</span>';
      else if (hasValid && hasReadonly) stHtml = '<span style="color:#b45309;">Parcial (Asistida omite auto)</span>';
      else if (hasValid) stHtml = '<span style="color:#15803d;">Válido ✓</span>';
      else if (hasReadonly) stHtml = '<span style="color:#b45309;">Omitido (Asistida)</span>';

      previewHtml += `
        <tr style="border-bottom: 1px solid #f1f5f8;">
          <td><b>${r.listNum < 10 ? '0' + r.listNum : r.listNum}.</b> ${escapeHtml(r.name)}</td>
          ${r.cells.map(c => `<td style="text-align: center; font-weight: 700; color: ${c.status === 'invalid' ? '#b91c1c' : (c.status === 'valid' ? 'var(--navy)' : 'var(--muted)')};">${c.raw !== '' ? escapeHtml(c.raw) : '—'}</td>`).join('')}
          <td style="text-align: right;">${stHtml}</td>
        </tr>
      `;
    });

    previewHtml += '</tbody></table>';
    previewBox.innerHTML = previewHtml;
    previewBox.style.display = 'block';

    if (applyBtn) {
      applyBtn.disabled = parsed.validCells === 0;
    }
  }

  function applyPaste() {
    const textarea = document.getElementById('evalPasteTextarea');
    const targetSelect = document.getElementById('evalPasteFieldSelect');
    if (!textarea || !targetSelect) return;

    const t = evalState.trimester;
    const parsed = parseValidatedPasteRows(textarea.value.trim(), targetSelect.value, t);

    let appliedCount = 0;
    let skippedClosedCount = 0;
    let skippedReadonlyCount = 0;

    parsed.rows.forEach(r => {
      if (!r.student) return;
      if (r.isLocked) {
        skippedClosedCount++;
        return;
      }
      r.cells.forEach(c => {
        if (c.status === 'readonly_asistida') {
          skippedReadonlyCount++;
          return;
        }
        if (c.status !== 'valid') return;
        const res = applyGrupalRubricValue(r.studentId, c.target.field, c.target.criterion, c.value, t);
        if (res.ok) appliedCount++;
      });
    });

    closePasteModal();
    renderCapturaGrupal();
    renderCapturaIndividual();
    renderCalculoPreliminar();
    renderTrackingPanel();

    let msg = `✓ ${appliedCount} calificación(es) aplicadas correctamente por ID oficial.`;
    if (skippedReadonlyCount > 0) msg += ` (${skippedReadonlyCount} omitida(s) en modalidad Asistida)`;
    if (skippedClosedCount > 0) msg += ` (${skippedClosedCount} alumno(s) con evaluación bloqueada omitidos 🔒)`;
    if (typeof toast === 'function') {
      toast(msg);
    }
  }

  /**
   * TÍTULO: Obtención de metadatos institucionales reales para impresión docente
   * NOMBRE TÉCNICO: getPrintInstitutionalMetadata
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Recupera escuela, ciclo escolar, grado/grupo, trimestre, docente y fecha de impresión
   *   desde la configuración institucional y sesión activa sin duplicar ni fijar valores rígidos.
   * PARÁMETROS: @param {number} [trimester]
   * RESULTADO: @return {Object}
   * DEPENDENCIAS: window.state, evalState, getNormalizedAcademicScope, getTodayCancunDate.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getPrintInstitutionalMetadata(trimester = evalState.trimester) {
    const appCfg = (typeof window !== 'undefined' && window.state && window.state.config) ? window.state.config : {};
    const appUser = (typeof window !== 'undefined' && window.state && window.state.user) ? window.state.user : {};
    const scope = getNormalizedAcademicScope();

    const schoolName = String(appCfg.escuela || appCfg.nombreEscuela || appCfg.schoolName || evalState.config?.escuela || 'Institución Educativa').trim();
    const cicloEscolar = String(appCfg.cicloEscolar || evalState.config?.cicloEscolar || scope.cicloEscolar || '').trim();
    const gradoGrupo = String(appCfg.gradoGrupo || evalState.config?.grupo || scope.grupo || '').trim();
    const docenteName = String(appCfg.docente || appCfg.nombreDocente || appUser.nombre || appUser.name || appUser.username || 'Docente titular').trim();
    const printDate = getTodayCancunDate();
    const tLabel = trimester === 1 ? 'Primer Trimestre' : (trimester === 2 ? 'Segundo Trimestre' : 'Tercer Trimestre');

    return {
      schoolName,
      cicloEscolar,
      gradoGrupo,
      docenteName,
      trimester,
      trimesterLabel: tLabel,
      printDate
    };
  }

  /**
   * TÍTULO: Generación del documento HTML imprimible de lista de calificaciones (Carta)
   * NOMBRE TÉCNICO: renderPrintSheetHtml
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Construye el reporte oficial de uso interno docente con encabezado institucional, lista
   *   ordenada de alumnos, calificaciones exactas (3 decimales), oficiales o ambas, medallas
   *   del Cuadro de Honor (respetando empates reales), indicador provisional/definitivo y leyenda
   *   de uso interno docente optimizado para 35 alumnos en tamaño carta vertical u horizontal.
   * PARÁMETROS: @param {number} [trimester] @param {Object} [cfgOverride]
   * RESULTADO: @return {string} HTML del documento imprimible.
   * DEPENDENCIAS: getPrintInstitutionalMetadata, getStudentsList, calculateStudentFullEvaluation, buildHonorRollLookupMap.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function renderPrintSheetHtml(trimester = evalState.trimester, cfgOverride = null) {
    const t = trimester;
    const pCfg = Object.assign({}, evalState.printConfig, cfgOverride || {});
    const meta = getPrintInstitutionalMetadata(t);
    const students = [...getStudentsList()].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));
    const { report: hrReport, byStudentId: honorMap } = buildHonorRollLookupMap(t);

    const gradeType = pCfg.gradeType || 'both'; // 'exact' | 'official' | 'both'
    const showTop3 = pCfg.showTop3 !== false;
    const orientation = pCfg.orientation === 'landscape' ? 'landscape' : 'portrait';

    const allClosed = students.length > 0 && students.every(s => getStudentAuthorizationLockState(s.id, t).isLocked);
    const reportStatusLabel = allClosed ? 'RESULTADOS DEFINITIVOS' : 'RESULTADOS PROVISIONALES';
    const isDense = students.length >= 28;

    const showExact = gradeType === 'exact' || gradeType === 'both';
    const showOfficial = gradeType === 'official' || gradeType === 'both';

    const rowsHtml = students.map(s => {
      const num = resolveOfficialListNumber(s);
      const name = escapeHtml(resolveStudentDisplayName(s));
      const evalData = calculateStudentFullEvaluation(s.id, t);
      const honor = showTop3 ? (honorMap[String(s.id)] || null) : null;

      let exactSum = 0;
      let officialSum = 0;
      let all4Valid = true;

      const fieldTds = EVAL_FIELDS.map(f => {
        const sub = evalData.subjects[f];
        const needsRev = Boolean(sub.scaleReview?.requiresReview);
        const valid = Boolean(sub.isAuthorized && !needsRev && sub.exactAuthorizedGrade !== null && sub.officialGrade !== null);
        if (valid) {
          exactSum += Number(sub.exactAuthorizedGrade);
          officialSum += Number(sub.officialGrade);
        } else {
          all4Valid = false;
        }
        const exVal = sub.isAuthorized && sub.exactAuthorizedGrade !== null
          ? EvaluacionEngine.formatGrade(sub.exactAuthorizedGrade, 3)
          : (sub.isComplete ? EvaluacionEngine.formatGrade(sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade, 3) : 'Pend.');
        const ofVal = sub.isAuthorized ? sub.displayGrade : (sub.suggestedOfficialGrade !== null ? `${sub.suggestedOfficialGrade}*` : 'Pend.');

        if (gradeType === 'exact') {
          return `<td class="p-num">${exVal}</td>`;
        }
        if (gradeType === 'official') {
          return `<td class="p-num"><b>${ofVal}</b></td>`;
        }
        return `<td class="p-num"><b>${ofVal}</b> <span class="p-sub">(${exVal})</span></td>`;
      }).join('');

      const exactAvgStr = all4Valid ? EvaluacionEngine.formatGrade(exactSum / 4, 3) : 'Pend.';
      const officialAvgStr = all4Valid ? EvaluacionEngine.formatGrade(officialSum / 4, 2) : 'Pend.';
      const medalHtml = honor
        ? `<span class="p-medal" title="${escapeHtml(honor.label)}${honor.isRealTie ? ' (Empate real)' : ''}">${honor.medal}</span> `
        : '';
      const tieTag = honor?.isRealTie ? ' <span class="p-tie-note">(Empate)</span>' : '';

      return `
        <tr class="${honor ? 'p-row-honor' : ''}">
          <td class="p-no">${num < 10 ? '0' + num : num}</td>
          <td class="p-name">${name}</td>
          ${fieldTds}
          ${showExact ? `<td class="p-num p-avg">${medalHtml}<b>${exactAvgStr}</b>${tieTag}</td>` : ''}
          ${showOfficial ? `<td class="p-num p-avg-off">${!showExact ? medalHtml : ''}<b>${officialAvgStr}</b>${!showExact ? tieTag : ''}</td>` : ''}
        </tr>
      `;
    }).join('');

    const evalPrintLogo = window.CarpetaSchoolLogo
      ? window.CarpetaSchoolLogo.getPrintLogoImgHtml({ style: 'max-height:42px;max-width:56px;width:auto;height:auto;object-fit:contain;border:0;flex:0 0 auto;' })
      : '';
    return `
      <div class="eval-print-sheet is-${orientation} ${isDense ? 'is-dense-35' : ''}" data-orientation="${orientation}" data-grade-type="${escapeHtml(gradeType)}">
        <header class="eval-print-header">
          <div class="eval-print-header-main" style="${evalPrintLogo ? 'display:flex;align-items:center;gap:10px;' : ''}">
            ${evalPrintLogo}
            <div>
              <div class="eval-print-school">${escapeHtml(meta.schoolName)}</div>
              <div class="eval-print-title">Lista de Calificaciones · ${escapeHtml(meta.trimesterLabel)}</div>
            </div>
          </div>
          <div class="eval-print-status-tag ${allClosed ? 'is-definitive' : 'is-provisional'}">
            ${reportStatusLabel}
          </div>
        </header>

        <div class="eval-print-meta-grid">
          <div><b>Ciclo escolar:</b> ${escapeHtml(meta.cicloEscolar)}</div>
          <div><b>Grado y grupo:</b> ${escapeHtml(meta.gradoGrupo)}</div>
          <div><b>Docente:</b> ${escapeHtml(meta.docenteName)}</div>
          <div><b>Fecha de impresión:</b> ${escapeHtml(meta.printDate)}</div>
          <div><b>Alumnos en lista:</b> ${students.length}</div>
          <div><b>Cuadro de Honor:</b> ${escapeHtml(hrReport.statusLabel)}${hrReport.hasUnresolvedTop3Tie ? ' (con empate real)' : ''}</div>
        </div>

        <table class="eval-print-table">
          <thead>
            <tr>
              <th class="p-no">No.</th>
              <th class="p-name">Nombre del alumno</th>
              <th class="p-num">Lenguajes</th>
              <th class="p-num">Saberes y P. C.</th>
              <th class="p-num">Ética, Nat. y Soc.</th>
              <th class="p-num">De lo Hum. y Com.</th>
              ${showExact ? '<th class="p-num">Prom. exacto</th>' : ''}
              ${showOfficial ? '<th class="p-num">Prom. oficial</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <footer class="eval-print-footer">
          <span>Uso interno docente · Carpeta Académica · No publicado en Portal Familiar.</span>
          <span>${gradeType === 'both' ? 'Formato: Oficial (Exacta a 3 dec.) · *Sugerida sin autorizar' : (gradeType === 'exact' ? 'Calificaciones exactas a 3 decimales (clasificación interna con precisión completa)' : 'Calificaciones oficiales escala 5–10 · *Sugerida sin autorizar')}</span>
        </footer>
      </div>
    `;
  }

  /**
   * TÍTULO: Creación y apertura de ventana de configuración y vista previa de impresión
   * NOMBRE TÉCNICO: openPrintListModal
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Monta (si no existe) y abre la ventana de configuración de impresión en Resumen general,
   *   ofreciendo selección de tipo de calificaciones (exactas 3 dec., oficiales, ambas), medallas
   *   del Top 3, orientación vertical/horizontal, tamaño carta y vista previa interactiva.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: evalState, updatePrintModalPreview.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function openPrintListModal() {
    let modal = document.getElementById('evalPrintListModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'evalPrintListModal';
      modal.className = 'eval-modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = `
        <div class="eval-modal-dialog eval-print-modal-dialog">
          <div class="eval-modal-header">
            <h3>🖨️ Imprimir lista de calificaciones</h3>
            <button type="button" class="eval-modal-close" data-action="eval-close-print-modal" aria-label="Cerrar">&times;</button>
          </div>
          <div class="eval-modal-body eval-print-modal-body">
            <div class="eval-print-controls-panel">
              <div class="eval-print-control-group">
                <label for="evalPrintGradeType">Tipo de calificaciones:</label>
                <select id="evalPrintGradeType" class="input compact-input">
                  <option value="both">Ambas (Oficiales y Exactas 3 dec.)</option>
                  <option value="exact">Exactas con tres decimales</option>
                  <option value="official">Oficiales (escala 5–10)</option>
                </select>
              </div>
              <div class="eval-print-control-group">
                <label for="evalPrintOrientation">Orientación (Tamaño Carta):</label>
                <select id="evalPrintOrientation" class="input compact-input">
                  <option value="portrait">Vertical (Carta · 21.6 × 27.9 cm)</option>
                  <option value="landscape">Horizontal (Carta · 27.9 × 21.6 cm)</option>
                </select>
              </div>
              <div class="eval-print-control-group eval-print-check-group">
                <label class="eval-print-checkbox-label">
                  <input type="checkbox" id="evalPrintShowTop3" checked>
                  <span>Identificar los primeros tres lugares (🥇 🥈 🥉)</span>
                </label>
                <span class="muted" style="font-size: 11px;">Papel: Tamaño Carta · Uso interno docente (no se publica en Portal Familiar).</span>
              </div>
            </div>
            <div class="eval-print-preview-stage" id="evalPrintPreviewStage">
              <!-- Vista previa en vivo de la hoja tamaño carta -->
            </div>
          </div>
          <div class="eval-modal-footer">
            <button type="button" class="btn" data-action="eval-close-print-modal">Cerrar</button>
            <button type="button" class="btn primary" data-action="eval-execute-print-list">🖨️ Imprimir / Guardar PDF</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#evalPrintGradeType')?.addEventListener('change', e => {
        evalState.printConfig.gradeType = e.target.value || 'both';
        updatePrintModalPreview();
      });
      modal.querySelector('#evalPrintOrientation')?.addEventListener('change', e => {
        evalState.printConfig.orientation = e.target.value === 'landscape' ? 'landscape' : 'portrait';
        updatePrintModalPreview();
      });
      modal.querySelector('#evalPrintShowTop3')?.addEventListener('change', e => {
        evalState.printConfig.showTop3 = Boolean(e.target.checked);
        updatePrintModalPreview();
      });
    }

    const gradeSel = document.getElementById('evalPrintGradeType');
    const oriSel = document.getElementById('evalPrintOrientation');
    const top3Chk = document.getElementById('evalPrintShowTop3');
    if (gradeSel) gradeSel.value = evalState.printConfig.gradeType || 'both';
    if (oriSel) oriSel.value = evalState.printConfig.orientation || 'portrait';
    if (top3Chk) top3Chk.checked = evalState.printConfig.showTop3 !== false;

    updatePrintModalPreview();
    modal.style.display = 'flex';
  }

  function closePrintListModal() {
    const modal = document.getElementById('evalPrintListModal');
    if (modal) modal.style.display = 'none';
  }

  function updatePrintModalPreview() {
    const stage = document.getElementById('evalPrintPreviewStage');
    if (!stage) return;
    stage.innerHTML = renderPrintSheetHtml(evalState.trimester, evalState.printConfig);
  }

  /**
   * TÍTULO: Ejecución de impresión limpia / exportación PDF desde el navegador
   * NOMBRE TÉCNICO: executePrintList
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Inyecta la hoja institucional configurada y la regla @page Carta (vertical/horizontal) en un
   *   contenedor exclusivo de impresión, abre el diálogo de impresión del navegador y limpia el DOM
   *   al finalizar, evitando imprimir menús laterales, filtros o botones de la aplicación.
   * RESULTADO: @return {void}
   * DEPENDENCIAS: renderPrintSheetHtml, evalState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function executePrintList() {
    const orientation = evalState.printConfig.orientation === 'landscape' ? 'landscape' : 'portrait';
    let container = document.getElementById('evalPrintSheetContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'evalPrintSheetContainer';
      document.body.appendChild(container);
    }
    container.innerHTML = renderPrintSheetHtml(evalState.trimester, evalState.printConfig);

    let pageStyle = document.getElementById('evalDynamicPrintPageStyle');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'evalDynamicPrintPageStyle';
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@page { size: letter ${orientation}; margin: 9mm; }`;

    document.body.classList.add('eval-printing-list');
    const cleanup = () => {
      document.body.classList.remove('eval-printing-list');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try {
      window.print();
    } finally {
      setTimeout(cleanup, 1200);
    }
  }

  /**
   * TÍTULO: Evaluación previa de impacto al aplicar una modalidad grupal
   * NOMBRE TÉCNICO: evaluateGroupModeChangeImpact
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Analiza a todos los alumnos activos del grupo (sin depender de los filtros visuales) para
   *   el trimestre y campo seleccionados, excluyendo evaluaciones cerradas o publicadas e
   *   identificando cuántos alumnos cambiarán de modalidad y cuáles requieren nueva autorización
   *   al modificarse el cálculo o la validez de una autorización previa.
   * PARÁMETROS: @param {string} targetMode @param {string} [subject] @param {number} [trimester]
   * RESULTADO: @return {Object} Diagnóstico detallado previo a confirmación.
   * DEPENDENCIAS: getStudentsList, getStudentAuthorizationLockState, getStudentFieldData, calculateStudentFullEvaluation.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function evaluateGroupModeChangeImpact(targetMode, subject = evalState.grupalSubject || 'Lenguajes', trimester = evalState.trimester) {
    const validModes = {
      manual: 'Manual (directa)',
      mixta: 'Mixta (asistida con ajustes docentes)',
      asistida: 'Asistida (registros originales)'
    };
    const safeMode = validModes[targetMode] ? targetMode : 'mixta';
    const t = trimester;
    const students = [...getStudentsList()].sort((a, b) => resolveOfficialListNumber(a) - resolveOfficialListNumber(b));

    let eligibleCount = 0;
    let lockedCount = 0;
    let willChangeCount = 0;
    let alreadyInModeCount = 0;
    let reauthCount = 0;
    const studentsToUpdate = [];

    students.forEach(s => {
      const lockState = getStudentAuthorizationLockState(s.id, t);
      if (lockState.isLocked) {
        lockedCount++;
        return;
      }
      eligibleCount++;
      const fData = getStudentFieldData(s.id, subject, t);
      const currentMode = fData.mode || 'mixta';
      const changesMode = currentMode !== safeMode;

      if (changesMode) willChangeCount++;
      else alreadyInModeCount++;

      let requiresReauth = false;
      if (changesMode && fData.isAuthorized === true) {
        const beforeSub = calculateStudentFullEvaluation(s.id, t, { overrideMode: currentMode }).subjects[subject];
        const afterSub = calculateStudentFullEvaluation(s.id, t, { overrideMode: safeMode }).subjects[subject];
        const beforeExact = beforeSub?.isComplete ? Number(beforeSub.isAdjusted ? beforeSub.manualAdjustment?.adjustedGrade : beforeSub.calculatedGrade) : null;
        const afterExact = afterSub?.isComplete ? Number(afterSub.isAdjusted ? afterSub.manualAdjustment?.adjustedGrade : afterSub.calculatedGrade) : null;
        const calcChanged = (
          Boolean(beforeSub?.isComplete) !== Boolean(afterSub?.isComplete) ||
          beforeSub?.suggestedOfficialGrade !== afterSub?.suggestedOfficialGrade ||
          (beforeExact === null) !== (afterExact === null) ||
          (beforeExact !== null && afterExact !== null && Math.abs(beforeExact - afterExact) > 1e-6) ||
          (afterSub?.officialGrade !== null && fData.authorizedGrade !== null && afterSub?.suggestedOfficialGrade !== Number(fData.authorizedGrade))
        );
        if (calcChanged) {
          requiresReauth = true;
          reauthCount++;
        }
      }

      studentsToUpdate.push({
        studentId: String(s.id),
        name: resolveStudentDisplayName(s),
        currentMode,
        changesMode,
        wasAuthorized: fData.isAuthorized === true,
        requiresReauth
      });
    });

    return {
      targetMode: safeMode,
      targetModeLabel: validModes[safeMode],
      subject,
      trimester: t,
      totalStudents: students.length,
      eligibleCount,
      lockedCount,
      willChangeCount,
      alreadyInModeCount,
      reauthCount,
      studentsToUpdate
    };
  }

  /**
   * TÍTULO: Ventana de confirmación para aplicar modalidad grupal al campo y trimestre activos
   * NOMBRE TÉCNICO: openApplyGroupModeModal
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Muestra un diálogo de confirmación detallado con trimestre, campo formativo, modalidad
   *   seleccionada, alumnos elegibles/afectados, exclusión de cerrados/publicados y advertencia
   *   de reautorización cuando corresponda antes de ejecutar el cambio grupal.
   * RESULTADO: @return {Object} Diagnóstico calculado.
   * DEPENDENCIAS: evaluateGroupModeChangeImpact, evalState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function openApplyGroupModeModal() {
    const targetSel = document.getElementById('evalGrupalTargetModeSelect');
    const targetMode = targetSel?.value || evalState.grupalTargetMode || 'mixta';
    evalState.grupalTargetMode = targetMode;
    const subject = evalState.grupalSubject || 'Lenguajes';
    const t = evalState.trimester;
    const impact = evaluateGroupModeChangeImpact(targetMode, subject, t);

    let modal = document.getElementById('evalApplyGroupModeModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'evalApplyGroupModeModal';
      modal.className = 'eval-modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = `
        <div class="eval-modal-dialog" style="max-width: 560px;">
          <div class="eval-modal-header">
            <h3>⚙️ Confirmar aplicación de modalidad grupal</h3>
            <button type="button" class="eval-modal-close" data-action="eval-close-apply-group-mode-modal" aria-label="Cerrar">&times;</button>
          </div>
          <div class="eval-modal-body" id="evalApplyGroupModeBody"></div>
          <div class="eval-modal-footer">
            <button type="button" class="btn" data-action="eval-close-apply-group-mode-modal">Cancelar</button>
            <button type="button" class="btn primary" id="evalBtnConfirmApplyGroupMode" data-action="eval-confirm-apply-group-mode">
              Confirmar y aplicar al grupo
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const bodyEl = document.getElementById('evalApplyGroupModeBody');
    const confirmBtn = document.getElementById('evalBtnConfirmApplyGroupMode');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="eval-group-mode-confirm-summary">
          <div><b>Trimestre:</b> Trimestre ${impact.trimester}</div>
          <div><b>Campo formativo:</b> ${escapeHtml(impact.subject)}</div>
          <div><b>Modalidad a aplicar:</b> <span class="badge">${escapeHtml(impact.targetModeLabel)}</span></div>
          <div><b>Alumnos elegibles afectados:</b> <b>${impact.eligibleCount}</b> de ${impact.totalStudents} (${impact.willChangeCount} cambiarán de modalidad${impact.alreadyInModeCount > 0 ? ` · ${impact.alreadyInModeCount} ya estaban en esta modalidad` : ''})</div>
          ${impact.lockedCount > 0 ? `<div style="color:#475569;">🔒 <b>Excluidos por bloqueo:</b> ${impact.lockedCount} alumno(s) con evaluación cerrada o publicada no serán modificados.</div>` : ''}
        </div>

        <div class="eval-group-mode-protect-note">
          ✓ Se aplicará <b>únicamente</b> a <b>${escapeHtml(impact.subject)} (Trimestre ${impact.trimester})</b>, sin importar los filtros visuales activos.<br>
          ✓ Se conservarán íntegras todas las capturas manuales, exámenes, ajustes docentes y registros académicos originales.<br>
          ✓ Al finalizar, el filtro visual se restablecerá a <b>«Todas las modalidades»</b> y podrás ajustar excepciones individuales fila por fila.
        </div>

        ${impact.reauthCount > 0 ? `
          <div class="eval-scale-review-banner" style="margin-top: 10px;">
            ⚠️ <b>Atención — Reautorización requerida:</b> ${impact.reauthCount} alumno(s) con calificación previamente autorizada cambiarán su cálculo o validez bajo la modalidad <b>${escapeHtml(impact.targetModeLabel)}</b> y requerirán una nueva autorización docente.
          </div>
        ` : ''}

        ${impact.eligibleCount === 0 ? `
          <div class="eval-pending-criteria-banner" style="margin-top: 10px;">
            🔒 No existen alumnos editables en este trimestre y campo porque todas las evaluaciones están cerradas o publicadas.
          </div>
        ` : ''}
      `;
    }

    if (confirmBtn) {
      confirmBtn.disabled = impact.eligibleCount === 0;
    }

    modal.dataset.targetMode = impact.targetMode;
    modal.dataset.subject = impact.subject;
    modal.dataset.trimester = String(impact.trimester);
    modal.style.display = 'flex';
    return impact;
  }

  function closeApplyGroupModeModal() {
    const modal = document.getElementById('evalApplyGroupModeModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * TÍTULO: Ejecución confirmada de aplicación de modalidad grupal por campo y trimestre
   * NOMBRE TÉCNICO: confirmApplyGroupMode
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Aplica la modalidad elegida a todos los alumnos elegibles del trimestre y campo activos,
   *   excluyendo evaluaciones cerradas/publicadas, conservando capturas y ajustes previos,
   *   solicitando nueva autorización solo cuando el cambio altera cálculo/validez, restableciendo
   *   el filtro visual a «Todas las modalidades» y actualizando la interfaz sin recargar.
   * RESULTADO: @return {Object} Resumen de aplicación.
   * DEPENDENCIAS: evaluateGroupModeChangeImpact, setStudentFieldData, renderCapturaGrupal.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function confirmApplyGroupMode() {
    const modal = document.getElementById('evalApplyGroupModeModal');
    const targetMode = modal?.dataset?.targetMode || evalState.grupalTargetMode || 'mixta';
    const subject = modal?.dataset?.subject || evalState.grupalSubject || 'Lenguajes';
    const t = Number(modal?.dataset?.trimester || evalState.trimester);

    const impact = evaluateGroupModeChangeImpact(targetMode, subject, t);
    let updatedCount = 0;
    let reauthRequestedCount = 0;

    impact.studentsToUpdate.forEach(item => {
      const existing = getStudentFieldData(item.studentId, subject, t);
      const patch = { mode: impact.targetMode };
      if (item.requiresReauth) {
        patch.previousAuthorizedGrade = existing.authorizedGrade;
        patch.previousExactAuthorizedGrade = existing.exactAuthorizedGrade;
        patch.isAuthorized = false;
        patch.authorizedGrade = null;
        patch.officialGrade = null;
        patch.exactAuthorizedGrade = null;
        patch.needsReauthorization = true;
        reauthRequestedCount++;
      }
      // Guardar explícitamente la modalidad elegida en el campo y trimestre actuales conservando todos los rubros/ajustes
      setStudentFieldData(item.studentId, subject, patch, t);
      updatedCount++;
    });

    // Restablecer filtro visual a «Todas las modalidades» para visualizar inmediatamente a todo el grupo
    evalState.grupalMode = 'all';
    const modeFilterSel = document.getElementById('evalGrupalModeSelect');
    if (modeFilterSel) modeFilterSel.value = 'all';

    closeApplyGroupModeModal();
    renderCapturaGrupal();
    renderCapturaIndividual();
    renderCalculoPreliminar();
    renderTrackingPanel();

    if (typeof toast === 'function') {
      let msg = `✓ Modalidad ${impact.targetModeLabel} aplicada a ${updatedCount} alumno(s) en ${subject} (Trimestre ${t}).`;
      if (impact.lockedCount > 0) msg += ` (${impact.lockedCount} excluido(s) por cierre/publicación)`;
      if (reauthRequestedCount > 0) msg += ` · ${reauthRequestedCount} requiere(n) nueva autorización.`;
      toast(msg);
    }

    return {
      appliedMode: impact.targetMode,
      subject,
      trimester: t,
      updatedCount,
      lockedCount: impact.lockedCount,
      reauthRequestedCount
    };
  }

  /**
   * TÍTULO: Verificación de bloqueo institucional (cerrada o publicada) para autorización
   * NOMBRE TÉCNICO: getStudentAuthorizationLockState
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Determina si la evaluación trimestral de un alumno se encuentra bloqueada por cierre
   *   definitivo o publicación en el Portal Familiar.
   * PARA QUÉ SIRVE:
   *   Respetar de forma uniforme los bloqueos de cierre/publicación en todos los botones y
   *   operaciones de autorización (individual, conjunta y grupal).
   * POR QUÉ SE CREÓ:
   *   Evitar que botones de autorización ignoren estados CERRADA o PUBLICADA.
   * PARÁMETROS: @param {string} studentId @param {number} [trimester]
   * RESULTADO: @return {{ isLocked: boolean, isClosed: boolean, isPublished: boolean, label: string }}
   * DEPENDENCIAS: getStudentClosureStatus, getNormalizedAcademicScope, evalState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getStudentAuthorizationLockState(studentId, trimester = evalState.trimester) {
    const t = trimester;
    const sId = String(studentId);
    const cStatus = getStudentClosureStatus(sId, t) || { isClosed: false, status: 'abierta', data: null };
    const scope = getNormalizedAcademicScope();
    const evalKey = `${scope.cicloEscolar}_${scope.grupo}_T${t}_${sId}`;
    const cData = evalState.closureStore?.[t]?.[sId] || null;
    const ev = evalState.evaluations?.[evalKey] || null;
    const periodPublished = Boolean(evalState.config?.periodos?.[t]?.publicado === true);

    const isPublished = Boolean(
      cData?.status === 'PUBLICADA' ||
      cData?.publicada === true ||
      ev?.estado === 'publicada' ||
      periodPublished
    );
    const isClosed = Boolean(cStatus.isClosed || isPublished);
    return {
      isLocked: isClosed,
      isClosed: Boolean(cStatus.isClosed),
      isPublished,
      label: isPublished ? 'Evaluación publicada' : 'Evaluación cerrada'
    };
  }

  /**
   * TÍTULO: Cálculo del estado visual y funcional del botón de autorización individual
   * NOMBRE TÉCNICO: getSubjectAuthorizationButtonState
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Determina texto, estilo CSS, habilitación y mensaje descriptivo del botón de autorización
   *   para un campo formativo específico.
   * PARA QUÉ SIRVE:
   *   Mantener consistencia entre bloqueo por cierre/publicación, campo ya autorizado (verde y
   *   deshabilitado), criterios pendientes y campo completo listo para autorizar o reautorizar.
   * POR QUÉ SE CREÓ:
   *   Unificar criterios visuales y funcionales de autorización en Captura Individual.
   * PARÁMETROS: @param {Object} sub @param {Object} lockState
   * RESULTADO: @return {{ state: string, label: string, title: string, disabled: boolean, cssClass: string }}
   * DEPENDENCIAS: EvaluacionEngine.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getSubjectAuthorizationButtonState(sub, lockState) {
    const locked = Boolean(lockState?.isLocked);
    const isPublished = Boolean(lockState?.isPublished);
    if (locked) {
      return {
        state: 'locked',
        label: isPublished ? '🔒 Publicada' : '🔒 Cerrada',
        title: isPublished ? 'Evaluación publicada institucionalmente (bloqueada)' : 'Evaluación cerrada institucionalmente (bloqueada)',
        disabled: true,
        cssClass: 'btn small eval-btn-auth-locked'
      };
    }

    const isAuth = Boolean(sub?.isAuthorized);
    const needsReview = Boolean(sub?.scaleReview?.requiresReview);
    const needsReauth = Boolean(sub?.fieldData?.needsReauthorization && !isAuth);
    const hasWeightError = Boolean(sub?.status === 'ERROR_PONDERACION' || sub?.calcDetails?.tasks?.hasInvalidWeight);
    const pendingNames = (sub?.pendingCriteria || []).map(p => `${p.nombre} (${p.weightPct}%)`).join(', ');

    if (isAuth && !needsReview) {
      return {
        state: 'authorized',
        label: '✓ Autorizada',
        title: `Calificación oficial autorizada (${sub.displayGrade}). No requiere nueva autorización salvo modificación.`,
        disabled: true,
        cssClass: 'btn small eval-btn-auth-done'
      };
    }

    if (hasWeightError) {
      return {
        state: 'blocked_weight',
        label: 'Error de ponderación',
        title: 'No se puede autorizar: corrige las ponderaciones personalizadas inválidas.',
        disabled: true,
        cssClass: 'btn small eval-btn-auth-blocked'
      };
    }

    if (!sub?.canAuthorize || !sub?.isComplete) {
      return {
        state: 'blocked_pending',
        label: 'Faltan criterios',
        title: `No se puede autorizar: faltan criterios obligatorios por resolver (${pendingNames || 'evaluación incompleta'}).`,
        disabled: true,
        cssClass: 'btn small eval-btn-auth-blocked'
      };
    }

    if (isAuth && needsReview) {
      return {
        state: 'needs_review',
        label: `Reautorizar (${sub.suggestedOfficialGrade ?? '—'})`,
        title: `Calificación previa fuera de escala oficial 5–10. Autorizar exacta ${EvaluacionEngine.formatGrade(sub.candidateExactGrade)} → oficial ${sub.suggestedOfficialGrade}.`,
        disabled: false,
        cssClass: 'btn small primary'
      };
    }

    return {
      state: needsReauth ? 'reauth_required' : 'ready',
      label: needsReauth
        ? `Reautorizar (${sub.suggestedOfficialGrade ?? '—'})`
        : (sub.suggestedOfficialGrade !== null ? `Autorizar (${sub.suggestedOfficialGrade})` : 'Autorizar campo'),
      title: `Autorizar exacta ${EvaluacionEngine.formatGrade(sub.candidateExactGrade)} → oficial ${sub.suggestedOfficialGrade}.`,
      disabled: false,
      cssClass: 'btn small primary'
    };
  }

  /**
   * TÍTULO: Cálculo del estado del botón de autorización conjunta (4 campos del alumno)
   * NOMBRE TÉCNICO: getStudentJointAuthorizationState
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Evalúa el estado consolidado de los 4 campos formativos del alumno para determinar si el
   *   botón conjunto debe mostrarse bloqueado por cierre/publicación, en verde como
   *   «✓ Todos los campos autorizados», bloqueado por criterios obligatorios pendientes con motivo
   *   explícito, o activo como «Autorizar campos pendientes (faltan N)».
   * PARA QUÉ SIRVE:
   *   Sincronizar visual y funcionalmente la autorización conjunta del alumno sin permitir
   *   reautorizaciones innecesarias ni autorizaciones conjuntas con criterios incompletos.
   * POR QUÉ SE CREÓ:
   *   Corregir el botón «Autorizar los 4 campos del alumno» que permanecía activo y sin efecto.
   * PARÁMETROS: @param {string} studentId @param {number} [trimester] @param {Object} [evalDataOpt]
   * RESULTADO: @return {Object} Estado estructurado del botón conjunto y listas de campos.
   * DEPENDENCIAS: getStudentAuthorizationLockState, calculateStudentFullEvaluation, EVAL_FIELDS.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getStudentJointAuthorizationState(studentId, trimester = evalState.trimester, evalDataOpt = null) {
    const t = trimester;
    const lockState = getStudentAuthorizationLockState(studentId, t);
    const evalData = evalDataOpt || calculateStudentFullEvaluation(studentId, t);

    const authorizedFields = [];
    const pendingAuthFields = [];
    const incompleteFields = [];

    EVAL_FIELDS.forEach(field => {
      const sub = evalData.subjects[field];
      const hasWeightError = Boolean(!sub || sub.status === 'ERROR_PONDERACION' || sub.calcDetails?.tasks?.hasInvalidWeight);
      const isAuthValid = Boolean(sub && sub.isAuthorized && !sub.scaleReview?.requiresReview);

      if (isAuthValid) {
        authorizedFields.push(field);
      } else if (hasWeightError || !sub.canAuthorize || !sub.isComplete) {
        const pendNames = (sub?.pendingCriteria || []).map(p => `${p.nombre} (${p.weightPct}%)`).join(', ');
        incompleteFields.push({
          field,
          reason: hasWeightError ? 'ponderación inválida' : (pendNames || 'criterios obligatorios pendientes')
        });
      } else {
        pendingAuthFields.push(field);
      }
    });

    if (lockState.isLocked) {
      return {
        state: 'locked',
        label: lockState.isPublished ? '🔒 Evaluación publicada' : '🔒 Evaluación cerrada',
        title: `${lockState.label} institucionalmente. No se pueden modificar ni autorizar calificaciones.`,
        disabled: true,
        cssClass: 'btn eval-btn-auth-locked',
        reason: '',
        authorizedFields,
        pendingAuthFields,
        incompleteFields
      };
    }

    if (authorizedFields.length === EVAL_FIELDS.length) {
      return {
        state: 'all_authorized',
        label: '✓ Todos los campos autorizados',
        title: 'Los 4 campos formativos del alumno ya están autorizados.',
        disabled: true,
        cssClass: 'btn eval-btn-auth-done',
        reason: '',
        authorizedFields,
        pendingAuthFields,
        incompleteFields
      };
    }

    if (incompleteFields.length > 0) {
      const detailText = incompleteFields.map(item => `${item.field} (${item.reason})`).join('; ');
      const completePendingNote = pendingAuthFields.length > 0
        ? (pendingAuthFields.length === 1
          ? ' Puedes autorizar individualmente el campo completo pendiente.'
          : ` Puedes autorizar individualmente los ${pendingAuthFields.length} campos completos pendientes.`)
        : '';
      const reason = `No se puede realizar la autorización conjunta: faltan criterios obligatorios en ${detailText}.${completePendingNote}`;
      return {
        state: 'blocked_pending',
        label: `Autorización conjunta bloqueada (${incompleteFields.length} ${incompleteFields.length === 1 ? 'campo incompleto' : 'campos incompletos'})`,
        title: reason,
        disabled: true,
        cssClass: 'btn eval-btn-auth-blocked',
        reason,
        authorizedFields,
        pendingAuthFields,
        incompleteFields
      };
    }

    const pendingCount = pendingAuthFields.length;
    return {
      state: 'pending_auth',
      label: pendingCount === 1
        ? 'Autorizar campos pendientes (falta 1)'
        : `Autorizar campos pendientes (faltan ${pendingCount})`,
      title: `Autorizar ${pendingCount} de 4 campo(s) formativo(s) completo(s) pendiente(s) de autorización.`,
      disabled: false,
      cssClass: 'btn primary',
      reason: '',
      authorizedFields,
      pendingAuthFields,
      incompleteFields
    };
  }

  /**
   * TÍTULO: Actualización inmediata del botón de autorización conjunta en Captura Individual
   * NOMBRE TÉCNICO: updateStudentJointAuthorizeButtonUI
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Actualiza atributos data-id, etiqueta, clases visuales, estado disabled y nota de motivo
   *   del botón [data-action="eval-authorize-student"] sin modificar index.html ni recargar.
   * PARA QUÉ SIRVE:
   *   Reflejar instantáneamente cualquier autorización individual, conjunta, edición o cierre.
   * POR QUÉ SE CREÓ:
   *   El botón estático de index.html carecía de enlace data-id y actualización dinámica de estado.
   * PARÁMETROS: @param {string} studentId @param {number} [trimester] @param {Object} [evalDataOpt]
   * RESULTADO: @return {Object|null} Estado aplicado al botón.
   * DEPENDENCIAS: getStudentJointAuthorizationState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function updateStudentJointAuthorizeButtonUI(studentId, trimester = evalState.trimester, evalDataOpt = null) {
    const btn = document.querySelector('#evalTabCapturaIndividual [data-action="eval-authorize-student"]');
    if (!btn || !studentId) return null;

    const jointState = getStudentJointAuthorizationState(studentId, trimester, evalDataOpt);
    btn.dataset.id = String(studentId);
    btn.dataset.studentId = String(studentId);
    btn.dataset.authState = jointState.state;
    btn.className = jointState.cssClass;
    btn.textContent = jointState.label;
    btn.title = jointState.title;
    btn.disabled = Boolean(jointState.disabled);
    if (jointState.disabled) btn.setAttribute('aria-disabled', 'true');
    else btn.removeAttribute('aria-disabled');

    const bottomActions = btn.closest('.eval-ind-bottom-actions');
    if (bottomActions) {
      let reasonEl = document.getElementById('evalIndJointAuthReason');
      if (jointState.reason) {
        if (!reasonEl) {
          reasonEl = document.createElement('div');
          reasonEl.id = 'evalIndJointAuthReason';
          reasonEl.className = 'eval-joint-auth-reason';
          bottomActions.appendChild(reasonEl);
        }
        reasonEl.textContent = `⏳ ${jointState.reason}`;
        reasonEl.style.display = 'block';
      } else if (reasonEl) {
        reasonEl.textContent = '';
        reasonEl.style.display = 'none';
      }
    }

    return jointState;
  }

  /**
   * TÍTULO: Cálculo del estado del botón de autorización grupal
   * NOMBRE TÉCNICO: getGroupAuthorizationState
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Evalúa los alumnos visibles/del grupo para determinar el estado coherente del botón
   *   #evalBtnGrupalAuth respetando bloqueos, campos ya autorizados y criterios pendientes.
   * PARA QUÉ SIRVE:
   *   Garantizar consistencia entre la autorización grupal, la conjunta y la individual.
   * POR QUÉ SE CREÓ:
   *   El botón grupal mantenía una etiqueta fija sin indicar si todos los campos ya estaban autorizados.
   * PARÁMETROS: @param {Array} studentsList @param {number} [trimester]
   * RESULTADO: @return {Object} Estado estructurado del botón grupal.
   * DEPENDENCIAS: getStudentAuthorizationLockState, calculateStudentFullEvaluation, EVAL_FIELDS.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function getGroupAuthorizationState(studentsList, trimester = evalState.trimester) {
    const t = trimester;
    const list = Array.isArray(studentsList) ? studentsList : getStudentsList();
    if (!list.length) {
      return {
        state: 'empty',
        label: 'Sin alumnos visibles',
        title: 'No hay alumnos en la vista actual para autorizar.',
        disabled: true,
        cssClass: 'btn small eval-btn-auth-locked',
        readyPendingCount: 0,
        incompleteCount: 0,
        authorizedCount: 0,
        lockedStudentsCount: 0
      };
    }

    let lockedStudentsCount = 0;
    let publishedStudentsCount = 0;
    let authorizedCount = 0;
    let readyPendingCount = 0;
    let incompleteCount = 0;

    list.forEach(s => {
      const lockState = getStudentAuthorizationLockState(s.id, t);
      if (lockState.isLocked) {
        lockedStudentsCount++;
        if (lockState.isPublished) publishedStudentsCount++;
        return;
      }
      const evalData = calculateStudentFullEvaluation(s.id, t);
      EVAL_FIELDS.forEach(f => {
        const sub = evalData.subjects[f];
        const hasWeightError = Boolean(!sub || sub.status === 'ERROR_PONDERACION' || sub.calcDetails?.tasks?.hasInvalidWeight);
        if (sub && sub.isAuthorized && !sub.scaleReview?.requiresReview) {
          authorizedCount++;
        } else if (hasWeightError || !sub?.canAuthorize || !sub?.isComplete) {
          incompleteCount++;
        } else {
          readyPendingCount++;
        }
      });
    });

    if (lockedStudentsCount === list.length) {
      const allPub = publishedStudentsCount === list.length;
      return {
        state: 'locked',
        label: allPub ? '🔒 Evaluaciones publicadas' : '🔒 Evaluaciones cerradas',
        title: allPub ? 'Todas las evaluaciones visibles están publicadas y bloqueadas.' : 'Todas las evaluaciones visibles están cerradas y bloqueadas.',
        disabled: true,
        cssClass: 'btn small eval-btn-auth-locked',
        readyPendingCount,
        incompleteCount,
        authorizedCount,
        lockedStudentsCount
      };
    }

    if (readyPendingCount === 0 && incompleteCount === 0 && authorizedCount > 0) {
      return {
        state: 'all_authorized',
        label: '✓ Todos los campos autorizados',
        title: 'Todos los campos formativos editables ya se encuentran autorizados.',
        disabled: true,
        cssClass: 'btn small eval-btn-auth-done',
        readyPendingCount,
        incompleteCount,
        authorizedCount,
        lockedStudentsCount
      };
    }

    if (readyPendingCount > 0) {
      const skipNote = incompleteCount > 0
        ? ` (${incompleteCount} campo(s) con criterios obligatorios pendientes no se autorizarán hasta completarse).`
        : '';
      return {
        state: 'pending_auth',
        label: readyPendingCount === 1
          ? 'Autorizar campos pendientes (falta 1)'
          : `Autorizar campos pendientes (faltan ${readyPendingCount})`,
        title: `Autorizar ${readyPendingCount} campo(s) completo(s) pendiente(s) en el grupo.${skipNote}`,
        disabled: false,
        cssClass: 'btn small primary',
        readyPendingCount,
        incompleteCount,
        authorizedCount,
        lockedStudentsCount
      };
    }

    return {
      state: 'blocked_pending',
      label: `Faltan criterios obligatorios (${incompleteCount})`,
      title: `No hay campos completos pendientes por autorizar: ${incompleteCount} campo(s) tienen criterios obligatorios sin resolver.`,
      disabled: true,
      cssClass: 'btn small eval-btn-auth-blocked',
      readyPendingCount,
      incompleteCount,
      authorizedCount,
      lockedStudentsCount
    };
  }

  /**
   * TÍTULO: Actualización visual inmediata del botón de autorización grupal
   * NOMBRE TÉCNICO: updateGrupalAuthorizeButtonUI
   * FECHA DE CREACIÓN: 05/12/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Aplica al botón #evalBtnGrupalAuth el estado calculado por getGroupAuthorizationState.
   * PARÁMETROS: @param {Array} studentsList @param {number} [trimester]
   * RESULTADO: @return {Object|null} Estado aplicado.
   * DEPENDENCIAS: getGroupAuthorizationState.
   * HISTORIAL:
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Creación inicial.
   */
  function updateGrupalAuthorizeButtonUI(studentsList, trimester = evalState.trimester) {
    const btns = [
      document.getElementById('evalBtnGrupalAuth'),
      document.getElementById('evalBtnResumenAuthGroup')
    ].filter(Boolean);
    if (!btns.length) return null;
    const grpState = getGroupAuthorizationState(studentsList, trimester);
    btns.forEach(btn => {
      btn.dataset.authState = grpState.state;
      btn.className = grpState.cssClass;
      btn.textContent = grpState.label;
      btn.title = grpState.title;
      btn.disabled = Boolean(grpState.disabled);
      if (grpState.disabled) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
    });
    return grpState;
  }

  /**
   * TÍTULO: Autorización docente de calificación por campo formativo con validación de pendientes
   * NOMBRE TÉCNICO: authorizeSubject
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Verifica que el alumno no esté cerrado ni publicado, evita reautorizaciones innecesarias,
   *   valida que no existan criterios obligatorios pendientes ni errores de ponderación y aplica
   *   la conversión oficial 5–10 conservando la calificación exacta.
   *
   * PARÁMETROS: @param {string} studentId @param {string} subject @param {number} [trimester]
   * RESULTADO: @return {void}
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B): Bloqueo estricto cuando existan criterios
   *     obligatorios pendientes ('!sub.canAuthorize') o calificación candidata inferior a 5.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Botones de Autorización): Verificación de
   *     estado publicado/cerrado y prevención de reautorización innecesaria si ya está autorizada.
   */
  function authorizeSubject(studentId, subject, trimester = evalState.trimester) {
    const lockState = getStudentAuthorizationLockState(studentId, trimester);
    if (lockState.isLocked) {
      if (typeof toast === 'function') toast(`No se puede modificar: ${lockState.label.toLowerCase()} institucionalmente.`);
      return;
    }

    const evalData = calculateStudentFullEvaluation(studentId, trimester);
    const sub = evalData.subjects[subject];
    if (!sub) {
      if (typeof toast === 'function') toast('No se puede autorizar una materia sin calificación calculada.');
      return;
    }

    if (sub.isAuthorized && !sub.scaleReview?.requiresReview) {
      renderCapturaIndividual();
      renderCapturaGrupal();
      return;
    }

    if (sub.status === 'ERROR_PONDERACION' || sub.calcDetails?.tasks?.hasInvalidWeight) {
      if (typeof toast === 'function') toast('No es posible autorizar: existen ponderaciones personalizadas inválidas. Corríjalas antes de continuar.');
      return;
    }

    if (!sub.canAuthorize || !sub.isComplete) {
      const pendList = (sub.pendingCriteria || []).map(p => `${p.nombre} (${p.weightPct}%)`).join(', ');
      if (typeof toast === 'function') {
        toast(`No es posible autorizar ${subject}: faltan criterios obligatorios por resolver (${pendList || 'evaluación incompleta'}).`, true);
      }
      return;
    }

    const candidateExact = EvaluacionEngine.cleanExactNumber(
      sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade
    );
    const officialInt = EvaluacionEngine.convertExactToOfficialGrade(candidateExact);
    if (candidateExact === null || officialInt === null) {
      if (typeof toast === 'function') toast('No es posible autorizar: calificación fuera del rango 0 a 10.', true);
      return;
    }

    setStudentFieldData(studentId, subject, {
      isAuthorized: true,
      exactAuthorizedGrade: candidateExact,
      authorizedGrade: officialInt,
      officialGrade: officialInt,
      authorizedAt: new Date().toISOString(),
      needsReauthorization: false
    }, trimester);

    renderCapturaIndividual();
    renderCapturaGrupal();
    renderTrackingPanel();
    if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
    if (document.getElementById('evalGradeBreakdownModal')?.style.display === 'flex') {
      openGradeBreakdownModal(studentId, subject, trimester);
    }
    if (typeof toast === 'function') {
      toast(`${subject} autorizada: exacta ${EvaluacionEngine.formatGrade(candidateExact)} → oficial ${officialInt}.`);
    }
  }

  /**
   * TÍTULO: Autorización conjunta de los 4 campos formativos del alumno
   * NOMBRE TÉCNICO: authorizeStudent
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Autoriza los campos completos pendientes del alumno cuando los 4 campos están completos,
   *   impidiendo la autorización conjunta definitiva si existen criterios obligatorios pendientes
   *   y evitando reautorizaciones innecesarias cuando los 4 campos ya están autorizados.
   * PARÁMETROS: @param {string} studentId @param {number} [trimester]
   * RESULTADO: @return {void}
   * DEPENDENCIAS: getStudentJointAuthorizationState, calculateStudentFullEvaluation, setStudentFieldData.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Botones de Autorización): Bloqueo explícito
   *     de autorización conjunta ante criterios pendientes, sin impedir autorización individual, y
   *     prevención de reautorización innecesaria si los 4 campos ya están autorizados.
   */
  function authorizeStudent(studentId, trimester = evalState.trimester) {
    const evalData = calculateStudentFullEvaluation(studentId, trimester);
    const jointState = getStudentJointAuthorizationState(studentId, trimester, evalData);

    if (jointState.state === 'locked') {
      if (typeof toast === 'function') toast(jointState.title);
      return;
    }

    if (jointState.state === 'all_authorized') {
      updateStudentJointAuthorizeButtonUI(studentId, trimester, evalData);
      return;
    }

    if (jointState.state === 'blocked_pending') {
      updateStudentJointAuthorizeButtonUI(studentId, trimester, evalData);
      if (typeof toast === 'function') {
        toast(jointState.reason, true);
      }
      return;
    }

    let authCount = 0;
    jointState.pendingAuthFields.forEach(f => {
      const sub = evalData.subjects[f];
      if (!sub || !sub.canAuthorize || !sub.isComplete) return;
      const candidateExact = EvaluacionEngine.cleanExactNumber(
        sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade
      );
      const officialInt = EvaluacionEngine.convertExactToOfficialGrade(candidateExact);
      if (candidateExact === null || officialInt === null) return;
      setStudentFieldData(studentId, f, {
        isAuthorized: true,
        exactAuthorizedGrade: candidateExact,
        authorizedGrade: officialInt,
        officialGrade: officialInt,
        authorizedAt: new Date().toISOString(),
        needsReauthorization: false
      }, trimester);
      authCount++;
    });

    renderCapturaIndividual();
    renderCapturaGrupal();
    renderTrackingPanel();
    if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
    if (typeof toast === 'function') {
      toast(authCount === 4
        ? '✓ Los 4 campos formativos del alumno quedaron autorizados (exacta conservada y oficial entera 5–10).'
        : `✓ ${authCount} campo(s) pendiente(s) autorizado(s). Los 4 campos del alumno están ahora autorizados.`);
    }
  }

  /**
   * TÍTULO: Autorización grupal de campos completos pendientes
   * NOMBRE TÉCNICO: authorizeGroup
   * FECHA DE CREACIÓN: 27/11/2026
   * FECHA DE ÚLTIMA MODIFICACIÓN: 05/12/2026
   *
   * QUÉ HACE:
   *   Autoriza a nivel grupal únicamente los campos completos pendientes de alumnos no cerrados
   *   ni publicados, omitiendo campos ya autorizados válidos y campos con criterios pendientes.
   * PARÁMETROS: @param {number} [trimester]
   * RESULTADO: @return {void}
   * DEPENDENCIAS: getStudentAuthorizationLockState, calculateStudentFullEvaluation, setStudentFieldData.
   * HISTORIAL:
   *   - 27/11/2026: Creación inicial.
   *   - 05/12/2026 (Modificación funcional — Etapa 7B Botones de Autorización): Consistencia con
   *     estados publicado/cerrado, prevención de escrituras vacías y actualización inmediata del botón.
   */
  function authorizeGroup(trimester = evalState.trimester) {
    const students = getStudentsList();
    const grpState = getGroupAuthorizationState(students, trimester);

    if (grpState.state === 'locked' || grpState.state === 'all_authorized' || grpState.state === 'blocked_pending' || grpState.state === 'empty') {
      updateGrupalAuthorizeButtonUI(students, trimester);
      if (typeof toast === 'function') {
        toast(grpState.title, grpState.state === 'blocked_pending');
      }
      return;
    }

    let totalAuth = 0;
    let skippedClosed = 0;
    let skippedIncomplete = 0;

    students.forEach(s => {
      const lockState = getStudentAuthorizationLockState(s.id, trimester);
      if (lockState.isLocked) {
        skippedClosed++;
        return;
      }

      const evalData = calculateStudentFullEvaluation(s.id, trimester);
      EVAL_FIELDS.forEach(f => {
        const sub = evalData.subjects[f];
        if (!sub || (sub.isAuthorized && !sub.scaleReview?.requiresReview)) return;
        if (sub.status === 'ERROR_PONDERACION' || sub.calcDetails?.tasks?.hasInvalidWeight) {
          skippedIncomplete++;
          return;
        }
        if (!sub.canAuthorize || !sub.isComplete) {
          skippedIncomplete++;
          return;
        }
        const candidateExact = EvaluacionEngine.cleanExactNumber(
          sub.isAdjusted ? sub.manualAdjustment.adjustedGrade : sub.calculatedGrade
        );
        const officialInt = EvaluacionEngine.convertExactToOfficialGrade(candidateExact);
        if (candidateExact === null || officialInt === null) {
          skippedIncomplete++;
          return;
        }
        setStudentFieldData(s.id, f, {
          isAuthorized: true,
          exactAuthorizedGrade: candidateExact,
          authorizedGrade: officialInt,
          officialGrade: officialInt,
          authorizedAt: new Date().toISOString(),
          needsReauthorization: false
        }, trimester);
        totalAuth++;
      });
    });

    renderCapturaGrupal();
    renderCapturaIndividual();
    renderTrackingPanel();
    if (evalState.activeTab === 'resumen-general') renderResumenGeneralTab();
    let msg = `${totalAuth} calificación(es) de campos formativos autorizada(s) a nivel grupal.`;
    if (skippedIncomplete > 0) msg += ` (${skippedIncomplete} omitida(s) por criterios obligatorios pendientes)`;
    if (skippedClosed > 0) msg += ` (${skippedClosed} alumno(s) cerrados/publicados omitidos)`;
    if (typeof toast === 'function') {
      toast(msg);
    }
  }
  window.actions = window.actions || {};
  Object.assign(window.actions, {
    'eval-select-trimester': btn => {
      const t = Number(btn?.dataset?.trimester || 1);
      selectEvalTrimester(t);
    },
    'eval-switch-tab': btn => {
      const tab = btn?.dataset?.tab;
      if (tab) switchEvalTab(tab);
    },
    'eval-refresh': () => {
      if (typeof toast === 'function') toast('Actualizando datos académicos desde Google Sheets…');
      // 01/01/2027 · Etapa K (§8) · Invalidar también asistencia en RAM ante recarga manual (cambios en otro dispositivo).
      evalState.attendanceMonthlyCache = {};
      evalState.attendanceLoadState = { 1: 'idle', 2: 'idle', 3: 'idle' };
      window.PortafolioRamCache?.invalidateMany?.(['attendanceDay', 'attendanceMonth', 'attendanceMonthReadOnly']);
      ensureAcademicSourcesLoaded(true);
      invalidateEvaluationHistory(evalState.trimester);
      hydrateTrimesterBundleFromServer(evalState.trimester, { force: true });
    },
    'eval-save-draft': () => {
      saveConfigDraft();
    },
    'eval-open-student': btn => {
      const studentId = btn?.dataset?.id;
      if (studentId) {
        evalState.indStudentId = studentId;
        switchEvalTab('captura-individual');
      }
    },
    'open-evaluaciones-trimestrales': () => {
      if (typeof showView === 'function') {
        showView('evaluaciones-trimestrales');
      }
    },
    'eval-toggle-crit': btn => {
      const crit = btn?.dataset?.crit;
      if (crit) toggleCriteria(crit);
    },
    'eval-copy-criteria-to-all': () => copyCriteriaToAll(),
    'eval-restore-default-criteria': () => restoreDefaultCriteria(),
    'eval-restore-saved-config': () => restoreSavedConfig(),
    'eval-save-config-draft': () => saveConfigDraft(),
    'eval-save-config': () => saveConfig(),

    // Acciones de Selección de Actividades (Etapa 3)
    'eval-toggle-activity': inputOrBtn => {
      const actId = inputOrBtn?.dataset?.id;
      if (actId) toggleActivitySelection(actId);
    },
    'eval-toggle-all-visible': input => {
      toggleAllVisibleActivities(Boolean(input?.checked));
    },
    'eval-select-all-visible': () => {
      toggleAllVisibleActivities(true);
      if (typeof toast === 'function') toast('Actividades visibles seleccionadas.');
    },
    'eval-deselect-all-visible': () => {
      toggleAllVisibleActivities(false);
      if (typeof toast === 'function') toast('Actividades visibles excluidas.');
    },
    'eval-set-weight-mode': btn => {
      const mode = btn?.dataset?.mode;
      if (mode) setActivityWeightMode(mode);
    },
    'eval-reset-activity-weights': () => resetActivityWeights(),
    'eval-save-activities-draft': () => saveActivityDraft(),
    'eval-save-activities-selection': () => saveActivitySelection(),
    'eval-restore-saved-activities': () => restoreSavedActivities(),

    // Acciones de Cálculo Preliminar (Etapa 4)
    'eval-recalculate': () => {
      renderCalculoPreliminar();
      if (typeof toast === 'function') toast('Calificaciones recalculadas con registros y configuraciones vigentes.');
    },
    'eval-select-calc-field': btn => {
      const field = btn?.dataset?.field;
      if (field) {
        evalState.selectedSubject = field;
        const sel = document.getElementById('evalCalcSubjectSelect');
        if (sel) sel.value = field;
        renderCalculoPreliminar();
      }
    },
    'eval-save-manual-adjustment': () => {
      saveManualAdjustmentFromUI();
    },
    'eval-reset-manual-adjustment': () => {
      resetManualAdjustmentFromUI();
    },

    // Acciones de Captura Grupal e Individual (Etapa 5)
    'eval-set-grupal-subview': btn => {
      const sub = btn?.dataset?.subview;
      if (sub === 'resumen') {
        switchEvalTab('resumen-general');
        return;
      }
      if (sub && sub !== evalState.grupalSubview) {
        const curSub = evalState.grupalSubview || 'criterios';
        if (evalState.sectionDirty?.[curSub] && btn?.dataset?.forceSwitch !== '1') {
          const labels = { criterios: 'Calificaciones por campo', desempeno: 'Desempeño integral', mensajes: 'Mensajes familiares' };
          openSectionConfirmModal({
            title: 'Cambios sin guardar',
            message: `Tienes cambios sin guardar en ${labels[curSub] || 'esta sección'}. ¿Deseas guardar tu avance local antes de cambiar de sección?`,
            primaryLabel: 'Guardar cambios y continuar',
            altLabel: 'Continuar sin guardar',
            secondaryLabel: 'Permanecer aquí',
            onPrimary: () => {
              saveActiveGrupalSectionChanges(curSub);
              evalState.grupalSubview = sub;
              renderCapturaGrupal();
            },
            onAlt: () => {
              evalState.grupalSubview = sub;
              renderCapturaGrupal();
            }
          });
          return;
        }
        evalState.grupalSubview = sub;
        renderCapturaGrupal();
      }
    },
    'eval-save-section-changes': () => {
      if (evalState.activeTab === 'captura-individual') {
        const subMap = { academicas: 'criterios', desempeno: 'desempeno', mensaje: 'mensajes' };
        saveActiveGrupalSectionChanges(subMap[evalState.indSubtab] || 'criterios');
        renderCapturaIndividual();
        return;
      }
      saveActiveGrupalSectionChanges();
    },
    'eval-discard-section-changes': () => {
      if (evalState.activeTab === 'captura-individual') {
        const subMap = { academicas: 'criterios', desempeno: 'desempeno', mensaje: 'mensajes' };
        discardActiveGrupalSectionChanges(subMap[evalState.indSubtab] || 'criterios');
        return;
      }
      discardActiveGrupalSectionChanges();
    },
    'eval-jump-to-pending': btn => {
      const targetSub = btn?.dataset?.targetSubview || 'criterios';
      const sId = btn?.dataset?.studentId || null;
      const subj = btn?.dataset?.subject || null;
      const captureMode = resolveAdaptiveCaptureMode();

      if (captureMode === 'captura-individual') {
        if (sId) evalState.indStudentId = sId;
        if (subj) evalState.indFieldFilter = subj;
        const mapSub = { criterios: 'academicas', desempeno: 'desempeno', mensajes: 'mensaje' };
        evalState.indSubtab = mapSub[targetSub] || 'academicas';
        switchEvalTab('captura-individual');
        return;
      }

      if (subj) {
        evalState.grupalSubject = subj;
        const subjSel = document.getElementById('evalGrupalSubjectSelect');
        if (subjSel) subjSel.value = subj;
      }
      evalState.grupalMode = 'all';
      evalState.grupalStatusFilter = 'all';
      evalState.grupalSearch = '';
      const mSel = document.getElementById('evalGrupalModeSelect');
      const stSel = document.getElementById('evalGrupalStatusFilter');
      const qInp = document.getElementById('evalGrupalSearch');
      if (mSel) mSel.value = 'all';
      if (stSel) stSel.value = 'all';
      if (qInp) qInp.value = '';
      evalState.pendingFocusStudentId = sId;
      evalState.grupalSubview = targetSub;
      switchEvalTab('captura-grupal');
    },
    'eval-open-grade-breakdown': btn => {
      const sId = btn?.dataset?.studentId || btn?.dataset?.id || evalState.indStudentId;
      const subj = btn?.dataset?.subject || btn?.dataset?.field || evalState.grupalSubject || 'Lenguajes';
      if (sId) openGradeBreakdownModal(sId, subj, evalState.trimester);
    },
    'eval-group-delivery-notice': () => openGroupDeliveryStageNotice(),
    'eval-clear-resumen-filters': () => {
      evalState.resumenSearch = '';
      evalState.resumenStatusFilter = 'all';
      renderResumenGeneralTab();
    },
    'eval-grupal-desemp-toggle': btn => {
      const sId = btn?.dataset?.studentId;
      const ind = btn?.dataset?.ind;
      const lvl = btn?.dataset?.level;
      if (!sId || !ind || !lvl) return;
      const lockState = getStudentAuthorizationLockState(sId, evalState.trimester);
      if (lockState.isLocked) return;
      const curDes = DesempenoEngine.getStudentEvaluation(sId, evalState.trimester);
      const nextVal = (curDes.ratings[ind] === lvl) ? null : lvl;
      DesempenoEngine.setIndicatorRating(sId, ind, nextVal, evalState.trimester);
      const td = btn.closest('td.eval-desemp-cell');
      if (td) {
        td.querySelectorAll('.eval-ind-lvl-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.level === nextVal);
        });
        const table = td.closest('table');
        highlightMatrixCell(table, parseInt(td.dataset.rowIdx, 10), parseInt(td.dataset.colIdx, 10));
      }
      const tr = btn.closest('tr');
      const progCell = tr?.querySelector('[data-role="desemp-progress-cell"]');
      if (progCell) {
        const updated = DesempenoEngine.getStudentEvaluation(sId, evalState.trimester);
        progCell.innerHTML = `<span class="eval-status-pill ${updated.isComplete ? 'status-completed' : 'status-pending'}" style="font-size: 11px;">${updated.isComplete ? '✓ ' : ''}${updated.completedCount}/23</span>`;
      }
    },
    'eval-msg-slot-bank-pick': btn => {
      const sId = btn?.dataset?.studentId;
      const slot = Number(btn?.dataset?.slot || 0);
      if (!sId) return;
      evalState.pendingBankTarget = { studentId: String(sId), slotIdx: slot };
      openMessageBankModal();
    },
    'eval-open-paste-modal': () => openPasteModal(),
    'eval-close-paste-modal': () => closePasteModal(),
    'eval-preview-paste': () => previewPaste(),
    'eval-apply-paste': () => applyPaste(),
    'eval-authorize-group': () => authorizeGroup(),
    'eval-save-captura-draft': () => {
      saveCapturaStore();
      if (typeof toast === 'function') toast('Borrador de calificaciones guardado localmente.');
    },
    'eval-restore-captura': () => {
      evalState.capturaStore = loadCapturaStore();
      evalState.hasUnsavedCaptura = false;
      const b = document.getElementById('evalCapturaUnsavedNotice');
      if (b) b.style.display = 'none';
      renderCapturaGrupal();
      renderCapturaIndividual();
      if (typeof toast === 'function') toast('Datos de captura restaurados desde el almacenamiento local.');
    },
    'eval-ind-prev-student': () => {
      const students = getStudentsList();
      if (!students || !students.length) return;
      const curIdx = students.findIndex(s => String(s.id) === String(evalState.indStudentId));
      const nextIdx = curIdx > 0 ? curIdx - 1 : students.length - 1;
      evalState.indStudentId = students[nextIdx].id;
      renderCapturaIndividual();
    },
    'eval-ind-next-student': () => {
      const students = getStudentsList();
      if (!students || !students.length) return;
      const curIdx = students.findIndex(s => String(s.id) === String(evalState.indStudentId));
      const nextIdx = (curIdx >= 0 && curIdx < students.length - 1) ? curIdx + 1 : 0;
      evalState.indStudentId = students[nextIdx].id;
      renderCapturaIndividual();
    },
    'eval-ind-next-pending': () => {
      const students = getStudentsList();
      if (!students || !students.length) return;
      const curIdx = students.findIndex(s => String(s.id) === String(evalState.indStudentId));
      let pendingFound = null;
      for (let i = 1; i <= students.length; i++) {
        const idx = (curIdx + i) % students.length;
        const s = students[idx];
        const ev = calculateStudentFullEvaluation(s.id, evalState.trimester);
        if (ev.status === 'incompleta' || !ev.isComplete) {
          pendingFound = s.id;
          break;
        }
      }
      if (pendingFound) {
        evalState.indStudentId = pendingFound;
        renderCapturaIndividual();
      } else {
        if (typeof toast === 'function') toast('Todos los alumnos tienen sus 4 campos formativos evaluados.');
      }
    },
    'eval-ind-switch-subtab': btn => {
      const sub = btn?.dataset?.subtab;
      if (sub) {
        evalState.indSubtab = sub;
        applyIndividualSubtabVisibility(sub);
        renderCapturaIndividual();
      }
    },
    'eval-authorize-subject': btn => {
      const sId = btn?.dataset?.id || btn?.dataset?.studentId;
      const subj = btn?.dataset?.subject || btn?.dataset?.field;
      if (sId && subj) authorizeSubject(sId, subj);
    },
    'eval-authorize-student': btn => {
      const sId = btn?.dataset?.id || btn?.dataset?.studentId || evalState.indStudentId;
      if (sId) authorizeStudent(sId);
    },
    'eval-open-individual': btn => {
      const sId = btn?.dataset?.id || btn?.dataset?.studentId;
      if (sId) evalState.indStudentId = sId;
      switchEvalTab('captura-individual');
    },
    'eval-toggle-grupal-breakdown': btn => {
      const sId = btn?.dataset?.studentId || btn?.dataset?.id;
      if (!sId) return;
      evalState.grupalExpandedStudentId = (String(evalState.grupalExpandedStudentId || '') === String(sId)) ? null : String(sId);
      renderCapturaGrupal();
    },
    'eval-toggle-honor-roll': () => {
      evalState.honorRollCollapsed = !evalState.honorRollCollapsed;
      renderTrackingPanel();
    },
    'eval-toggle-honor-precision': () => {
      evalState.honorRollHighPrecision = !evalState.honorRollHighPrecision;
      renderTrackingPanel();
    },
    'eval-toggle-resumen-precision': () => {
      evalState.resumenHighPrecision = !evalState.resumenHighPrecision;
      renderResumenGeneralTab();
    },
    'eval-toggle-expanded-mode': () => {
      toggleEvalExpandedMode();
    },
    'eval-open-print-modal': () => openPrintListModal(),
    'eval-close-print-modal': () => closePrintListModal(),
    'eval-execute-print-list': () => executePrintList(),
    'eval-open-apply-group-mode-modal': () => openApplyGroupModeModal(),
    'eval-close-apply-group-mode-modal': () => closeApplyGroupModeModal(),
    'eval-confirm-apply-group-mode': () => confirmApplyGroupMode(),
    'eval-clear-grupal-filters': () => {
      evalState.grupalMode = 'all';
      evalState.grupalStatusFilter = 'all';
      evalState.grupalSearch = '';
      const mSel = document.getElementById('evalGrupalModeSelect');
      const sSel = document.getElementById('evalGrupalStatusFilter');
      const qInp = document.getElementById('evalGrupalSearch');
      if (mSel) mSel.value = 'all';
      if (sSel) sSel.value = 'all';
      if (qInp) qInp.value = '';
      renderCapturaGrupal();
    },
    'eval-grupal-rubric-reset': btn => {
      const sId = btn?.dataset?.studentId;
      const f = btn?.dataset?.field;
      const crit = btn?.dataset?.criterion;
      if (!sId || !f || !crit) return;
      const res = applyGrupalRubricValue(sId, f, crit, null, evalState.trimester);
      if (res.ok) {
        renderCapturaGrupal();
        if (String(evalState.indStudentId || '') === String(sId)) renderCapturaIndividual();
        renderTrackingPanel();
        if (typeof toast === 'function') toast('Valor restablecido al registro académico original.');
      } else if (typeof toast === 'function') {
        toast(res.error, true);
      }
    },
    'eval-ind-rubric-reset': btn => {
      const sId = btn?.dataset?.studentId;
      const f = btn?.dataset?.field;
      const crit = btn?.dataset?.criterion;
      if (!sId || !f || !crit) return;
      const existing = getStudentFieldData(sId, f, evalState.trimester);
      const nextRubrics = Object.assign({}, existing.manualRubrics || {});
      delete nextRubrics[crit];
      applyGradeEditWithReauthCheck(sId, f, { manualRubrics: nextRubrics }, evalState.trimester);
      renderCapturaIndividual();
      renderCapturaGrupal();
      renderTrackingPanel();
    },

    // Acciones de Desempeño Integral y Mensajes (Etapa 6)
    'eval-ind-set-general-level': btn => {
      const lvl = btn?.dataset?.level;
      const onlyPending = Boolean(document.getElementById('evalIndOnlyPendingGeneralCheck')?.checked);
      if (lvl && evalState.indStudentId) {
        DesempenoEngine.setGeneralRating(evalState.indStudentId, lvl, onlyPending, evalState.trimester);
        renderDesempenoIndividual(getStudentsList().find(s => s.id === evalState.indStudentId), evalState.trimester);
        if (typeof toast === 'function') toast(`Nivel ${lvl} asignado a los indicadores.`);
      }
    },
    'eval-ind-set-cat-level': btn => {
      const cat = btn?.dataset?.cat;
      const lvl = btn?.dataset?.level;
      if (cat && lvl && evalState.indStudentId) {
        DesempenoEngine.setCategoryRating(evalState.indStudentId, cat, lvl, false, evalState.trimester);
        renderDesempenoIndividual(getStudentsList().find(s => s.id === evalState.indStudentId), evalState.trimester);
        if (typeof toast === 'function') toast(`Nivel ${lvl} asignado a la categoría.`);
      }
    },
    'eval-ind-set-indicator-level': btn => {
      const sId = btn?.dataset?.studentId || evalState.indStudentId;
      const ind = btn?.dataset?.ind;
      const lvl = btn?.dataset?.level;
      if (sId && ind) {
        const ratingVal = lvl === 'none' ? null : lvl;
        DesempenoEngine.setIndicatorRating(sId, ind, ratingVal, evalState.trimester);
        if (evalState.activeTab === 'captura-grupal') {
          renderCapturaGrupal();
        } else {
          renderDesempenoIndividual(getStudentsList().find(s => s.id === sId), evalState.trimester);
        }
      }
    },
    'eval-ind-desempeno-undo': () => {
      const undone = DesempenoEngine.undoLastOperation(evalState.indStudentId, evalState.trimester);
      if (undone) {
        renderDesempenoIndividual(getStudentsList().find(s => s.id === evalState.indStudentId), evalState.trimester);
        if (typeof toast === 'function') toast('Última valoración masiva deshecha con éxito.');
      }
    },
    'eval-open-copy-trimester-modal': () => openCopyTrimesterModal(),
    'eval-close-copy-trimester-modal': () => closeCopyTrimesterModal(),
    'eval-confirm-copy-trimester': () => confirmCopyTrimester(),
    'eval-save-desempeno-draft': () => {
      saveDesempenoStore();
      if (typeof toast === 'function') toast('Borrador de desempeño integral guardado localmente.');
    },
    'eval-open-message-bank-modal': () => openMessageBankModal(),
    'eval-close-message-bank-modal': () => closeMessageBankModal(),
    'eval-insert-banco-recommendation': btn => {
      const recId = btn?.dataset?.recId;
      const rec = DesempenoEngine.getBancoMensajes().find(r => r.id === recId);
      if (!rec) return;
      if (evalState.pendingBankTarget && evalState.pendingBankTarget.studentId) {
        const { studentId, slotIdx } = evalState.pendingBankTarget;
        evalState.pendingBankTarget = null;
        DesempenoEngine.setStudentMessageSlot(studentId, slotIdx, rec.text, evalState.trimester, rec.id);
        closeMessageBankModal();
        if (evalState.activeTab === 'captura-grupal') renderCapturaGrupal();
        if (evalState.activeTab === 'captura-individual') {
          renderMensajeIndividual(getStudentsList().find(s => String(s.id) === String(studentId)), evalState.trimester);
        }
        if (typeof toast === 'function') toast(`Recomendación insertada en Mensaje ${slotIdx + 1}.`);
        return;
      }
      if (evalState.indStudentId) {
        DesempenoEngine.setStudentMessage(evalState.indStudentId, rec.text, evalState.trimester, rec.id);
        closeMessageBankModal();
        renderMensajeIndividual(getStudentsList().find(s => s.id === evalState.indStudentId), evalState.trimester);
        if (typeof toast === 'function') toast('Recomendación insertada en la evaluación del alumno.');
      }
    },
    'eval-add-banco-recommendation': () => {
      const cat = document.getElementById('evalNewRecCategory')?.value || 'general';
      const lvl = document.getElementById('evalNewRecLevel')?.value || 'E';
      const txt = (document.getElementById('evalNewRecText')?.value || '').trim();
      if (!txt) {
        if (typeof toast === 'function') toast('Escribe el texto de la recomendación antes de guardar.');
        return;
      }
      DesempenoEngine.addBancoMessage({ category: cat, level: lvl, text: txt });
      const txtInput = document.getElementById('evalNewRecText');
      if (txtInput) txtInput.value = '';
      renderBancoMensajesModal();
      if (typeof toast === 'function') toast('Nueva recomendación agregada al banco con éxito.');
    },
    'eval-save-student-message': () => {
      saveMensajesStore();
      if (typeof toast === 'function') toast('Mensaje familiar guardado localmente.');
    },
    'eval-clear-student-message': () => {
      if (evalState.indStudentId) {
        DesempenoEngine.setStudentMessageSlot(evalState.indStudentId, 0, '', evalState.trimester);
        DesempenoEngine.setStudentMessageSlot(evalState.indStudentId, 1, '', evalState.trimester);
        DesempenoEngine.setStudentMessageSlot(evalState.indStudentId, 2, '', evalState.trimester);
        renderMensajeIndividual(getStudentsList().find(s => String(s.id) === String(evalState.indStudentId)), evalState.trimester);
      }
    },
    'eval-ind-execute-jump': () => {
      const jumpType = document.getElementById('evalIndJumpSelect')?.value || 'pending-all';
      const students = getStudentsList();
      if (!students || !students.length) return;
      const curIdx = students.findIndex(s => String(s.id) === String(evalState.indStudentId));
      let foundId = null;

      for (let i = 1; i <= students.length; i++) {
        const idx = (curIdx + i) % students.length;
        const s = students[idx];
        if (jumpType === 'pending-all') {
          const st = DesempenoEngine.getStudentOverallStatus(s.id, evalState.trimester);
          if (!st.isReadyToClose) { foundId = s.id; break; }
        } else if (jumpType === 'pending-grades') {
          const ev = calculateStudentFullEvaluation(s.id, evalState.trimester);
          if (!ev.isAllAuthorized) { foundId = s.id; break; }
        } else if (jumpType === 'pending-desempeno') {
          const des = DesempenoEngine.getStudentEvaluation(s.id, evalState.trimester);
          if (!des.isComplete) { foundId = s.id; break; }
        } else if (jumpType === 'pending-message') {
          const msg = DesempenoEngine.getStudentMessage(s.id, evalState.trimester);
          if (!msg.isValid) { foundId = s.id; break; }
        }
      }

      if (foundId) {
        evalState.indStudentId = foundId;
        renderCapturaIndividual();
      } else {
        if (typeof toast === 'function') toast('No hay más alumnos pendientes con el criterio seleccionado.');
      }
    },
    'eval-open-mass-desempeno-modal': () => {
      const cat = evalState.desempenoCategoryFilter;
      const ind = evalState.desempenoIndicatorFilter;
      const lvl = (evalState.desempenoLevelFilter !== 'all' && evalState.desempenoLevelFilter !== 'pending') 
        ? evalState.desempenoLevelFilter 
        : 'E';
      const students = getStudentsList();

      if (ind !== 'all') {
        DesempenoEngine.setGroupIndicatorRating(students.map(s => s.id), ind, lvl, evalState.trimester);
        if (typeof toast === 'function') toast(`Nivel ${lvl} asignado al grupo para el indicador.`);
      } else {
        students.forEach(s => {
          if (cat === 'all') DesempenoEngine.setGeneralRating(s.id, lvl, false, evalState.trimester);
          else DesempenoEngine.setCategoryRating(s.id, cat, lvl, false, evalState.trimester);
        });
        if (typeof toast === 'function') toast(`Nivel ${lvl} asignado masivamente a los alumnos.`);
      }
      renderCapturaGrupal();
    },
    'eval-close-confirm-modal': () => {
      const m = document.getElementById('evalConfirmModal');
      if (m) {
        m.style.display = 'none';
        m.classList.add('hidden-control');
      }
    },
    'eval-sync-now': () => {
      EvalSyncEngine.syncTrimesterBatch(evalState.trimester);
    },
    'eval-open-draft-migration-modal': () => {
      EvalSyncEngine.openDraftMigrationModal();
    },
    'eval-close-draft-migration-modal': () => {
      EvalSyncEngine.closeDraftMigrationModal();
    },
    'eval-execute-draft-migration': () => {
      EvalSyncEngine.executeDraftMigration();
    },
    'eval-approve-banco-rec': btn => {
      const recId = btn?.dataset?.recId;
      if (recId) {
        DesempenoEngine.approveBancoMessage(recId);
        renderBancoMensajesModal();
        if (typeof toast === 'function') toast('Propuesta aprobada como recomendación docente.');
      }
    },
    'eval-toggle-banco-rec': btn => {
      const recId = btn?.dataset?.recId;
      if (recId) {
        DesempenoEngine.toggleBancoMessageActive(recId);
        renderBancoMensajesModal();
      }
    },
    'eval-confirm-review-desempeno': () => {
      if (evalState.indStudentId) {
        DesempenoEngine.confirmReview(evalState.indStudentId, evalState.trimester);
        const s = getStudentsList().find(stu => stu.id === evalState.indStudentId);
        renderDesempenoIndividual(s, evalState.trimester);
        if (typeof toast === 'function') toast('Valoraciones revisadas y confirmadas correctamente.');
      }
    },

    // Acciones de Cierre Trimestral, Publicación Grupal y Auditoría (Etapa 7B y 7C)
    'eval-open-group-close-modal': () => openGroupCloseModal(),
    'eval-close-group-close-modal': () => closeGroupCloseModal(),
    'eval-open-group-publish-modal': () => openGroupPublishModal(),
    'eval-close-group-publish-modal': () => closeGroupPublishModal(),
    'eval-confirm-group-publish': async () => {
      const motivo = document.getElementById('evalGroupPublishMotivoInput')?.value || '';
      closeGroupPublishModal();
      await EvalClosureEngine.publishGroup(motivo, evalState.trimester);
    },
    'eval-tab-group-close-mode': btn => {
      const mode = btn?.dataset?.mode;
      if (mode) {
        evalState.groupCloseMode = mode;
        renderGroupCloseModalContent();
      }
    },
    'eval-execute-group-close': () => {
      // Cierre exclusivamente grupal (trimestre_completo); jamás cierre parcial desde UI
      closeGroupCloseModal();
      EvalClosureEngine.executeGroupClose('trimestre_completo');
    },
    'eval-open-student-requirements': btn => {
      const studentId = btn?.dataset?.studentId;
      if (studentId) openStudentRequirementsModal(studentId);
    },
    'eval-close-student-requirements': () => closeStudentRequirementsModal(),
    'eval-close-individual-student': btn => {
      const studentId = btn?.dataset?.studentId || evalState.indStudentId;
      if (studentId) EvalClosureEngine.closeIndividual(studentId);
    },
    'eval-open-reopen-modal': btn => {
      const studentId = btn?.dataset?.studentId || evalState.indStudentId;
      if (studentId) openReopenModal(studentId);
    },
    'eval-close-reopen-modal': () => closeReopenModal(),
    'eval-confirm-reopen': () => {
      const studentId = evalState.selectedClosureStudentId || evalState.indStudentId;
      const motivo = document.getElementById('evalReopenMotivoInput')?.value || '';
      closeReopenModal();
      EvalClosureEngine.reopenIndividual(studentId, motivo);
    },
    'eval-view-student-history': btn => {
      const studentId = btn?.dataset?.studentId || evalState.indStudentId;
      if (studentId) openHistoryModal(studentId);
    },
    'eval-view-trimester-history': () => {
      openHistoryModal(null, evalState.trimester);
    },
    'eval-close-history-modal': () => closeHistoryModal(),
    'eval-open-pending-modal': () => {
      evalState.groupCloseMode = 'pendientes';
      openGroupCloseModal();
    }
  });

  // Exportar funciones globales de la vista
  EvaluacionEngine.calculateStudentFullEvaluation = calculateStudentFullEvaluation;
  window.EvaluacionEngine = EvaluacionEngine;
  window.DesempenoEngine = DesempenoEngine;
  window.HonorRollEngine = HonorRollEngine;
  window.EvalSyncEngine = EvalSyncEngine;
  window.EvalClosureEngine = EvalClosureEngine;
  window.hydrateTrimesterBundleFromServer = hydrateTrimesterBundleFromServer;
  window.refreshTrimesterBundleFromServer = (trimester = evalState.trimester) => hydrateTrimesterBundleFromServer(trimester, { force: true });
  window.invalidateTrimesterBundleCache = invalidateTrimesterBundleCache;
  window.getTrimesterBundleCacheState = getTrimesterBundleCacheState;
  window.invalidateEvaluationHistory = invalidateEvaluationHistory;
  window.getEvaluationHistoryState = getEvaluationHistoryState;
  window.fetchEvaluationHistory = (studentId = null, trimester = evalState.trimester, options = {}) => EvalClosureEngine.fetchHistory(studentId, trimester, options);
  window.getStudentClosureStatus = getStudentClosureStatus;
  window.initEvaluacionesTrimestrales = initEvaluacionesTrimestrales;
  window.selectEvalTrimester = selectEvalTrimester;
  window.switchEvalTab = switchEvalTab;
  window.renderCalculoPreliminar = renderCalculoPreliminar;
  window.renderCapturaGrupal = renderCapturaGrupal;
  window.renderCapturaIndividual = renderCapturaIndividual;
  window.renderDesempenoIndividual = renderDesempenoIndividual;
  window.renderMensajeIndividual = renderMensajeIndividual;
  window.renderResumenIndividual = renderResumenIndividual;
  window.renderBancoMensajesModal = renderBancoMensajesModal;
  window.openMessageBankModal = openMessageBankModal;
  window.closeMessageBankModal = closeMessageBankModal;
  window.openCopyTrimesterModal = openCopyTrimesterModal;
  window.closeCopyTrimesterModal = closeCopyTrimesterModal;
  window.confirmCopyTrimester = confirmCopyTrimester;
  window.openPasteModal = openPasteModal;
  window.closePasteModal = closePasteModal;
  window.previewPaste = previewPaste;
  window.applyPaste = applyPaste;
  window.authorizeSubject = authorizeSubject;
  window.authorizeStudent = authorizeStudent;
  window.authorizeGroup = authorizeGroup;
  window.getStudentJointAuthorizationState = getStudentJointAuthorizationState;
  window.getGroupAuthorizationState = getGroupAuthorizationState;
  window.openPrintListModal = openPrintListModal;
  window.closePrintListModal = closePrintListModal;
  window.renderPrintSheetHtml = renderPrintSheetHtml;
  window.toggleEvalExpandedMode = toggleEvalExpandedMode;
  window.evaluateGroupModeChangeImpact = evaluateGroupModeChangeImpact;
  window.openApplyGroupModeModal = openApplyGroupModeModal;
  window.closeApplyGroupModeModal = closeApplyGroupModeModal;
  window.confirmApplyGroupMode = confirmApplyGroupMode;
  window.saveActiveGrupalSectionChanges = saveActiveGrupalSectionChanges;
  window.discardActiveGrupalSectionChanges = discardActiveGrupalSectionChanges;
  window.resolveAdaptiveCaptureMode = resolveAdaptiveCaptureMode;
  window.handleResponsiveCaptureAdaptation = handleResponsiveCaptureAdaptation;
  window.evaluateStudentReportReadiness = evaluateStudentReportReadiness;
  window.evaluateGroupDeliveryReadiness = evaluateGroupDeliveryReadiness;
  window.computeTrimesterGroupStatistics = computeTrimesterGroupStatistics;
  window.renderResumenGeneralTab = renderResumenGeneralTab;
  window.openGradeBreakdownModal = openGradeBreakdownModal;
  window.ensureAttendanceForTrimester = ensureAttendanceForTrimester;
  window.calculateStudentFullEvaluation = calculateStudentFullEvaluation;
  window.getStudentFieldData = getStudentFieldData;
  window.setStudentFieldData = setStudentFieldData;
  window.saveEvalConfig = saveConfig;
  window.saveEvalConfigDraft = saveConfigDraft;
  /** 14/12/2026 · Usar el calendario institucional recibido. No sincronizar notas al editar fechas. */
  let checkedCalendarJ=null;
  window.readCalendarPeriodsJ=async()=>{
    syncSessionState();
    const gen=getActiveSessionGeneration();
    checkedCalendarJ=null;
    if(!getAuthenticatedUser() || evalState.hasUnsavedChanges || evalState.calendarDatesAuthorizedForSync)throw Error('Pendiente');
    const {cicloEscolar,grupo}=getNormalizedAcademicScope();
    if(cicloEscolar!=='2026-2027')throw Error('Ciclo');
    const source=calendarSnapshotJ(),blocked=[], local=JSON.stringify(source);
    let version;
    // Leer sin hidratar ni reemplazar las capturas de otros periodos.
    for(const trimestre of [1,2,3]){
      const result=await window.server('getTrimesterEvaluationBundle',{cicloEscolar,grupo,trimestre,compact:true,includeHistory:false});
      const b=result?.data;
      if(!result?.ok || !Array.isArray(b?.calificaciones) || gen!==getActiveSessionGeneration() ||
          evalState.hasUnsavedChanges || local!==JSON.stringify(calendarSnapshotJ()))throw Error('Datos pendientes');
      const inst=b.periodosInstitucionales;
      if(!inst)throw Error('Sin calendario institucional');
      const stamp=String(inst.calendarActualizadoEn||'').trim();
      if(version!==undefined && version!==stamp)throw Error('Conflicto');
      version=stamp;
      const srv=inst.calendarConfigured ? inst.periods?.[trimestre] : null;
      // 14/12/2026 · Mostrar referencia para un trimestre vacío. No mezclar fechas incompletas.
      if(inst.calendarConfigured && (!srv || srv.periodStatus==='inconsistente' || Boolean(srv.fechaInicio)!==Boolean(srv.fechaFin)))throw Error('Periodo incompleto');
      const ref=window.CarpetaCalendarConfig.getDefaults().trimesters[trimestre];
      source[trimestre]={inicio:srv?.fechaInicio?normalizeIsoDate(srv.fechaInicio):ref.start,fin:srv?.fechaFin?normalizeIsoDate(srv.fechaFin):ref.end};
      if(b.publicacionVigente?.publicada || ['cerrado','publicado'].includes(b.config?.estadoPeriodo) ||
          b.calificaciones.some(row=>['CERRADA','PUBLICADA','EN_CORRECCION'].includes(row.status)))blocked.push(trimestre);
    }
    source.version=version;
    checkedCalendarJ={local,source,blocked};
    return source;
  };
  function calendarSnapshotJ(){
    const p=evalState.config.periodos;
    return { ...Object.fromEntries([1,2,3].map(i=>[i,{inicio:p[i].inicio,fin:p[i].fin}])),
      version:evalState.calendarBaseActualizadoEn||'',gen:getActiveSessionGeneration() };
  }
  window.prepareCalendarPeriodsJ=(cfg,base)=>{
    syncSessionState();
    if(!checkedCalendarJ || !getAuthenticatedUser() || base!==JSON.stringify(checkedCalendarJ.source) || checkedCalendarJ.local!==JSON.stringify(calendarSnapshotJ()) || evalState.hasUnsavedChanges ||
        evalState.calendarDatesAuthorizedForSync || !window.CarpetaCalendarConfig.validate(cfg).ok)throw Error('Conflicto');
    const draft=JSON.parse(JSON.stringify(evalState.config));
    for(const i of [1,2,3]){
      const t=draft.periodos[i],d=cfg.trimesters[i];
      const prev=checkedCalendarJ.source[i];
      if(prev.inicio===d.start && prev.fin===d.end){t.inicio=d.start;t.fin=d.end;continue;}
      if(checkedCalendarJ.blocked.includes(i))throw Error('Periodo protegido');
      if(['published','completed','publicado','cerrado'].includes(t.estado)||t.publicado||
          evalState.publicationStore?.[i]?.publicada||getStudentsList().some(st=>getStudentClosureStatus(st.id,i)?.isClosed))
        throw Error('Cierre');
      t.inicio=d.start;t.fin=d.end;
    }
    draft.calendarDraftJ={base:checkedCalendarJ.source.version};
    if(!setLocalStorageItem('draft',JSON.stringify(draft)))throw Error('Almacenamiento');
    evalState.calendarBaseActualizadoEn=draft.calendarDraftJ.base;checkedCalendarJ=null;
    evalState.config=draft;evalState.calendarDatesPendingEdit=true;evalState.hasUnsavedChanges=true;
    invalidateTrimesterBundleCache(null);
  };
  window.getEvalConfig = () => evalState.config;
  window.getEvalState = () => evalState;
  window.determineCurrentTrimester = determineCurrentTrimester;
  window.resolveOfficialListNumber = resolveOfficialListNumber;
  window.getEvalRawActivities = getRawActivities;
  window.getCurrentActivitySelection = getCurrentActivitySelection;
  window.saveEvalActivitySelection = saveActivitySelection;
  window.toggleActivitySelection = toggleActivitySelection;
  window.toggleAllVisibleActivities = toggleAllVisibleActivities;
  window.setActivityWeightMode = setActivityWeightMode;
  window.saveDesempenoStore = saveDesempenoStore;
  window.saveMensajesStore = saveMensajesStore;
  window.saveActivitySelections = saveActivitySelections;
  window.syncSessionState = syncSessionState;
  window.resetEvalMemoryState = resetEvalMemoryState;
  window.clearEvalSession = clearEvalSession;

  // Integración real con cierre y cambio de sesión (eventos globales y sincronización entre pestañas)
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('carpeta-session-ended', () => {
      clearEvalSession({ reason: 'session_ended_event' });
    });
    window.addEventListener('carpeta-session-changed', () => {
      syncSessionState();
    });
    window.addEventListener('storage', ev => {
      if (ev && ev.key === 'carpeta_academica_session_v1' && !ev.newValue) {
        clearEvalSession({ reason: 'storage_logout' });
      }
    });
  }

  // Soporte nativo para eventos táctiles en dispositivos móviles y tabletas
  document.addEventListener('touchend', e => {
    const a = e.target?.closest?.('[data-action]');
    if (!a) return;
    const actionName = a.dataset.action;
    if (actionName && actionName.startsWith('eval-')) {
      const handler = window.actions?.[actionName];
      if (typeof handler === 'function') {
        try { handler(a); } catch (err) { console.error('Error táctil en:', actionName, err); }
      }
    }
  }, { passive: true });

  /**
   * Inicialización automática al cargar el DOM o cambiar a la vista
   */
  function setupAutoInit() {
    if (window.location.hash === '#evaluaciones-trimestrales') {
      setTimeout(initEvaluacionesTrimestrales, 100);
    }

    const targetSection = document.getElementById('evaluaciones-trimestrales');
    if (targetSection && window.MutationObserver) {
      const observer = new MutationObserver(mutations => {
        mutations.forEach(m => {
          if (m.type === 'attributes' && m.attributeName === 'class') {
            if (targetSection.classList.contains('active')) {
              initEvaluacionesTrimestrales();
            } else {
              syncEvalTopbarTitle(true);
            }
          }
        });
      });
      observer.observe(targetSection, { attributes: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupAutoInit);
  } else {
    setupAutoInit();
  }

})();
