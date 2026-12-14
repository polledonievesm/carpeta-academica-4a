# REGLAS PERMANENTES DE CARPETA ACADÉMICA — IA POLLEDO

**Última consolidación:** 13/12/2026 · **Documento maestro de reglas permanentes.**  
Para historial detallado, inventario, estado de mejoras y bitácoras, consultar [CHANGELOG.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/CHANGELOG.md), [INVENTARIO_TECNICO.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/docs/INVENTARIO_TECNICO.md) y [ESTADO_PROYECTO.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/docs/ESTADO_PROYECTO.md).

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
- [25. Criterios obligatorios de entrega y cierre](#25-criterios-obligatorios-de-cierre)

---

## 01. Identidad, alcance y objetivos del proyecto
Carpeta Académica (IA Polledo) es una Single Page Application (SPA) modular en JavaScript Vanilla sin empaquetador, respaldada por Google Apps Script y Google Sheets, con acceso docente y Portal Familiar. Toda intervención debe preservar las funcionalidades existentes, la privacidad de alumnos y familias, y la estabilidad en computadora, tableta y celular.

## 02. Arquitectura y componentes protegidos
Los siguientes componentes son los cimientos del sistema y están **protegidos** (prohibido modificarlos sin autorización explícita o alcance expreso de un bloque):
- `index.html`, `js/core/navigation.js`, `js/core/state-api.js`, `sw.js`, archivos fundamentales de Apps Script, arquitectura de autenticación, contratos RPC y estructura de bases de datos.
- Aislamiento por vista: cambios de Expediente en `js/vistas/expediente.js` y `css/expediente.css`; Familias/Directorio en `js/vistas/familias.js` y `css/familias.css`; Asistencia en `js/vistas/asistencia.js` y `css/asistencia.css`.

## 03. Modularidad y registro de acciones
- Toda nueva acción (`data-action="..."`) debe registrarse de forma descentralizada en su vista:
  `window.actions = window.actions || {};`
  `window.actions['mi-accion'] = (...args) => (window.miFuncion || miFuncion)?.(...args);`
- Nunca llamar `showView()` de forma cíclica desde `openView()`. Evitar duplicaciones, dependencias circulares y funciones globales innecesarias.

## 04. Verificación funcional obligatoria
Todo elemento interactivo nuevo o modificado (botones, pestañas, menús, formularios, modales, selectores, buscadores, filtros, interruptores, exportaciones) debe comprobarse mediante Chrome Headless CDP o herramienta equivalente ejecutando la secuencia completa: **Interacción → Ejecución → Resultado → Interfaz actualizada** (`0` excepciones `exceptionThrown`).
- **Prohibición de funcionalidades incompletas:** Queda prohibido declarar terminadas funcionalidades con botones sin conexión, controles decorativos, pestañas vacías o contadores ficticios.
- No son evidencia suficiente por sí solos: existencia del archivo/botón, sintaxis correcta, `DOM_OK`, `0` excepciones o invocar funciones directamente sin probar su control de interfaz.

## 05. Git, ramas y sincronización
- Repositorio principal: `C:\Users\Polledo\Documents\GitHub\carpeta-academica-4a` (carpeta secundaria de respaldo local: `C:\Users\Polledo\Downloads\carpeta-academica-4a-main`). No duplicar repositorios ni usar `git reset --hard`, `git clean` destructivo o `--force`.
- Rama de desarrollo: `desarrollo-7b2`. Rama pública: `main`.
- **Prohibido ejecutar `git push` sin autorización expresa del propietario.** En caso de autorizarse actualización de historial, usar `--force-with-lease`.

## 06. Documentación y trazabilidad
Todo archivo, sección y función nueva o modificada debe incluir JSDoc/encabezado con: título descriptivo en español, nombre técnico, fecha real de creación/modificación, qué hace, para qué sirve, por qué se creó/modificó, parámetros, resultado, dependencias e historial acumulativo.
- Distribución documental: `GEMINI.md` (reglas permanentes), `CHANGELOG.md` (historial cronológico), `docs/INVENTARIO_TECNICO.md` (arquitectura/archivos), `docs/ESTADO_PROYECTO.md` (registro maestro de mejoras y pendientes).

## 07. Privacidad y protección de datos
**Prioridad absoluta.** Queda estrictamente prohibido almacenar, publicar o respaldar en GitHub, logs o informes: nombres reales de alumnos/tutores, CURPs, matrículas, fotografías, domicilios, teléfonos, correos, calificaciones, asistencias, reportes, contraseñas, tokens o credenciales.
- **Separación:** GitHub (código y datos sintéticos); Google Sheets (registros reales); Google Drive privado (documentos); Apps Script (seguridad y validación en servidor).
- **Protocolo preventivo:** Advertir antes de solicitar capturas/archivos y ocultar datos sensibles.

## 08. Cuenta técnica del Portal Familiar
- **Usuario:** `revisor.tecnico` · **ID:** `FAM-TECH-001` · **Alumno virtual:** `TECNICO-DEMO-001` (`esCuentaTecnica`).
- Conservarla permanentemente para revisión del Portal Familiar usando exclusivamente datos sintéticos, sin vincularla con alumnos reales ni almacenar contraseñas/tokens en el código.

## 09. Diseño visual y multidispositivo
Reorganizar la interfaz según el dispositivo (computadora, tableta, celular) sin perder información ni provocar desplazamiento horizontal. En computadora, aprovechar el ancho horizontal; en celular, usar distribución vertical legible y controles táctiles de al menos `44 × 44` px CSS. Conservar la identidad visual de IA Polledo.

## 10. Rendimiento, memoria y navegación
Objetivos de referencia con datos vigentes: cambio de alumno `< 0.5 s`, cambio interno de pestaña `< 1 s`, reapertura/regreso a trimestre `< 1 s`, primera carga `< 10 s`.
- Evitar consultas duplicadas, reutilizar información vigente en RAM, controlar concurrencia, descartar respuestas obsoletas y evitar reconstrucciones completas innecesarias.
- **Indicadores de estado:** Estados claros y sin parpadeos ni mensajes contradictorios; mostrar "guardado" únicamente tras confirmación del servidor.

## 11. Entorno de desarrollo y pruebas locales
Validar en `https://127.0.0.1:5500/` (o puerto local activo) verificando que el navegador y Service Worker ejecuten la versión más reciente. No asumir que `Ctrl+F5` garantiza la actualización de caché.

## 12. Integridad académica y protección de información
Información crítica: número oficial de lista, padrón, datos familiares, inscripciones, calificaciones, promedios, asistencias, faltas, retardos, justificaciones, días inhábiles, actividades, entregas, observaciones, evaluaciones, indicadores, borradores, mensajes, cierres, publicaciones, historial y pagos.
- Nunca interpretar información pendiente, incompleta o fallida como cero, falta o ausencia definitiva. Toda modificación a cálculos debe demostrar equivalencia previa y posterior.

## 13. Estándares de ingeniería de software
Reutilizar funciones existentes (consultar `docs/INVENTARIO_TECNICO.md`), evitar duplicidades, mantener funciones pequeñas, validar entradas y preservar la compatibilidad con componentes actuales.

## 14. Recuperación de GitHub Pages
Ante bloqueos de deploy en GitHub Actions (como el incidente `#70` `49159455461` con rechazo `HTTP 409`, recuperado vía `gh api -X POST repos/.../pages/builds` `HTTP 201` en `#71` `49178670975`): diagnosticar en solo lectura antes de tocar código, solicitar autorización expresa para `POST` a la API de Pages y verificar commit publicado, SW y consola.

## 15. Publicación incremental
Toda mejora funcional terminada, validada y aprobada debe quedar preparada para publicación independiente mediante commit descriptivo, sin esperar a otras mejoras. Mantener autorización expresa para `git push`, despliegues de Apps Script y cambios en bases de datos.

## 16. Seguridad ante alertas del antivirus
Ante cualquier detección o bloqueo de Windows Defender u otro sistema de protección: detener inmediatamente la operación, informar al propietario, explicar el comando/finalidad, **no** intentar eludir el bloqueo por métodos alternativos, **no** solicitar exclusiones y esperar autorización expresa.

## 17. Desarrollo autónomo por bloques
Cada bloque expresamente autorizado comprende de forma integral: diagnóstico, diseño, planificación, implementación, pruebas, autocorrección, repetición de pruebas afectadas, auditoría final, documentación, commits locales e informe final consolidado, sin solicitar autorizaciones intermedias dentro del alcance.

## 18. Conservación de borradores y recuperación de errores
Conservar borradores pendientes ante cambios de alumno/trimestre/pestaña, errores de red o respuestas tardías. Recuperar errores transitorios únicamente en lecturas seguras (máx. 2 intentos), nunca en escrituras, autenticación, permisos o validación.

## 19. Fechas, calendario y ciclos escolares
Zona horaria configurada: `America/Cancun`. Interpretar cadenas `YYYY-MM-DD` como fechas locales de calendario sin desplazamiento UTC y respetar objetos `Date` de Google Sheets. Distribución trimestral: **T1** (ago–nov), **T2** (dic–mar), **T3** (abr–jun).

## 20. Compatibilidad y control de versiones
Antes de publicar, verificar compatibilidad entre frontend vigente/candidato, Apps Script, Google Sheets y Service Worker. Actualizar `sw.js` con purga exclusiva por prefijo `carpeta-academica-` únicamente cuando cambien recursos precacheados.

## 21. Centro de Rendimiento y Mantenimiento
Herramienta administrativa (`js/core/perf-center.js`, menú **Administración → Rendimiento y mantenimiento**), desactivada por defecto (`0` PII, `0` timers continuos), protegida por sesión docente y bloqueada para sesiones familiares. Separar diagnóstico, recuperación automática y optimización automática; mostrar `"Sin datos disponibles"` cuando una métrica no sea observable.

## 22. Auditoría, autocorrección y evidencia
Clasificar cada verificación como: `PASS FUNCIONAL REAL`, `PASS DINÁMICO CON DATOS SINTÉTICOS`, `VERIFICACIÓN ESTÁTICA`, `FAIL`, `NO EJECUTADO`, `NO APLICA` o `PENDIENTE DE VALIDACIÓN FÍSICA`. No declarar `PASS` sin evidencia ni trasladar al propietario pruebas automatizables.

## 23. Eficiencia y consumo de créditos de IA
Leer únicamente la documentación necesaria para el alcance, reutilizar diagnósticos existentes, evitar auditorías generales injustificadas y repetir únicamente las pruebas afectadas.

## 24. Registro maestro de mejoras y pendientes
Mantener actualizado [ESTADO_PROYECTO.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/docs/ESTADO_PROYECTO.md) con el seguimiento de todas las mejoras solicitadas, implementadas, aplazadas, descartadas y propuestas.

## 25. Criterios obligatorios de entrega y cierre
Todo informe final debe indicar brevemente: qué se solicitó, qué se implementó, problemas detectados/corregidos, pruebas y resultados, pendientes, archivos modificados, commits, versiones activas, riesgos residuales y qué debe hacer el propietario.

---

## Tabla de Correspondencia de Secciones (Anterior → Nueva)
| Sección Anterior | Nueva Sección |
|---|---|
| 1. Componentes núcleo protegidos | 02. Arquitectura y componentes protegidos |
| 2. Regla de acciones desacopladas | 03. Modularidad y registro de acciones |
| 3. Aislamiento por archivo de vista | 02. Arquitectura y componentes protegidos |
| 4 / 4.1–4.7. Verificación en navegador | 04. Verificación funcional obligatoria & 22. Auditoría |
| 5. Reglas de Git y sincronización | 05. Git, ramas y sincronización |
| 6 / 13.2. Documentación y trazabilidad | 06. Documentación y trazabilidad |
| 7. Privacidad y protección de datos | 07. Privacidad y protección de datos |
| 8 (ant.). Cuenta técnica Portal Familiar | 08. Cuenta técnica del Portal Familiar |
| 8 (dup.). Recuperación GitHub Pages | 14. Recuperación de GitHub Pages |
| 9 (ant.). Diseño adaptativo | 09. Diseño visual y multidispositivo |
| 9 (dup.). Publicación incremental | 15. Publicación incremental |
| 10 (dup.). Seguridad ante antivirus | 16. Seguridad ante alertas del antivirus |
| 11 (dup.). Desarrollo autónomo | 17. Desarrollo autónomo por bloques |
