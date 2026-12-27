# REGLAS PERMANENTES DE CARPETA ACADÉMICA — IA POLLEDO

**Revisión documental en Cancún:** 15/12/2026 · **Documento maestro de reglas permanentes.**
Leer primero el alcance del encargo y [el registro vigente](docs/ESTADO_PROYECTO.md). Consultar solo los apartados aplicables del [manual de procedimientos](docs/PROTOCOLOS.md), que forma parte de estas reglas. Para antecedentes consultar [el archivo histórico](docs/ANTECEDENTES.md), `CHANGELOG.md` y Git. Los antecedentes no conceden autorización ni fijan versiones actuales.

---

## Índice Navegable
- [01. Identidad, alcance y objetivos del proyecto](#01-identidad-alcance-y-objetivos-del-proyecto)
- [02. Arquitectura y componentes protegidos](#02-arquitectura-y-componentes-protegidos)
- [03. Modularidad y registro de acciones](#03-modularidad-y-registro-de-acciones)
- [04. Verificación funcional obligatoria](#04-verificación-funcional-obligatoria)
- [05. Git, ramas y sincronización](#05-git-ramas-y-sincronización)
- [06. Documentación y trazabilidad](#06-documentación-y-trazabilidad)
- [07. Privacidad y protección de datos](#07-privacidad-y-protección-de-datos)
- [08. Cuenta técnica del Portal Familiar](#08-cuenta-técnica-del-portal-familiar)
- [09. Diseño visual y multidispositivo](#09-diseño-visual-y-multidispositivo)
- [10. Rendimiento, memoria y navegación](#10-rendimiento-memoria-y-navegación)
- [11. Entorno de desarrollo y pruebas locales](#11-entorno-de-desarrollo-y-pruebas-locales)
- [12. Integridad académica y protección de información](#12-integridad-académica-y-protección-de-información)
- [13. Estándares de ingeniería de software](#13-estándares-de-ingeniería-de-software)
- [14. Recuperación de GitHub Pages](#14-recuperación-de-github-pages)
- [15. Publicación incremental](#15-publicación-incremental)
- [16. Seguridad ante alertas del antivirus](#16-seguridad-ante-alertas-del-antivirus)
- [17. Desarrollo autónomo por bloques](#17-desarrollo-autónomo-por-bloques)
- [18. Conservación de borradores y recuperación de errores](#18-conservación-de-borradores-y-recuperación-de-errores)
- [19. Fechas, calendario y ciclos escolares](#19-fechas-calendario-y-ciclos-escolares)
- [20. Compatibilidad y control de versiones](#20-compatibilidad-y-control-de-versiones)
- [21. Centro de Rendimiento y Mantenimiento](#21-centro-de-rendimiento-y-mantenimiento)
- [22. Auditoría, autocorrección y evidencia](#22-auditoría-autocorrección-y-evidencia)
- [23. Eficiencia y consumo de créditos de IA](#23-eficiencia-y-consumo-de-créditos-de-ia)
- [24. Registro maestro de mejoras y pendientes](#24-registro-maestro-de-mejoras-y-pendientes)
- [25. Criterios obligatorios de entrega y cierre](#25-criterios-obligatorios-de-entrega-y-cierre)

---

## 01. Identidad, alcance y objetivos del proyecto
Carpeta Académica (IA Polledo) es una Single Page Application (SPA) modular en JavaScript Vanilla sin empaquetador, respaldada por Google Apps Script y Google Sheets, con acceso docente y Portal Familiar. Toda intervención debe preservar las funcionalidades existentes, la privacidad de alumnos y familias, y la estabilidad en computadora, tableta y celular.

Una petición de diagnóstico o documentación no incluye cambios funcionales. Ante discrepancias entre documentos, aplicar la instrucción vigente del propietario dentro de los límites de privacidad y seguridad. Registrar discrepancias de versión sin adivinar.

## 02. Arquitectura y componentes protegidos
Los siguientes componentes son los cimientos del sistema y están **protegidos** (prohibido modificarlos sin autorización explícita o alcance expreso de un bloque):
- `index.html`, `js/core/navigation.js`, `js/core/state-api.js`, `sw.js`, archivos fundamentales de Apps Script, arquitectura de autenticación, contratos RPC y estructura de bases de datos.
- Aislamiento por vista: cambios de Expediente en `js/vistas/expediente.js` y `css/expediente.css`; Familias/Directorio en `js/vistas/familias.js` y `css/familias.css`; Asistencia en `js/vistas/asistencia.js` y `css/asistencia.css`.

Identificar el archivo real de cada vista y sus consumidores en el inventario. Las rutas anteriores corresponden a sus vistas concretas. Para asistencia mensual revisar su propio módulo. Si se requiere tocar el núcleo, justificar necesidad y confirmar que el bloque lo cubre.

## 03. Modularidad y registro de acciones
- Toda nueva acción (`data-action="..."`) debe registrarse de forma diferida en su vista. Ejemplo para una función local definida en el mismo módulo y alcance, disponible al hacer clic (si falta la dependencia, informar el fallo y conservar la navegación)
  `window.actions = window.actions || {};`
  `window.actions['mi-accion'] = (...args) => miFuncion(...args);`
- Nunca llamar `showView()` de forma cíclica desde `openView()`. Evitar duplicaciones, dependencias circulares y funciones globales innecesarias.

Distinguir una acción de una vista navegable. Verificar registro, carga de scripts, enlace del menú, enrutador, contenedor, inicialización, regreso y sesión real del proyecto. Un fallo de una vista no debe bloquear las demás.

## 04. Verificación funcional obligatoria
En cada cambio visible, probar el recorrido completo desde el acceso habitual y cada estado afectado según §09. La apertura del panel inicial no acredita los pasos interiores.

Todo elemento interactivo nuevo o modificado (botones, pestañas, menús, formularios, modales, selectores, buscadores, filtros, interruptores, exportaciones) debe comprobarse mediante Chrome Headless CDP o herramienta equivalente ejecutando la secuencia completa: **Interacción → Ejecución → Resultado → Interfaz actualizada** (`0` excepciones `exceptionThrown`).
- **Prohibición de funcionalidades incompletas:** Queda prohibido declarar terminadas funcionalidades con botones sin conexión, controles decorativos, pestañas vacías o contadores ficticios.
- **Verificación visual obligatoria:** En toda nueva pantalla o modificación visual relevante comprobar contenido visible, dimensiones reales, título y elementos principales, vista activa, ausencia de pantalla de autenticación superpuesta, datos sintéticos representativos, detección de capturas duplicadas mediante SHA-256 e inspección visual del contenido obtenido (prohibido aprobar pantallas vacías, capturas de login o basarse solo en booleanos/selectores/0 excepciones/PNG existente).
- No son evidencia suficiente por sí solos: existencia del archivo/botón, sintaxis correcta, `DOM_OK`, `0` excepciones, sesión simulada o invocar funciones directamente sin probar su control de interfaz.

Probar cada control con el perfil autorizado desde su acceso visible. Probar repetición, salida y regreso, permisos, estados deshabilitados y errores pertinentes. Para descargas abrir el resultado y verificar su contenido. Corregir y repetir antes de declarar éxito. Aplicar el [protocolo interactivo](docs/PROTOCOLOS.md#interfaz).

## 05. Git, ramas y sincronización
- Repositorio principal: `C:\Users\Polledo\Documents\GitHub\carpeta-academica-4a` (carpeta secundaria de respaldo local: `C:\Users\Polledo\Downloads\carpeta-academica-4a-main`). No duplicar repositorios ni usar `git reset --hard`, `git clean` destructivo o `--force`.
- Rama de desarrollo: `desarrollo-7b2`. Rama pública: `main`.
- **Prohibido ejecutar `git push` sin autorización expresa del propietario.** La publicación ordinaria no reescribe historial. Solo con autorización independiente para reescribirlo se admite `--force-with-lease` con referencia remota esperada explícita. Nunca usar `--all`.

Trabajar en el repositorio principal. Verificar divergencias antes de sincronizar la carpeta secundaria conforme al alcance autorizado. Conservar cambios exclusivos de ambas ubicaciones. No considerar el respaldo otra fuente de verdad ni sincronizarlo por la fuerza.

## 06. Documentación y trazabilidad
Todo archivo, sección y función nueva o modificada debe incluir JSDoc/encabezado con: título descriptivo en español, nombre técnico, fecha real de creación/modificación, qué hace, para qué sirve, por qué se creó/modificó, parámetros, resultado, dependencias e historial acumulativo.
- Distribución documental: `GEMINI.md` (reglas permanentes), `CHANGELOG.md` (historial cronológico), `docs/INVENTARIO_TECNICO.md` (arquitectura/archivos), `docs/ESTADO_PROYECTO.md` (registro maestro de mejoras y pendientes).

Mantener título y propósito por sección e historial breve acumulativo en cada función y archivo. Conservar detalles en CHANGELOG y Git. Usar comentarios propios de cada lenguaje. Si falta una fecha escribir «Fecha histórica no verificada». No inventar antecedentes ni cambiar lógica por documentación.

## 07. Privacidad y protección de datos
**Prioridad absoluta.** Queda estrictamente prohibido almacenar, publicar o respaldar en GitHub, logs o informes: nombres reales de alumnos/tutores, CURPs, matrículas, fotografías, domicilios, teléfonos, correos, calificaciones, asistencias, reportes, contraseñas, tokens o credenciales.
- **Separación:** GitHub (código y datos sintéticos); Google Sheets (registros reales); Google Drive privado (documentos); Apps Script (seguridad y validación en servidor).
- **Protocolo preventivo:** Advertir antes de solicitar capturas/archivos y ocultar datos sensibles.

Restringir permisos en servidor por cuenta, escuela, grupo, ciclo y alumno. Probar con datos ficticios. Antes de cada commit y publicación revisar también archivos nuevos y preparados. Bloquear si contienen datos sensibles. No repetirlos en informes. Aplicar el apartado 7 del manual.

## 08. Cuenta técnica del Portal Familiar
- **Usuario:** `revisor.tecnico` · **ID:** `FAM-TECH-001` · **Alumno virtual:** `TECNICO-DEMO-001` (`esCuentaTecnica`).
- Conservarla permanentemente para revisión del Portal Familiar usando exclusivamente datos sintéticos, sin vincularla con alumnos reales ni almacenar contraseñas/tokens en el código.

No modificar, duplicar ni restablecer la cuenta sin autorización. Distinguir una simulación de una sesión autenticada. Los datos simulados no permiten estimar el rendimiento real de Sheets.

## 09. Diseño visual y multidispositivo
En equipos táctiles, incluidos los de escritorio, prevalece el área de interacción mínima de 44 × 44 px CSS sobre la altura visual sugerida para ratón. Aplicar también el [procedimiento de aceptación](docs/PROTOCOLOS.md#aceptacion-92n).

Reorganizar la interfaz según el dispositivo (computadora, tableta, celular) sin perder información ni provocar desplazamiento horizontal. En computadora, aprovechar el ancho horizontal (texto 14–16 px, controles 36–40 px, 2–5 columnas); en tableta, adaptar a vertical y horizontal con áreas táctiles ≥ `44 × 44` px CSS; en celular, usar distribución vertical legible y controles táctiles de al menos `44 × 44` px CSS (preferencia `48` px). Conservar la identidad visual de IA Polledo.
- **Matriz mínima de resoluciones (px CSS):** PC (`1920×1080`, `1366×768`), Tableta (`768×1024`, `1024×768`), Celular (`390×844`, `360×800`).

> **APLICACIÓN AUTOMÁTICA DE DISEÑO MULTIDISPOSITIVO**  
> Toda solicitud de creación, modificación, ampliación, corrección, mantenimiento, optimización o rediseño de Carpeta Académica deberá aplicar automáticamente las secciones 04, 09, 22 y 25 de `GEMINI.md` y el protocolo de diseño multidispositivo vigente. Esta obligación permanece activa aunque el propietario no la incluya expresamente en el prompt. Antes de implementar, evaluar el impacto visual y funcional de la modificación. Organizar la información según el espacio disponible en computadora, tableta y celular. En computadora, aprovechar el ancho, compactar los controles y reducir desplazamientos innecesarios. En tableta, adaptar la distribución a ambas orientaciones y conservar la interacción táctil. En celular, preservar la comodidad, legibilidad, accesibilidad y funcionalidad previamente validadas. Evitar que las mejoras de un dispositivo deterioren la experiencia de los demás. Comparar el resultado antes y después cuando corresponda. Ejecutar las pruebas multidispositivo aplicables. Revisar visualmente las evidencias. Detectar y corregir las regresiones. Repetir las pruebas afectadas. Entregar una matriz de cumplimiento verificable. No declarar una funcionalidad terminada y validada cuando falten requisitos esenciales o evidencia. El propietario no deberá recordar estas obligaciones en cada nueva solicitud.

Aplicar los criterios detallados del apartado 9 del manual. Revisar en navegador la legibilidad, teclado, orientación, filtros, encabezados y botones. Permitir desplazamiento interno de matrices amplias. Ninguna acción esencial debe quedar oculta.

- **Encabezado fijo en Portal Familiar:** En el Portal Familiar (computadora, tableta y celular), el encabezado con el nombre del alumno (`.family-student-head`) debe permanecer fijo debajo de la barra superior (`position: sticky`) al hacer scroll para que la familia siempre identifique al alumno consultado.

## 10. Rendimiento, memoria y navegación
Objetivos de referencia con datos vigentes: cambio de alumno `< 0.5 s`, cambio interno de pestaña `< 1 s`, reapertura/regreso a trimestre `< 1 s`, primera carga `< 10 s`.
- Evitar consultas duplicadas, reutilizar información vigente en RAM, controlar concurrencia, descartar respuestas obsoletas y evitar reconstrucciones completas innecesarias.
- **Indicadores de estado:** Estados claros y sin parpadeos ni mensajes contradictorios; mostrar "guardado" únicamente tras confirmación del servidor.

Medir desde el clic hasta la primera vista, el momento en que se puede trabajar y el fin de la carga por separado. No sumar tiempos solapados. No atribuir a Sheets toda la espera de red. Registrar versión, dispositivo, muestras y estado de caché. Comparar acciones equivalentes antes y después.

## 11. Entorno de desarrollo y pruebas locales
Validar en `https://127.0.0.1:5500/` (o puerto local activo) verificando que el navegador y Service Worker ejecuten la versión más reciente. No asumir que `Ctrl+F5` garantiza la actualización de caché.

En pruebas de interfaz consultar el apartado 11 del manual. Preparar y comprobar HTTPS para sesiones reales. HTTP solo con datos sintéticos sin credenciales. Limitar la red privada al periodo autorizado. No exponer archivos internos. Registrar URL verificada por dispositivo sin publicar direcciones privadas.

## 12. Integridad académica y protección de información
Información crítica: número oficial de lista, padrón, datos familiares, inscripciones, calificaciones, promedios, asistencias, faltas, retardos, justificaciones, días inhábiles, actividades, entregas, observaciones, evaluaciones, indicadores, borradores, mensajes, cierres, publicaciones, historial y pagos.
- Nunca interpretar información pendiente, incompleta o fallida como cero, falta o ausencia definitiva. Toda modificación a cálculos debe demostrar equivalencia previa y posterior.

Si se corrige un resultado erróneo, contrastar con el resultado escolar esperado. Preservar detección de conflictos y versiones. Impedir cierres, publicaciones o guardados dependientes de información incompleta. Probar efectos sobre módulos relacionados.

## 13. Estándares de ingeniería de software
Reutilizar funciones existentes (consultar `docs/INVENTARIO_TECNICO.md`), evitar duplicidades, mantener funciones pequeñas, validar entradas y preservar la compatibilidad con componentes actuales.

Antes de crear funciones verificar responsabilidades, permisos y efectos de las existentes. Consultar los principios, las seis capas y los criterios de terminación del apartado 13 del manual.

## 14. Recuperación de GitHub Pages
Ante bloqueos de deploy en GitHub Actions (como el incidente `#70` `49159455461` con rechazo `HTTP 409`, recuperado vía `gh api -X POST repos/.../pages/builds` `HTTP 201` en `#71` `49178670975`): diagnosticar en solo lectura antes de tocar código, solicitar autorización expresa para `POST` a la API de Pages y verificar commit publicado, SW y consola.

Aplicar el procedimiento del apartado 14 del manual. Una solicitud por autorización. No repetir publicaciones, modificar configuraciones ni crear commits vacíos automáticamente.

## 15. Publicación incremental
Toda mejora funcional terminada, validada y aprobada debe quedar preparada para publicación independiente mediante commit descriptivo, sin esperar a otras mejoras. Mantener autorización expresa para `git push`, despliegues de Apps Script y cambios en bases de datos.

Separar código y documentación cuando facilite la integración. Verificar archivos y dependencias del cambio, publicación efectiva, caché y funcionamiento en el destino. Cerrar únicamente tras la validación correspondiente.

## 16. Seguridad ante alertas del antivirus
Ante cualquier detección o bloqueo de Windows Defender u otro sistema de protección: detener inmediatamente la operación, informar al propietario, explicar el comando/finalidad, **no** intentar eludir el bloqueo por métodos alternativos, **no** solicitar exclusiones y esperar autorización expresa.

No desactivar protecciones ni modificar políticas de seguridad. Registrar intentos fallidos y posteriores sin datos sensibles. Continuar la operación afectada solo después de aclarar el incidente y obtener autorización expresa.

## 17. Desarrollo autónomo por bloques
Incluir la cláusula automática de §09 en planes, instrucciones derivadas y tareas internas. Identificar de antemano las vistas afectadas, incluidas las que comparten controles. Si no hay impacto visual, justificar NO APLICA. Reutilizar pruebas compatibles sin omitir recorridos afectados.

Cada bloque expresamente autorizado comprende de forma integral: diagnóstico, diseño, planificación, implementación, pruebas, autocorrección, repetición de pruebas afectadas, auditoría final, documentación, commits locales e informe final consolidado, sin solicitar autorizaciones intermedias dentro del alcance.

Requieren permiso expreso las publicaciones, despliegues, escrituras reales, creación o eliminación de hojas, eliminaciones irreversibles, cambios de permisos, autenticación o credenciales, gastos, servicios nuevos y cambios de arquitectura ajenos al bloque. Respetar §16. Continuar tareas independientes ante un bloqueo. Evitar ciclos indefinidos.

## 18. Conservación de borradores y recuperación de errores
Conservar borradores pendientes ante cambios de alumno/trimestre/pestaña, errores de red o respuestas tardías. Recuperar errores transitorios únicamente en lecturas seguras (máx. 2 intentos), nunca en escrituras, autenticación, permisos o validación.

No descartar cambios sin confirmar el guardado. Proteger borradores al recargar, cambiar de orientación o perder conexión. Evitar que una respuesta anterior sobrescriba cambios recientes. Al cambiar de cuenta limpiar memoria sensible, cancelar reintentos y aislar borradores.

## 19. Fechas, calendario y ciclos escolares
Zona horaria configurada: `America/Cancun`. Interpretar cadenas `YYYY-MM-DD` como fechas locales de calendario sin desplazamiento UTC y respetar objetos `Date` de Google Sheets. Distribución trimestral: **T1** (ago–nov), **T2** (dic–mar), **T3** (abr–jun).

Probar inicio y fin de mes, año, bisiestos, vacaciones, CTE, excepciones, reversiones y registros futuros. Comprobar que lectura mensual, trimestral, guardado y reportes coinciden. Respetar el calendario configurado para cada ciclo.

## 20. Compatibilidad y control de versiones
Antes de publicar, verificar compatibilidad entre frontend vigente/candidato, Apps Script, Google Sheets y Service Worker. Actualizar `sw.js` con purga exclusiva por prefijo `carpeta-academica-` únicamente cuando cambien recursos precacheados.

Definir orden de instalación y reversión. Probar actualización desde la versión anterior y carga limpia. Conservar cachés ajenas. Permitir compatibilidad mensual de respaldo solo ante acción trimestral inequívocamente inexistente.

## 21. Centro de Rendimiento y Mantenimiento
Herramienta administrativa (`js/core/perf-center.js`, menú **Administración → Rendimiento y mantenimiento**), desactivada por defecto (`0` PII, `0` timers continuos), protegida por sesión docente y bloqueada para sesiones familiares. Separar diagnóstico, recuperación automática y optimización automática; mostrar `"Sin datos disponibles"` cuando una métrica no sea observable.

Verificar el acceso administrativo real. Si falta autorización administrativa diferenciada, limitar el Centro al entorno local. Finalizar detiene la medición. Probar exportación anónima, limpieza y cambio de cuenta. Distinguir invocaciones de consultas enviadas. Medir cada control y su efecto. Aplicar §13.10 del manual.

## 22. Auditoría, autocorrección y evidencia
Para §09 registrar por separado cada vista, estado y resolución con la plantilla de PROTOCOLOS.md. Identificar evidencia revisada, medición previa y posterior y resultado individual. Una prueba omitida queda como NO EJECUTADO. Evitar aprobaciones por rangos.

- **Verificación previa:** Antes de comenzar cada bloque, leer `GEMINI.md` vigente, identificar reglas aplicables y criterios de aceptación, y verificar la versión correcta del repositorio.
- **Matriz obligatoria de cumplimiento:** Antes de entregar cualquier bloque funcional, elaborar una matriz con: Sección de `GEMINI.md`, Requisito aplicable, Verificación realizada, Resultado obtenido, Evidencia disponible y Pendiente/motivo. Si alguna regla presenta incumplimiento, autocorregir dentro del alcance y repetir la comprobación.
- **Registro permanente de regresiones:** Todo defecto funcional confirmado en pruebas del propietario debe registrarse en `docs/PROTOCOLOS.md` (ID, módulo, síntoma, causa, corrección, reproducción, resultado esperado) y re-ejecutarse antes de volver a modificar el componente.
- Clasificar cada verificación como: `PASS FUNCIONAL REAL`, `PASS DINÁMICO CON DATOS SINTÉTICOS`, `VERIFICACIÓN ESTÁTICA`, `FAIL`, `NO EJECUTADO`, `NO APLICA` o `PENDIENTE DE VALIDACIÓN FÍSICA`. No declarar `PASS` sin evidencia ni trasladar al propietario pruebas automatizables.

Para cada caso anotar acción, resultado esperado, observado, entorno y evidencia anónima. Reproducir el defecto, corregir, repetir y revisar regresiones. No presentar hipótesis como hechos. Las pruebas T01–T20 se describen en el manual.

## 23. Eficiencia y consumo de créditos de IA
Leer únicamente la documentación necesaria para el alcance, reutilizar diagnósticos existentes, evitar auditorías generales injustificadas y repetir únicamente las pruebas afectadas.

Conservar las pruebas críticas. Consultar únicamente los apartados pertinentes del manual y evitar transcribirlos en cada encargo. No abrir subetapas por correcciones menores.

## 24. Registro maestro de mejoras y pendientes
Mantener actualizado [ESTADO_PROYECTO.md](docs/ESTADO_PROYECTO.md) con el seguimiento de todas las mejoras solicitadas, implementadas, aplazadas, descartadas y propuestas.

Separar mejoras con estados distintos. Registrar objetivo, prioridad, fecha conocida, dependencias, evidencia, publicación y aceptación. Mantener los pendientes al cambiar de bloque y revisar diferencias entre fuentes.

## 25. Criterios obligatorios de entrega y cierre
Con evidencia esencial pendiente, dejar la validación abierta. Funciones ausentes implican PARCIALMENTE IMPLEMENTADO. Un defecto confirmado exige REQUIERE CORRECCIÓN. Reservar BLOQUEADO para una dependencia externa demostrada. El cierre documental no valida la interfaz.

Todo informe final debe indicar brevemente: qué se solicitó, qué se implementó, problemas detectados/corregidos, pruebas y resultados, pendientes, archivos modificados, commits, versiones activas, riesgos residuales y qué debe hacer el propietario.
- **Clasificación final del bloque:** Utilizar exclusivamente `TERMINADO Y VALIDADO`, `IMPLEMENTADO CON VALIDACIÓN PENDIENTE`, `PARCIALMENTE IMPLEMENTADO`, `BLOQUEADO` o `REQUIERE CORRECCIÓN` (prohibido usar `TERMINADO Y VALIDADO` con fallos críticos, pruebas esenciales sin ejecutar, distribución deficiente, espacios excesivos injustificados, superposiciones, desbordamiento horizontal general o evidencias visuales insuficientes).

No cerrar con fallos críticos o pruebas esenciales pendientes. Separar implementación local, validación, publicación y aceptación. Entregar un único resumen comprensible y conservar evidencia sin datos personales. Para cambios exclusivamente documentales comprobar enlaces, correspondencias, conservación y alcance del diff.

---



## Correspondencia con la edición anterior

| Apartado anterior | Destino vigente |
|---|---|
| 1 y 3 · Núcleo y vistas | 02 |
| 2 · Acciones | 03 |
| 4 · Navegador | 04 y 22, manual de pruebas |
| 5 · Git | 05 y 15 |
| 6 · Trazabilidad | 06 y manual 6 |
| 7 · Privacidad | 07 y manual 7 |
| 8 · Cuenta de revisión | 08 y manual 8 |
| 9 · Diseño | 09 y manual 9 |
| 10 · Rendimiento | 10 y 21 |
| 11 · Entorno | 11 y manual 11 |
| 12 · Cierre de etapa 8 | Antecedentes |
| 13.1 a 13.8 · Ingeniería | 06, 13, 22, 25 y manual 13 |
| 13.9 y 13.10 · Historial y medición | Antecedentes, manual 13.10 y 21 |
| 8 repetido · Recuperación de Pages | 14 y manual 14 |
| 9 repetido · Publicación | 15 |
| 10 repetido · Antivirus | 16 |
| 11 repetido · Autonomía | 17 y 22 |
| Nuevas reglas complementarias | 01, 12, 18, 19, 20, 23 y 24 |
