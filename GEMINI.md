# REGLAS DE ARQUITECTURA, ESTABILIDAD Y VERIFICACIÓN (CARPETA ACADÉMICA)

Este proyecto es una Single Page Application (SPA) modular en JavaScript Vanilla sin empaquetador. Para evitar regresiones, bloqueos en cascada y botones inactivos, todo agente de IA DEBE cumplir estrictamente estas reglas:

## 1. COMPONENTES NÚCLEO PROTEGIDOS (PROHIBIDO TOCAR SIN PETICIÓN EXPLÍCITA)
Los siguientes archivos son los cimientos del sistema y están BLINDADOS. Si el usuario pide cambios en una vista (ej. Expediente, Asistencia, Familias), NO modifiques:
- `js/core/navigation.js` (Enrutador, historial y despachador de eventos).
- `js/core/state-api.js` (Conexiones con Google Sheets / Apps Script y estado global; referencia histórica a Supabase retirada el 07/12/2026).
- `index.html` (Estructura de la aplicación, barra de navegación y modales globales).

## 2. REGLA DE ACCIONES DESACOPLADAS (MODULARIDAD OBLIGATORIA)
- Toda nueva acción o botón interactivo (`data-action="..."`) debe registrarse de manera descentralizada dentro del archivo de la vista correspondiente mediante:
  `window.actions = window.actions || {};`
  `window.actions['mi-accion'] = (...args) => (window.miFuncion || miFuncion)?.(...args);`
- NUNCA agregar funciones rígidas en listas globales sin envoltura perezosa (*lazy evaluation*). Si una función no ha cargado aún, el despachador NO debe romper el resto de la aplicación.
- NUNCA llamar a `showView()` de manera cíclica o recursiva desde las funciones de inicialización de vista (`openView()`).

## 3. AISLAMIENTO POR ARCHIVO DE VISTA
- Cambios de diseño o lógica del Expediente: ÚNICAMENTE en `js/vistas/expediente.js` y `css/expediente.css`.
- Cambios en Familias: ÚNICAMENTE en `js/vistas/familias.js` y `css/familias.css`.
- Cambios en Asistencia: ÚNICAMENTE en `js/vistas/asistencia.js` y `css/asistencia.css`.

## 4. PROTOCOLO OBLIGATORIO DE PRUEBA EN NAVEGADOR (SMOKE TEST)
Antes de responder al usuario que un cambio está listo:
1. Ejecutar una verificación automatizada con Google Chrome Headless vía CDP (Chrome DevTools Protocol).
2. Verificar que se cargue la vista solicitada y que se capturen las excepciones del navegador.
3. Confirmar que existan CERO (0) excepciones no capturadas (`exceptionThrown`) en la consola.
4. Si se detecta un error de JavaScript, corregirlo antes de entregar.

### 4.1. Verificación Funcional Obligatoria de Interfaz
*Actualización permanente (13/12/2026) — Complementa las secciones 2 y 11.*  
Todo elemento interactivo nuevo o modificado deberá comprobarse funcionalmente antes de considerar terminada una implementación. Aplica a botones, pestañas, menús y submenús, enlaces de navegación, formularios, ventanas emergentes, selectores y listas desplegables, buscadores y filtros, interruptores, casillas de selección, controles de guardado/actualización, importación/exportación de archivos, controles de impresión/descarga y cualquier otro componente interactivo.

### 4.2. Pruebas Obligatorias por Elemento
Por cada elemento nuevo o modificado verificar:
- Visibilidad en la ubicación prevista, conexión con su función y respuesta real al clic/interacción.
- Producción del resultado esperado y uso repetido sin degradación.
- Respeto a condiciones de habilitación/bloqueo, permisos y sesión del usuario.
- Gestión correcta de errores, ausencia de acciones o solicitudes duplicadas y no afectación de funcionalidades existentes.
- Compatibilidad con computadora, tableta y celular cuando corresponda.

### 4.3. Evidencia de Funcionamiento
Utilizar pruebas dinámicas en navegador mediante Chrome Headless CDP o herramientas equivalentes, ejecutando interacciones mediante los controles reales de la interfaz con datos sintéticos y sesiones simuladas. No es evidencia suficiente que el archivo exista, la sintaxis sea correcta, la página cargue, el botón sea visible, no haya errores en consola o la función opere invocada directamente sin probar el control que la activa. Debe verificarse la secuencia: **Interacción del usuario → Ejecución de la función → Resultado esperado → Actualización correcta de la interfaz**.

### 4.4. Autocorrección Obligatoria
Cuando un elemento interactivo falle: (1) identificar la causa, (2) corregirla dentro del alcance autorizado, (3) repetir la prueba funcional, (4) comprobar ausencia de regresiones y (5) registrar el resultado. Continuar autónomamente conforme a la Sección 11, sin trasladar al propietario pruebas automatizables de forma segura.

### 4.5. Criterios de Entrega
Queda prohibido declarar una funcionalidad terminada, operativa o lista para publicación cuando existan elementos interactivos esenciales sin comprobar. Clasificar resultados como: `PASS funcional comprobado`, `FAIL`, `Verificación estática únicamente`, `No ejecutado`, `Pendiente de validación física justificada` o `No aplicable`. Nunca realizar escrituras reales, publicaciones, eliminaciones o cambios de permisos sin autorización.

### 4.6. Verificación de la Versión Actualizada
Comprobar que el navegador ejecute los archivos de la implementación más reciente (Service Worker, caché del navegador, recursos JS/CSS, registro de eventos, orden de carga y navegación entre módulos).

### 4.7. Aplicación Permanente
Obligatoria para todos los módulos actuales y futuros de Carpeta Académica, con pruebas proporcionales al alcance del cambio, reutilizando las existentes y evitando consumo innecesario de créditos.

## 5. REGLAS DE GIT Y SINCRONIZACIÓN LOCAL
- Mantener siempre sincronizados `C:\Users\Polledo\Documents\GitHub\carpeta-academica-4a` y `C:\Users\Polledo\Downloads\carpeta-academica-4a-main`.
- JAMÁS ejecutar `git push` a repositorios remotos sin autorización previa y explícita del usuario.
- En caso de autorizarse una actualización remota de historial, utilizar siempre `--force-with-lease` indicando la referencia remota esperada, y JAMÁS `--force` indiscriminado ni `--all`.

## 6. ESTÁNDAR OBLIGATORIO DE DOCUMENTACIÓN Y TRAZABILIDAD DEL CÓDIGO
Esta regla es de cumplimiento obligatorio y permanente para todos los módulos actuales y futuros de Carpeta Académica (Google Apps Script, JavaScript Vanilla, HTML y CSS):

### 6.1. Encabezado Obligatorio de Archivo
Todo archivo debe comenzar con un bloque de documentación que detalle:
- Nombre exacto del archivo.
- Nombre del módulo al que pertenece.
- Propósito general del archivo en la arquitectura del sistema.
- Fecha de creación (si es conocida; en caso contrario: «Fecha de creación no registrada»).
- Fecha de última modificación (fecha real de la intervención).
- Índice de secciones numeradas.
- Funciones principales que contiene.
- Dependencias internas y externas.
- Historial acumulativo de modificaciones.

### 6.2. Identificación Visual de Secciones
- Separar visualmente cada bloque lógico mediante comentarios destacados con títulos descriptivos en español.
- Numerar las secciones de forma secuencial.
- En `Database.gs`, documentar cada definición de tabla/hoja indicando su nombre oficial y propósito en el modelo de datos.

### 6.3. Documentación Individual de Funciones
Cada función nueva o modificada debe incluir inmediatamente antes de su declaración un bloque JSDoc estructurado con:
- Título descriptivo en español.
- Nombre técnico de la función.
- Fecha de creación (o «Fecha de creación no registrada»).
- Fecha de última modificación (fecha real).
- Qué hace (descripción concisa de la operación).
- Para qué sirve (utilidad en el flujo escolar).
- Por qué se creó (necesidad del diseño modular).
- Parámetros que recibe (tipos y significado).
- Resultado que devuelve (estructura, tipo y casos de error).
- Dependencias relevantes (servicios, tablas u otras funciones).
- Historial de modificaciones acumulativo (fecha, cambio, motivo, problema que resuelve y etapa relacionada).

### 6.4. Historial Acumulativo de Modificaciones
- Cada modificación funcional o documental debe registrarse en el historial de la función y del archivo.
- No eliminar el historial previo.
- Diferenciar expresamente entre una «Modificación funcional» y una «Modificación exclusivamente documental».
- No modificar nombres técnicos, firmas, parámetros ni valores de retorno únicamente por motivos organizativos.

---

## 7. REGLA PERMANENTE — PRIVACIDAD Y PROTECCIÓN DE DATOS PERSONALES
**Fecha de formalización:** 27 de noviembre de 2026  
**Motivo:** Erradicación definitiva de incidentes de exposición de información y cumplimiento legal, ético y operativo en la gestión escolar.  
**Propósito:** Salvaguardar la privacidad absoluta y los derechos de protección de datos de los alumnos, familias y docentes en todos los módulos presentes y futuros del sistema académico.  
**Alcance:** De aplicación inmediata, transversal y prioritaria en todos los componentes del sistema (Google Apps Script, JavaScript Vanilla, HTML, CSS, pruebas y documentación), incluyendo el Portal Familiar y la futura arquitectura comercial multiinstitucional.

### 7.1. Prohibición de Almacenamiento en GitHub
Queda estrictamente prohibido almacenar, incorporar, publicar o respaldar en GitHub (independientemente de que el repositorio sea público o privado, y abarcando todas sus ramas, commits, etiquetas, archivos de pruebas y documentación):
- Nombres reales de alumnos, tutores y familiares.
- CURPs, matrículas escolares e identificadores personales auténticos.
- Fotografías, videos y grabaciones de alumnos.
- Domicilios, números de teléfono y correos electrónicos personales.
- Calificaciones, asistencias, reportes de conducta y observaciones pedagógicas individuales.
- Información médica, antecedentes familiares o datos socioeconómicos.
- Documentos de identidad y expedientes personales.
- Contraseñas, tokens de autenticación, claves de API y credenciales de servicio.
- Archivos de exportación (*dumps*), hojas de cálculo locales o respaldos que contengan información personal.

### 7.2. Separación Estricta de Responsabilidades
La arquitectura del sistema debe mantener dividida la custodia de datos según la siguiente delimitación obligatoria:
- **GitHub:** Exclusivamente código fuente ejecutable, definiciones de interfaz de usuario, recursos gráficos institucionales autorizados y catálogos de datos sintéticos o ficticios para pruebas locales.
- **Google Sheets:** Custodia de registros académicos, listas y datos personales en tablas seguras con permisos estrictamente restringidos al personal institucional.
- **Google Drive Privado:** Almacenamiento seguro de fotografías, credenciales y documentos digitalizados bajo permisos restringidos.
- **Google Apps Script:** Capa de seguridad y backend encargada de la autenticación de usuarios, validación rigurosa de perfiles y permisos, y entrega controlada de información en tiempo de ejecución.

### 7.3. Seguridad del Sistema y Control de Acceso
- **Principio de mínimo privilegio:** Cada servicio del backend debe devolver únicamente los datos estrictamente indispensables para la vista solicitada.
- **Validación del lado del servidor:** Los permisos de acceso, edición y cierre deben verificarse indefectiblemente en el servidor (Apps Script), nunca confiando únicamente en controles visuales de la interfaz.
- **Guardias de autenticación:** Toda solicitud de lectura o escritura de datos personales debe rechazar peticiones anónimas o con tokens inválidos.
- **Privacidad multimedia:** Queda prohibido generar enlaces públicos abiertos a fotografías o documentos de los alumnos.
- **Higiene en el cliente:** Prohibido persistir información personal innecesariamente en `localStorage`, cachés de navegador, registros de consola (`console.log`) o mensajes detallados de error.
- **Prohibición de respaldos automáticos con datos reales:** Jamás incrustar padrones escolares reales en el código estático como mecanismo de respaldo (*fallback*) ante contingencias de red.
- **Aislamiento institucional y de grupo:** El sistema debe garantizar que ninguna escuela, ciclo escolar, grupo o tutor pueda consultar o modificar información ajena a su ámbito autorizado.

### 7.4. Pruebas y Desarrollo
- Toda prueba automatizada, fixture, simulación, catálogo semilla o demostración local debe utilizar EXCLUSIVAMENTE datos sintéticos y nombres ficticios evidentes (ej. "ALUMNO DE PRUEBA UNO", CURP "DEMO00000000000000", matrículas genéricas).
- Queda prohibido copiar o volcar datos reales provenientes de Google Sheets o Google Drive a archivos rastreados por Git.

### 7.5. Verificación Previa a Cada Publicación
Antes de preparar o ejecutar cualquier commit, integración de rama o despliegue:
1. Inspeccionar exhaustivamente los archivos nuevos y modificados mediante `git diff` y `git status`.
2. Verificar la ausencia de datos personales reales y patrones oficiales de CURP (`[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d`).
3. Comprobar que los archivos de análisis local, respaldos y credenciales estén excluidos en [.gitignore](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/.gitignore).
4. Si se detecta cualquier dato personal o credencial, abortar y bloquear de inmediato la confirmación/publicación.
5. Notificar al administrador del sistema sobre el hallazgo sin reproducir los datos sensibles en los mensajes o reportes.

### 7.6. Aplicación Permanente y Jerarquía
- Esta regla tiene jerarquía superior y **prioridad absoluta** sobre cualquier requerimiento o instrucción de desarrollo que pudiera comprometer la privacidad.
- Es de observancia obligatoria para todos los desarrollos actuales (incluyendo las etapas de Evaluaciones Trimestrales y el Portal Familiar) y para cualquier futura fase de escalabilidad o arquitectura comercial multiinstitucional.

### 7.7. Protocolo Preventivo de Solicitud y Tratamiento de Información Sensible
**Fecha de formalización:** 08/12/2026  
**Alcance:** Aplicable de forma permanente durante todas las etapas futuras de desarrollo, mantenimiento y soporte (no únicamente durante auditorías).

Antes de solicitar al propietario cualquier captura, documento, archivo, código, registro, resultado de consola o configuración:
- Determinar si puede contener información sensible.
- Advertir al propietario antes de solicitarla.
- Indicar específicamente qué información debe ocultar.
- Solicitar únicamente los datos indispensables.
- Preferir confirmaciones escritas cuando no sea necesaria una captura.
- Utilizar información sintética para pruebas y ejemplos.
- Evitar copiar información sensible al contexto de trabajo cuando no sea indispensable.

Nunca solicitar ni incorporar innecesariamente:
- Contraseñas.
- Tokens de autenticación.
- Claves secretas.
- Claves privadas.
- Credenciales de servicios externos.
- CURP.
- Matrículas reales.
- Información personal de alumnos y familias.
- Fotografías identificables de menores.
- Información académica individualizada.
- Contenido completo de bases de datos reales.

Los identificadores internos de proyectos, hojas de cálculo e implementaciones deberán ocultarse cuando no sean necesarios.

Si se detecta información sensible compartida accidentalmente:
1. Advertir inmediatamente al propietario.
2. No reproducir sus valores.
3. No incorporarlos a Git, documentación, informes, archivos temporales innecesarios ni registros de pruebas.
4. Evaluar el riesgo de exposición.
5. Proponer medidas de contención y corrección.
6. No afirmar que la información ha sido eliminada de sistemas externos sin evidencia.

---

## 8. CUENTA TÉCNICA PERMANENTE DE REVISIÓN DEL PORTAL FAMILIAR
**Fecha de formalización:** 06/12/2026

### Datos de identificación registrados
- **Usuario:** `revisor.tecnico`
- **ID:** `FAM-TECH-001`
- **Alumno virtual:** `TECNICO-DEMO-001`
- **Identificación:** `ALUMNO DE PRUEBAS (REVISIÓN TÉCNICA)`
- **Acceso local:** `http://localhost:5500/?familia=acceso`
- **Indicador de cuenta técnica:** `esCuentaTecnica`

### Reglas permanentes
1. Conservar esta cuenta como herramienta permanente de revisión y desarrollo del Portal Familiar.
2. Considerarla en todas las futuras modificaciones del Portal Familiar.
3. Utilizar exclusivamente información sintética y ficticia.
4. Nunca vincularla con alumnos reales.
5. Nunca almacenar su contraseña, hash, salt o token en `GEMINI.md`, GitHub, código fuente o archivos de pruebas.
6. No eliminarla, duplicarla, restablecer su contraseña, activarla ni desactivarla sin autorización del administrador.
7. Mantener la autenticación original y el aislamiento estricto de información.
8. Toda nueva funcionalidad familiar deberá contemplar datos ficticios compatibles con esta cuenta cuando corresponda.
9. No crear registros académicos ficticios en las hojas de producción.
10. Diferenciar las pruebas simuladas de las pruebas realizadas mediante la cuenta técnica autenticada.
11. Mantener la compatibilidad de esta cuenta en futuras versiones del sistema.
12. No incorporar mecanismos de acceso automático ni contraseñas predeterminadas.

---

## 9. PRINCIPIO PERMANENTE DE DISEÑO ADAPTATIVO, COMPACTACIÓN Y ORGANIZACIÓN DE CARPETA ACADÉMICA
**Fecha de formalización:** 06/12/2026  
**Fecha de ampliación y consolidación (Etapa 8.4.C):** 06/12/2026  
**Fecha de ampliación móvil y legibilidad (Etapa 8.4.F):** 06/12/2026  
**Alcance:** Obligatorio para todas las funcionalidades actuales y futuras de Carpeta Académica en toda la plataforma (sistema docente completo y Portal Familiar, no únicamente Evaluaciones Trimestrales).

> **«No se trata simplemente de reducir el tamaño de la página para el celular, sino de reorganizar los elementos según el dispositivo, sin perder información ni obligar al usuario a desplazarse horizontalmente».**

> **«En computadora, se deberá procurar visualizar la mayor cantidad posible de información de cada pestaña dentro de una sola pantalla, siempre que la naturaleza del contenido lo permita, sin sacrificar la legibilidad ni la funcionalidad».**

### Reglas permanentes
1. Aprovechar el espacio disponible según el dispositivo.
2. Agrupar información y controles relacionados.
3. Reducir espacios internos y externos innecesarios.
4. Mantener una jerarquía visual clara.
5. Compactar títulos y subtítulos sin perder legibilidad.
6. Ajustar el tamaño de los campos según el contenido que reciben.
7. Evitar campos excesivamente grandes para valores numéricos breves.
8. Evitar tarjetas con alturas desproporcionadas.
9. Eliminar espacios blancos sin propósito funcional.
10. Aprovechar la distribución horizontal en computadora.
11. Procurar visualizar la mayor cantidad de información posible en una sola pantalla.
12. Reducir el desplazamiento vertical innecesario.
13. Compactar las barras de herramientas.
14. Compactar las barras de guardado.
15. Evitar que los elementos fijos oculten información.
16. Mantener accesibles las acciones frecuentes.
17. Reorganizar tablas, tarjetas, formularios y menús según el dispositivo.
18. Adaptar las interfaces a orientación vertical y horizontal.
19. Conservar la misma información y funcionalidades en todos los dispositivos.
20. Evitar el desplazamiento horizontal de toda la página.
21. Permitir desplazamiento interno únicamente en matrices especializadas que realmente lo requieran.
22. Mantener controles táctiles adecuados, procurando áreas de interacción de al menos 44 × 44 píxeles CSS.
23. Evitar tipografías excesivamente pequeñas.
24. No ocultar información importante para conseguir una interfaz compacta.
25. No repetir información innecesariamente.
26. Utilizar navegación secundaria cuando una pestaña contenga múltiples categorías extensas.
27. Mostrar estados de carga reales y evitar mensajes prematuros de información faltante.
28. Mantener una identidad visual coherente en toda la plataforma.
29. Reutilizar componentes existentes antes de crear otros nuevos.
30. Evitar versiones independientes de una misma interfaz para cada dispositivo.
31. Conservar el contexto del usuario al cambiar de orientación o tamaño de pantalla.
32. No generar solicitudes innecesarias al servidor por cambios exclusivamente visuales.
33. Mantener accesibilidad, seguridad y funcionalidad como prioridades.
34. Verificar visualmente las interfaces antes de declarar concluida una mejora.
35. No reconstruir módulos funcionales cuando sea suficiente reorganizar sus componentes.
36. Priorizar la información principal sobre controles secundarios o repetitivos.
37. No confundir compactación visual con reducción indiscriminada del tamaño de letra.
38. Aumentar la legibilidad de textos importantes en pantallas pequeñas reduciendo espacios vacíos, bordes innecesarios y elementos repetitivos.
39. Reemplazar grupos numerosos de botones de filtro por selectores desplegables compactos cuando ahorren espacio y mejoren la claridad.
40. Mostrar calendarios semanales escolares (lunes a viernes) en una sola fila aprovechando todo el ancho disponible, evitando que el último día baje a una segunda fila.
41. Eliminar leyendas o escalas redundantes cuando la valoración visible ya sea clara por sí misma mediante texto y color.
42. No mostrar letras de códigos internos (como E, B, R, A) al usuario final cuando exista una descripción clara y completa.
43. Eliminar contadores numéricos innecesarios cuando no aporten valor directo al usuario.
44. En listados de indicadores o conceptos con valoración, utilizar filas compactas con texto a la izquierda y valoración alineada a la derecha, usando divisores sutiles y alternancia ligera de color de fondo para facilitar la lectura.
45. Verificar siempre en dispositivos móviles que los encabezados fijos no oculten ni se superpongan sobre información importante.
46. Procurar que los contenidos principales sean visibles desde la primera pantalla, reduciendo el desplazamiento vertical innecesario.
47. Considerar las pruebas en dispositivos físicos reales como referencia prioritaria para refinar la experiencia de usuario.

### Computadora
- Aprovechar el espacio horizontal y distribuir la información en columnas equilibradas.
- Mostrar tablas completas cuando el espacio lo permita y compactar barras de herramientas y guardado.
- Facilitar la navegación con teclado y ratón.
- Evitar componentes excesivamente anchos o altos y reducir desplazamientos verticales innecesarios.
- Procurar visualizar la mayor cantidad posible de información de cada pestaña en una sola pantalla sin sacrificar legibilidad ni funcionalidad.

### Tableta
- Adaptar la distribución al espacio disponible y aprovechar las orientaciones vertical y horizontal.
- Utilizar navegación lateral en orientación horizontal cuando exista espacio suficiente y cuadrículas compactas en orientación vertical.
- Facilitar la interacción táctil evitando que los controles queden demasiado juntos.

### Celular
- Reorganizar la información según la prioridad de consulta mediante distribuciones verticales y navegación secundaria compacta de dos columnas (sin menús laterales permanentes).
- Adaptar tablas y formularios a fichas legibles sin perder datos ni provocar desplazamiento horizontal de toda la página.
- Facilitar el uso táctil (>= 44 × 44 píxeles CSS), evitar encabezados excesivamente grandes y mantener visibles y accesibles los controles importantes sin que el teclado virtual los oculte.
- No limitarse a reducir el tamaño de fuentes y componentes.

Cuando una herramienta especializada del sistema docente requiera una matriz amplia, conservar sus funcionalidades y limitar el desplazamiento horizontal exclusivamente a su contenedor interno, sin que afecte a toda la página.

**«Un mismo sistema, una misma información, una experiencia adaptada a cada dispositivo».**

---

## 10. REGLAS PERMANENTES DE CARGA, NAVEGACIÓN Y RENDIMIENTO DE CARPETA ACADÉMICA
**Fecha de formalización (Etapa 8.4.E):** 06/12/2026  
**Alcance:** Obligatorio para todas las futuras mejoras de toda la plataforma Carpeta Académica (sistema docente y Portal Familiar).

> **«La información debe consultarse cuando sea necesario, reutilizarse mientras continúe siendo válida y actualizarse automáticamente cuando corresponda, sin obligar al usuario a realizar acciones innecesarias».**

### Reglas permanentes de carga y rendimiento
1. La información deberá mostrarse automáticamente cuando esté disponible.
2. El usuario no deberá cambiar de pestaña para actualizar una interfaz.
3. Evitar solicitudes duplicadas e innecesarias.
4. Reutilizar información autorizada y vigente durante la sesión.
5. Mantener mecanismos adecuados de actualización e invalidación.
6. No confundir información pendiente de carga con ausencia de registros.
7. Gestionar correctamente las respuestas asíncronas.
8. Evitar que respuestas antiguas sobrescriban información reciente.
9. Mantener estados de carga y error claros.
10. No bloquear toda una interfaz por información secundaria.
11. Medir el rendimiento antes de declarar una optimización exitosa.
12. Distinguir mediciones reales, simuladas y estimadas.
13. No sacrificar seguridad ni integridad de información para mejorar velocidad.
14. Limpiar información sensible al finalizar la sesión.
15. Priorizar soluciones compartidas antes de duplicar lógica.

---

## 11. REGLAS PERMANENTES DEL ENTORNO DE DESARROLLO Y VALIDACIÓN MULTIDISPOSITIVO
**Fecha de formalización:** 06/12/2026  
**Alcance:** Obligatorio para todas las mejoras presentes y futuras de Carpeta Académica durante el desarrollo y la validación local.

> **«Toda mejora de Carpeta Académica deberá estar disponible para su validación local multidispositivo antes de autorizar su publicación».**

### Reglas permanentes
1. Toda mejora deberá contar con un entorno local de validación.
2. El propietario podrá revisar los cambios sin publicarlos en Internet.
3. El entorno deberá facilitar las pruebas desde computadora, tableta y celular.
4. Antigravity deberá verificar y preparar automáticamente el servidor al finalizar cada implementación.
5. Las direcciones de acceso deberán incluirse en cada informe de entrega.
6. La dirección IP deberá detectarse dinámicamente.
7. No deberán iniciarse servidores duplicados.
8. No deberá exponerse información privada ni archivos internos.
9. El acceso mediante red local deberá limitarse a las sesiones autorizadas de pruebas.
10. Las pruebas autenticadas deberán utilizar una conexión segura.
11. Las pruebas mediante HTTP deberán limitarse a datos sintéticos sin credenciales reales.
12. No se deberán abrir puertos hacia Internet.
13. No se deberá desactivar el firewall.
14. No se deberán utilizar túneles públicos sin autorización expresa.
15. No se deberán publicar cambios en GitHub Pages únicamente para realizar pruebas.
16. El propietario deberá poder desactivar fácilmente el acceso desde la red privada.
17. Las pruebas automatizadas no sustituyen completamente la validación en dispositivos físicos.
18. Conservar las reglas anteriores de seguridad, privacidad, documentación, diseño y rendimiento.

### Procedimiento automático obligatorio al concluir cada mejora
1. Verificar el estado del servidor local (`node scratch/local_server.js --status`).
2. Iniciarlo si no está activo y activar el modo multidispositivo seguro (`--lan --https`) durante la sesión autorizada de desarrollo y validación.
3. Detectar dinámicamente la dirección IPv4 vigente y verificar la disponibilidad del puerto (`5500`).
4. Comprobar que se sirvan los archivos actualizados y que permanezcan bloqueados los recursos privados o internos.
5. Verificar el acceso desde `localhost` y desde la interfaz de red privada.
6. Mantener el servidor disponible durante la validación del propietario.
7. Incluir obligatoriamente en cada informe de entrega la sección **Entorno de validación multidispositivo** (estado del servidor, IPv4 vigente, puerto, direcciones de computadora/docente/Portal Familiar, estado HTTPS, verificaciones, limitaciones e instrucciones para desactivar el acceso de red privada).

---

## 12. CIERRE FUNCIONAL DE LA ETAPA 8 Y ESTADO DE VALIDACIÓN
**Fecha de registro:** 06/12/2026  
**Commit de referencia de cierre:** `b523eab` (`desarrollo-7b2`)  
**Implementación activa de Apps Script:** `v46`

### Confirmaciones registradas por el propietario
- Validación funcional en computadora aprobada.
- Validación física en Samsung Galaxy A55 5G aprobada.
- 12 de 12 verificaciones visuales de la Etapa 8.4.F satisfactorias.
- 7 de 7 verificaciones autenticadas desde Google Chrome satisfactorias.
- Certificado CA local instalado en el dispositivo móvil.
- Conexión HTTPS reconocida como segura por Google Chrome.

### Pendientes registrados (no bloqueantes para Etapa 9)
- Validación física en tableta aplazada por decisión del propietario.
- Compatibilidad del certificado con Brave pendiente.
- Verificación independiente de la huella digital del certificado pendiente.

---

## 13. ESTÁNDAR DE INGENIERÍA DE SOFTWARE DE CARPETA ACADÉMICA
**Fecha de formalización (Etapa 9.2.A):** 07/12/2026  
**Alcance:** Obligatorio para todas las modificaciones futuras del sistema (Apps Script, JavaScript Vanilla, HTML, CSS, pruebas y documentación). Se integra con las Secciones 1 a 12 sin eliminar restricciones previas ni generar contradicciones.

### 13.1. Principios profesionales obligatorios (aplicación razonada, sin sobreingeniería)
1. **DRY:** evitar duplicidades reales y reutilizar funciones existentes tras consultar el inventario técnico.
2. **KISS:** preferir soluciones sencillas, legibles y comprensibles frente a abstracciones innecesarias.
3. **YAGNI:** no implementar funcionalidades ni capas especulativas no solicitadas.
4. **SOLID:** aplicar sus principios de forma pragmática cuando mejoren la modularidad en JavaScript Vanilla / Apps Script.
5. **Clean Code:** mantener código claro, consistente, bien nombrado y mantenible.
6. **Clean Architecture:** separar progresivamente presentación, comunicación, seguridad, lógica académica, acceso a datos y almacenamiento.
7. **Separation of Concerns:** delimitar claramente las responsabilidades de cada archivo y módulo.
8. **Single Source of Truth:** establecer una única fuente autoritativa para cada tipo de información y regla.
9. **Privacy by Design:** incorporar la protección de datos personales desde el diseño (en armonía con la Sección 7).
10. **Security by Design:** incorporar autenticación, autorización y validación de servidor desde el desarrollo.
11. **Fail Secure:** rechazar operaciones no autorizadas y proteger los datos ante errores o estados incompletos.
12. **Refactoring:** mejorar la estructura interna progresivamente sin alterar el comportamiento esperado.
13. **Version Control:** mantener trazabilidad limpia en Git sin publicar sin autorización (Sección 5).
14. **Automated Testing:** comprobar cada modificación mediante pruebas proporcionales a su riesgo (sin auditorías integrales tras cambios menores).
15. **Performance Engineering:** medir antes y después de optimizar, diferenciando mediciones reales, locales, simuladas y estimadas (Sección 10).
16. **Scalability:** evitar nuevas dependencias fijas a un único alumno, docente, grupo o escuela, preparando el crecimiento futuro sin reescribir el esquema actual.
17. **Observability:** facilitar la detección de errores y cuellos de botella mediante métricas técnicas anonimizadas, jamás exponiendo PII ni secretos.
18. **Accessibility:** garantizar interfaces comprensibles, accesibles y adaptables en computadora, tableta y celular (Sección 9).

> **Regla anti-burocracia:** evitar la sobreingeniería, las abstracciones artificiales y la creación de archivos únicamente para aparentar una arquitectura compleja.

### 13.2. Evolución armonizada del estándar de documentación (actualización de la Sección 6)
**Qué cambió respecto a la Sección 6 y por qué:** se conserva íntegro el mandato de encabezados, separadores numerados, JSDoc e historial acumulativo de la Sección 6, precisando cinco criterios prácticos para evitar inflación burocrática y mantener documentación verificable:
- **Fechas reales:** no inventar fechas, autores ni antecedentes; cuando no pueda comprobarse una fecha histórica, escribir exactamente «Fecha histórica no verificada» (equivalente actualizado de «Fecha de creación no registrada»).
- **Separadores adaptados a responsabilidades reales:** usar bloques numerados (`// 01. ...`, `// 02. ...`) acordes al archivo concreto, sin imponer secciones artificiales vacías.
- **JSDoc proporcional:** obligatorio y completo (`@param`, `@returns`, `@throws`, dependencias, efectos secundarios, reglas de seguridad y decisiones técnicas — priorizando el *por qué*) en funciones relevantes; breve en utilidades triviales; evitar comentarios que repitan literalmente el código.
- **Historial sin código muerto:** conservar el historial detallado en `CHANGELOG.md` y Git; dejar en cada archivo únicamente la trazabilidad necesaria para comprenderlo; **nunca** conservar grandes bloques de código eliminado como comentarios.
- **Registro de comandos y archivos JSON:** registrar los comandos ejecutados (propósito, resultado, errores y correcciones, sin secretos ni PII) en el informe técnico de cada etapa, no dentro de funciones. Documentar `appsscript.json` y otros archivos JSON externamente (en `docs/INVENTARIO_TECNICO.md`) sin agregar comentarios que rompan su sintaxis JSON.

### 13.3. Reglas del inventario maestro y reutilización de funciones
- Antes de crear cualquier función nueva, es obligatorio consultar [docs/INVENTARIO_TECNICO.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/docs/INVENTARIO_TECNICO.md) y buscar una implementación reutilizable existente.
- No fusionar funciones únicamente porque tengan nombres o estructuras similares; verificar antes diferencias de seguridad, validación, concurrencia (`ScriptLock` vs `DocumentLock`), compatibilidad y efectos secundarios.
- Preferir generación automatizada del inventario para evitar documentos obsoletos.

### 13.4. Organización progresiva de CSS y HTML
Orden de referencia por responsabilidades al estructurar o mantener estilos:
1. Variables y colores · 2. Tipografías · 3. Configuración general · 4. Distribución y navegación · 5. Encabezados · 6. Botones · 7. Formularios · 8. Tablas · 9. Tarjetas · 10. Ventanas emergentes · 11. Componentes específicos de módulo · 12. Estados visuales · 13. Accesibilidad · 14. Computadora · 15. Tableta · 16. Celular.
- **Prohibido** mover reglas CSS indiscriminadamente si ello altera orden, especificidad o cascada.
- **Prohibido** cambiar selectores, clases, IDs o eventos únicamente por estética organizativa.
- Conservar siempre código fuente legible y documentado; no introducir procesos de compilación innecesarios sin justificar beneficio medible.

### 13.5. Distribución de la documentación
- `README.md` (cuando corresponda): descripción general, arquitectura e instalación.
- `GEMINI.md`: reglas permanentes de desarrollo (fuente única de normas).
- `CHANGELOG.md`: historial de cambios por etapa (mejoras, correcciones, sustituciones, eliminaciones y commits).
- `docs/INVENTARIO_TECNICO.md`: inventario maestro de archivos, funciones, dependencias y documentación externa de JSON.
- Código fuente: propósito, secciones y decisiones técnicas relevantes.
- Git: trazabilidad exacta de modificaciones.
- Informes técnicos de etapa: comandos, pruebas, métricas y resultados.

### 13.6. Arquitectura objetivo en 6 capas (evolución progresiva)
1. **Capa de presentación:** HTML, CSS y JavaScript de vistas.
2. **Capa de comunicación:** API, enrutador `doPost`, transporte cliente y contratos de solicitud/respuesta.
3. **Capa de seguridad:** autenticación, autorización, validación Zero-Trust y aislamiento institucional/familiar.
4. **Capa de lógica académica:** asistencia, evaluaciones trimestrales, calificaciones, directorio, pagos, inscripciones, registro diario y reportes.
5. **Capa de acceso a datos:** operaciones centralizadas, memoizadas por ejecución y controladas sobre Google Sheets y Google Drive.
6. **Capa de almacenamiento:** Google Sheets privado y Google Drive privado (nunca datos reales incrustados en código ni GitHub).

### 13.7. Metodología permanente de desarrollo (13 pasos)
1. Comprender los requisitos.
2. Consultar `GEMINI.md`.
3. Revisar el inventario técnico (`docs/INVENTARIO_TECNICO.md`).
4. Buscar funciones existentes reutilizables.
5. Identificar dependencias y riesgos.
6. Diseñar una solución proporcional a la necesidad.
7. Implementar únicamente el alcance autorizado.
8. Documentar las modificaciones.
9. Ejecutar pruebas focalizadas proporcionales al riesgo (la auditoría integral permanece reservada a la Etapa 10).
10. Verificar privacidad e integridad.
11. Registrar los cambios en Git cuando corresponda.
12. Preparar la validación multidispositivo del propietario.
13. Solicitar autorización expresa antes de publicar o desplegar.

### 13.8. Definition of Done (Definición de una mejora terminada)
Una mejora se considera **técnicamente terminada** únicamente cuando:
1. Cumple los requisitos autorizados.
2. Reutiliza funciones existentes cuando corresponda.
3. No introduce duplicidades injustificadas.
4. Respeta la arquitectura del sistema y las reglas de `GEMINI.md`.
5. Mantiene código legible y documentado conforme a la Sección 13.2.
6. Protege los datos personales (Sección 7).
7. Preserva la integridad de los registros.
8. Supera las pruebas proporcionales a su riesgo (0 excepciones no capturadas en navegador).
9. No introduce regresiones injustificadas de rendimiento.
10. Conserva las funcionalidades anteriores.
11. Registra los cambios realizados (`CHANGELOG.md` / historial / commit local).
12. Identifica claramente las limitaciones y verificaciones pendientes.
13. Está preparada para validación del propietario en el entorno multidispositivo local.

> **Distinción obligatoria de estados:** diferenciar siempre entre *implementación terminada*, *validación técnica*, *aceptación del propietario* y *publicación efectiva*.

### 13.9. Confirmaciones de cierre de la Etapa 9.2.A (07/12/2026)
- **Columna `numeroLista` confirmada:** el propietario confirmó en Google Sheets que la hoja `Alumnos` tiene la columna S (19) poblada sin duplicados para los alumnos activos; `InstalacionNumeroLista4a.gs` queda clasificado como instalador cumplido candidato a retiro seguro previa autorización.
- **Manifiesto `appsscript.json` documentado:** los parámetros vigentes del editor (`America/Cancun`, `V8`, `STACKDRIVER`, `USER_DEPLOYING`, `ANYONE_ANONYMOUS`, sin `oauthScopes` explícitos) constan externamente en [docs/INVENTARIO_TECNICO.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/docs/INVENTARIO_TECNICO.md).
- **Saneamiento pendiente de autorización:** siguen pendientes de autorización el retiro de `InstalacionNumeroLista4a.gs`, `Index.html`/`Scripts.html`/`styles.html` y la depuración de copias `.txt` históricas.
- **Retiro controlado de Supabase ejecutado en entorno local (07/12/2026):** se retiró definitivamente el conector experimental (`js/core/supabase-client.js`), su biblioteca CDN (`@supabase/supabase-js@2`), su panel y botones en `index.html`, sus dos acciones en `js/core/navigation.js` y sus referencias en `sw.js` (`carpeta-academica-v3.3`), conservando íntegramente Google Sheets y Apps Script v46 como única infraestructura académica vigente. Se actualizó la descripción de `js/core/state-api.js` en la Sección 1 para reflejar este retiro. Las evidencias documentales del bloqueo preventivo (5 tablas con políticas anónimas eliminadas y privilegios revocados, `alumnos` con 35 registros, 0 usuarios en `auth.users`, 0 buckets y 0 peticiones `/rest/v1/` en las últimas 24 h, reconociendo que ello no descarta posibles accesos históricos anteriores) se conservan íntegras en [CHANGELOG.md](file:///c:/Users/Polledo/Documents/GitHub/carpeta-academica-4a/CHANGELOG.md).
- **Publicación selectiva en producción aprobada y verificada (07/12/2026 · `main`: `8f8e179` sobre `2fcda5a`):** tras la aprobación de las 14 verificaciones físicas del propietario y la confirmación del servidor HTTPS local en Google Chrome y Brave, se publicó exclusivamente el retiro de Supabase en `origin/main` (4 archivos: eliminación de `js/core/supabase-client.js` y ajustes puntuales en `index.html`, `js/core/navigation.js` y `sw.js` a `carpeta-academica-v3.3`, sin fusionar `desarrollo-7b2` ni alterar Apps Script v46). La verificación CDP post-publicación en `https://polledonievesm.github.io/carpeta-academica-4a/` resultó `PASS` (`supabase-client.js` en HTTP `404`, `12/12` vistas docentes y Portal Familiar operativos, `0/92` solicitudes a Supabase, `0` excepciones JavaScript y comprobación de privacidad limpia).
- **Cierre técnico de la Etapa 9.2.A y estado de contención del incidente (07/12/2026):** el propietario confirmó la aprobación de las **5/5 verificaciones físicas en producción**, el resguardo privado de las evidencias fuera del repositorio, la verificación de las **5 tablas de Supabase con RLS habilitado, 0 políticas y permisos comprobados bloqueados**, la ausencia de solicitudes a la API REST (`/rest/v1/`) durante las últimas 24 horas consultadas —dejando constancia expresa de que dicha ventana **no descarta accesos históricos previos ni permite descartar de forma concluyente extracciones anteriores**— y la elaboración del informe confidencial de uso institucional (conservado en privado fuera de GitHub y del repositorio). Se declara **concluido el componente técnico de la Etapa 9.2.A**; permanecen abiertos únicamente el seguimiento/valoración institucional y la eliminación definitiva del proyecto externo de Supabase (sujeta a autorización expresa), sin que esta acción pendiente bloquee el avance hacia las siguientes etapas de optimización.

### 13.10. Instrumentación opt-in de rendimiento — Etapa 9.2.B (07/12/2026)
- **Política permanente de observabilidad sin PII:** toda instrumentación de rendimiento (Frontend en `js/core/perf-telemetry.js` y Backend en `Database.gs`/`Api.gs`) deberá permanecer **desactivada por defecto**, operar exclusivamente mediante **listas permitidas (allowlists)** de acciones, tablas, vistas y códigos de error, jamás almacenar métricas en `localStorage`/`sessionStorage` ni crear hojas nuevas en Google Sheets, y limpiarse automáticamente al cerrar o cambiar de sesión.
- **Doble cerrojo Fail-Secure en servidor:** la telemetría del backend requiere simultáneamente `PropertiesService('CARPETA_PERF_TRACE') === '1'`, bandera explícita `__perfTrace` y verificación en servidor de sesión docente o cuenta técnica (`revisor.tecnico`), rechazando siempre rutas anónimas, banderas falsificadas y cuentas familiares reales.
- **Estado 9.2.B.3 — Cierre oficial y validación física de Apps Script `v47` (08/12/2026):** el propietario confirmó la actualización completa de los 8 archivos en Apps Script y el despliegue exitoso de **`v47`** el `08/12/2026` a las `8:55 a. m.` conservando la misma implementación `/exec`, con la telemetría **desactivada por defecto** (`CARPETA_PERF_TRACE` ausente/inactiva) y con **`11/11` pruebas físicas aprobadas** (inicio de sesión docente, carga de los 35 alumnos, pase de lista diario, pase de lista mensual, registro diario, calificaciones, Evaluaciones Trimestrales, directorio familiar, pagos, Portal Familiar con cuenta técnica `revisor.tecnico` y cierre de sesión). Se declara concluida y validada físicamente la Etapa `9.2.B.3`.
- **Cierre de intervención preventiva de seguridad (08/12/2026):** el propietario ejecutó satisfactoriamente la rotación preventiva de `ATTENDANCE_AUTH_SECRET` (`7/7` comprobaciones posteriores aprobadas), conservando sin cambios `ATTENDANCE_AUTH_SALT` y las contraseñas docentes/familiares, invalidando las sesiones anteriores y verificando el acceso docente y familiar sin valores secretos en el repositorio.
- **Estado 9.2.B.4 — Cierre oficial de la Línea Base de Rendimiento (09/12/2026):** completada y consolidada la línea base cuantitativa oficial sobre Apps Script **`v47`** con **`61/61` muestras satisfactorias** (`33` docentes reales en 4 sesiones + `28` del Portal Familiar técnico `revisor.tecnico` en bloques F1 y F2), **`12/12` sondas docentes de seguridad aprobadas**, **`2/2` verificaciones técnicas en servidor aprobadas** (separadas de las muestras de rendimiento), **`0` escrituras instrumentadas**, **`0` bloqueos** y **`0` hallazgos de privacidad** en los 6 archivos sanitizados (conservados fuera de Git y del servidor web). `CARPETA_PERF_TRACE` quedó desactivada con valor `0`. Hallazgos confirmados prioritarios: bucle $O(\text{días}\times N)$ en `AttendanceMonthly.gs:attendanceMonthlyComputeDateVersion_` (`13.40 s` med), lecturas redundantes vía `Database.gs:readRows_` (`EvalVersiones` 4×, `EvalConfig` 2×, `CuentasFamilia` 2×), lecturas redundantes en `AttendanceLegacy.gs` (`Alumnos` 3×, `Configuración` 2×) y sobre-extracción de `Evaluaciones` sin filtro en `AcademicV2.gs:getDailyActivities_` (`167.5 KB`). Incidencias menores registradas para revisión posterior (HTTP `403` de `favicon.ico` en servidor local, errores previos de `sw.js`, meta `apple-mobile-web-app-capable` obsoleta y primer intento de F1 detenido por `perf=1**`).
- **Estado 9.2.C — Implementación local y ajustes finales pre-instalación de `Database.gs` (`v48` candidata definitiva, 09/12/2026 — sin desplegar):** implementada y endurecida en local (`scratch/v48_entregables/` y copias versionadas en `desarrollo-7b2`) la memoria temporal de lecturas por ejecución exclusivamente en RAM (`__DB_REQ_CTX__`), con aislamiento por ID de documento (`docId||sheetName`), clones defensivos preservadores de tipos (`dbCloneValue_`, sin `JSON.stringify`), invalidación antes y después de todas las primitivas de escritura/migraciones y descarte inmediato al adquirir bloqueos (`dbReqCacheInvalidateOnLock_`). Ajustes finales pre-instalación aplicados: (1) exclusión permanente Fail-Secure en `DB_REQ_CACHE_SECURITY_BYPASS_TABLES_` de **ambas** denominaciones `'Configuracion'` (esquema oficial `Database.gs`) y `'Configuración'` (hoja heredada `AttendanceLegacy.gs`) junto con `CuentasFamilia` y demás tablas sensibles; (2) reducción estricta de `DB_REQ_CACHE_ALLOWED_ACTIONS_` a las **8 acciones de la línea base 9.2.B.4 verificadas sin escrituras implícitas** (`getInitialData`, `getDayData`, `getMonthAttendanceGrid`, `getDailyActivities`, `getTrimesterEvaluationBundle`, `getObservationRecords`, `getFamilyEvaluationsPortalData`, `getFamilyPublishedReportForPdf`), excluyendo preventivamente `getFamilyPortalInitialData` y `getFamilyAcademicPeriodData` por invocar `gradesFamilyAcademicPeriod_()` → `gradesEnsure_()` en cuentas familiares reales, con mapas sin prototipo (`Object.create(null)` + `dbHasOwnTrue_`) y eliminación definitiva de `forceAllowForTest` en producción; y (3) ciclo de vida completo protegido en `try/finally` dentro de `Api.gs:perfExecuteAuthorizedBridge_` con limpieza independiente de telemetría y caché. Validada con **`20/20` pruebas focalizadas y de regresión Node/VM** (`T01`–`T17` + `T18`–`T20`), sintaxis `5/5 OK`, respaldos `v47` intactos y paridad exacta `v47` vs `v48` (en simulación: `EvalBundle T1` `12 → 8` lecturas, `EvalBundle T2` `8 → 5` lecturas; rutas familiares de Evaluaciones conservan `4 → 4` con `3` omisiones de seguridad). **Pendiente de autorización expresa para instalación manual y despliegue de `v48`.**

- **Estado 9.2.C — Cierre oficial y comparación definitiva `v47` vs. `v48` (12/12/2026):** desplegada `v48` y medido el bloque `carpeta-92c-v48-docente-bloque-2c.json` (colector `9.2.C-r5`; `8/8` muestras satisfactorias, `5` T2 + `3` T1; sondas de seguridad `3/3` `PASS`; `0` escrituras, `0` esperas de bloqueo, `0` errores; sin datos personales; `CARPETA_PERF_TRACE = 0`). **Objetivos cumplidos:** `getTrimesterEvaluationBundle` T1 `12 → 8` lecturas (`-33.3 %`) y T2 `8 → 5` (`-37.5 %`), con respuestas lógicas idénticas (`357 405 B` y `1 300 B`). **Latencia sin mejora demostrable:** T2 mediana cliente `-5.2 %` y servidor `-1.2 %` (dentro del IQR); T1 mediana `+9.3 %` cliente y `+19.4 %` servidor con `n=3` y variabilidad de Apps Script/Sheets (tablas sin cambio también más lentas); lectura de tablas optimizadas `-48 %` a `-57 %`. Cambios de volumen académico entre el 09 y el 12/12 no verificables con las métricas exportadas. No se reportan métricas `reqCache*` ni P95. Informe: `docs/etapa_9_2_c_comparativo_v47_v48.md`.
- **Estado 9.2.D.2 — Implementación local de filtros `batchId`-first y respuesta compacta (`compact: true`) (12/12/2026 — commit `2689925`, sin desplegar):** implementadas localmente en `EvaluacionesTrimestrales.gs.txt` y `js/vistas/evaluaciones-trimestrales.js` las optimizaciones 1, 3, 4 y 5 del diagnóstico 9.2.D (reordenamiento `batchId`-first, modo opcional `compact: true` que omite `mensajesAgrupados`/`mensajesPorSlot`/`mensajes[]` duplicados y proyecta `desempeno`, `calificaciones` y `mensajes`, preservando intacto el contrato por defecto y la compatibilidad bidireccional con `v48`). Validadas con `5/5` pruebas focalizadas (incluyendo paridad real de hidratación en Chrome Headless CDP con `0` excepciones y benchmark sintético Node/V8 para 6/30/100 versiones: `-67.4 %` a `-60.9 %` en bytes) + `20/20` regresión 9.2.C.
- **Estado 9.2.D.3 — Materialización selectiva de filas en `Database.gs` (12/12/2026 — commit `58d5e8f`, sin desplegar):** implementado `options.rawFilter(headers, colIndexByName)` en `Database.gs:readRows_` (con respaldo automático a materialización completa ante columnas faltantes o excepciones durante el predicado, `D3_T6`) y `evalMakeBatchRawFilter_` exclusivamente para `getTrimesterEvaluationBundle` (`EvalActividades`, `EvalCalificaciones`, `EvalDesempeno`, `EvalMensajes`), sin almacenar resultados parciales en `__DB_REQ_CTX__`. Validado con `6/6` pruebas 9.2.D.3 + `5/5` 9.2.D.2 + `20/20` 9.2.C (`-83.2 %` a `-98.8 %` en celdas serializadas en benchmark sintético 6/30/100 versiones).
- **Estado 9.2.D.4 — Carga diferida del historial de Evaluaciones Trimestrales (12/12/2026 — commit `a52786f`, sin desplegar):** implementado `payload.includeHistory === false` en `getTrimesterEvaluationBundle` (conservando `version`, `batchIdVigente`, `publicacionVigente`, `historialDeferred: true` y `historialCount`; contrato intacto sin la opción) y gestión bajo demanda sobre `getEvaluationHistory` en `js/vistas/evaluaciones-trimestrales.js` (estados `idle`/`loading`/`loaded`/`empty`/`error`, deduplicación de solicitudes, descarte de respuestas obsoletas e invalidación tras guardado/cierre/reapertura/publicación; retrocompatible con `v48`). Validado con `3/3` pruebas 9.2.D.4 (CDP `0` excepciones; payload inicial constante `~185 KB`, `-70.8 %` a `-74.2 %` vs `v48`).
- **Estado 9.2.D.5 — Reutilización segura de bundles en cliente (12/12/2026 — commit `c158943`, sin desplegar):** implementada en `js/vistas/evaluaciones-trimestrales.js` caché exclusivamente en RAM (`bundleCacheByScope`) aislada por `usuario::sessionGen::ciclo::grupo::T{n}` (0 `localStorage`/`sessionStorage`/`IndexedDB`/`SW`), con TTL proporcional al estado del trimestre (`180 s` publicado, `120 s` cerrado, `45 s` abierto/en corrección, `30 s` vacío), deduplicación concurrente, actualización explícita, invalidación automática, protección de borradores `isDirty` y limpieza total en cierre de sesión.
- **Estado 9.2.D.6 — Validación integral y preparación de `v49` candidata (12/12/2026 — sin desplegar):** aplicadas 3 correcciones focalizadas en `js/vistas/evaluaciones-trimestrales.js` (TTL `45 s` para `en_correccion` con prioridad sobre `publicado`/`cerrado`, recarga forzada `{ force: true }` + invalidación de historial en botón UI `eval-refresh`, e invalidación en `saveConfig()`). Preparados los 2 entregables `.gs` completos modificados respecto a `v48` en `scratch/v49_entregables/` (`Database.gs` y `EvaluacionesTrimestrales.gs`) junto con `js/vistas/evaluaciones-trimestrales.js`, con sintaxis `OK`, `0` PII y **`51/51`** verificaciones acumuladas `PASS` (incluyendo compatibilidad bidireccional `v48`/`v49` y validación autoritativa de permisos/versión/cierres en servidor). `CARPETA_PERF_TRACE = 0`; **en espera de autorización expresa del propietario para instalar `v49`.**
- **Estado 9.2.D — Cierre oficial (13/12/2026 — Apps Script `v49` + GitHub Pages `8aca77e`, `CARPETA_PERF_TRACE = 0`):** etapa **9.2.D — Optimización de Evaluaciones Trimestrales** cerrada oficialmente con `51/51` pruebas sintéticas, `14/14` pruebas físicas en localhost, `21/21` pruebas físicas en GitHub Pages (docente PC `9/9`, Portal Familiar PC `5/5`, celular `7/7`), `8/8` muestras reales de rendimiento (`v48 → v49`: T1 cliente `9.112 → 5.0162 s`, T1 servidor `7.168 → 3.172 s`, T2 cliente `4.938 → 4.0864 s`, T2 servidor `2.787 → 1.859 s`, payload T1 `357 405 → 262 408 bytes`, lecturas `T1=8`/`T2=5`, primera carga T1 `5 960.8 ms`, repetida `105.2 ms` con `0 RPC`, `8` operaciones UI en `3 RPC`) y `3/3` sondas de seguridad `PASS`. Service Worker `v3.4` (`carpeta-academica-v3.4`) con purga exclusiva por prefijo. Incidencia de GitHub Pages (`#70` `49159455461`, rechazo `HTTP 409`) recuperada vía API (`HTTP 201`, ejecución `#71` `49178670975` en `33 s`). Transición preparada hacia **9.2.E — Optimización de Directorio y Portal Familiar** (en espera de autorización).

---

## 8. PROTOCOLO DE RECUPERACIÓN DE GITHUB PAGES

### 8.1. Antecedente histórico
- **Fecha:** 13 de diciembre de 2026.
- **Repositorio:** `polledonievesm/carpeta-academica-4a`.
- Último commit publicado anteriormente: `8f8e179`.
- Commit afectado: `8aca77e`.
- Ejecución bloqueada: `#70` (`49159455461`).
- `build` exitoso; `deploy` fallido con mensaje literal: `Deployment failed, try again later.`
- Reintento congelado en `queued` sin trabajos (`jobs: []`).
- Cancelación forzada rechazada con `HTTP 409`.
- La causa interna exacta no pudo confirmarse.

### 8.2. Solución aplicada exitosamente
Se solicitó una nueva publicación independiente mediante la API oficial de GitHub Pages.

Comando utilizado en PowerShell:

```powershell
& 'C:\Program Files\GitHub CLI\gh.exe' api --include -X POST repos/polledonievesm/carpeta-academica-4a/pages/builds
```

Resultados:
- `HTTP 201 Created`.
- Nueva ejecución `#71` (`49178670975`).
- Publicación exitosa en `33` segundos.
- Estado de Pages: `built`.
- Commit publicado: `8aca77e`.
- Caché publicada: `carpeta-academica-v3.4`.
- Cero errores de consola durante la carga inicial.
- Cero modificaciones de código, cero commits adicionales y cero `push`.
- Apps Script `v49` y Google Sheets intactos.
- La ejecución `#70` permaneció bloqueada, pero permitió la publicación independiente.

### 8.3. Procedimiento obligatorio ante casos similares
Antes de modificar código o configuraciones:
1. Verificar el estado de GitHub Pages y Actions.
2. Identificar el último commit publicado y el pendiente.
3. Recuperar los registros autenticados del fallo.
4. Diferenciar errores de `build` y `deploy`.
5. Verificar permisos, configuración e incidencias.
6. Comprobar si existen ejecuciones bloqueadas.
7. Confirmar que la versión pendiente está aprobada.
8. Evaluar la compatibilidad del endpoint oficial.
9. Solicitar autorización expresa antes de publicar.
10. Ejecutar una única solicitud `POST` autorizada.
11. Monitorear cada 30 segundos durante un máximo inicial de 10 minutos.
12. Verificar el commit publicado, archivos públicos, actualización de caché y errores de consola.
13. Revisar posteriormente las ejecuciones antiguas para prevenir publicaciones desactualizadas.

### 8.4. Orden de recuperación recomendado
1. Diagnóstico exclusivamente de lectura.
2. Nueva publicación mediante API oficial.
3. Evaluación de Empty Commit.
4. Investigación de alternativas de publicación.
5. Evaluación de migración de servidor.

Cada acción que modifique el estado del repositorio o publique contenido requiere autorización expresa.

### 8.5. Prohibiciones permanentes
- No asumir automáticamente que el código está mal.
- No revertir mejoras sin evidencia.
- No eliminar repositorios.
- No crear copias innecesarias.
- No realizar commits vacíos automáticamente.
- No repetir solicitudes `POST` indiscriminadamente.
- No modificar Apps Script ni Google Sheets para solucionar problemas exclusivos de GitHub Pages.
- No publicar sin autorización.
- No exponer credenciales ni información escolar.

### 8.6. Historial acumulativo de incidentes
Registrar futuras incidencias incluyendo fecha, síntomas, diagnóstico, evidencias, acciones autorizadas, solución aplicada, resultados y medidas preventivas. Conservar los antecedentes históricos sin sobrescribirlos.

---

## 9. POLÍTICA PERMANENTE DE PUBLICACIÓN INCREMENTAL

Toda mejora funcional terminada, validada y aprobada deberá quedar preparada para su publicación independiente, sin esperar a que finalicen otras mejoras o etapas del proyecto.

### 9.1. Procedimiento obligatorio
1. Implementación terminada.
2. Pruebas funcionales y de regresión aprobadas.
3. Verificación de seguridad e integridad de datos.
4. Actualización documental.
5. Commit descriptivo e independiente.
6. Solicitud de autorización para `git push`.
7. Publicación controlada.
8. Verificación de GitHub Pages y Apps Script cuando corresponda.
9. Validación del funcionamiento publicado.
10. Registro del cierre oficial.

### 9.2. Reglas de control y versionado
- Evitar acumular múltiples mejoras independientes pendientes de publicación.
- No crear respaldos físicos innecesarios ni duplicar repositorios; utilizar el historial de Git como mecanismo de recuperación del código versionado.
- Los cambios exclusivamente documentales podrán agruparse cuando no exista una necesidad funcional de publicación inmediata.
- Mantener la autorización explícita del propietario para realizar `git push`, despliegues de Apps Script y modificaciones de bases de datos.

---

## 10. REGLA PERMANENTE DE SEGURIDAD ANTE DETECCIONES DE SISTEMAS DE PROTECCIÓN

Ante cualquier detección, bloqueo o advertencia de Windows Defender u otro sistema de seguridad durante el desarrollo o las pruebas:

1. Detener inmediatamente la operación afectada.
2. Informar al propietario sobre la detección.
3. Explicar el comando ejecutado, su finalidad y los riesgos asociados.
4. No intentar ejecutar el mismo código mediante métodos alternativos para superar el bloqueo.
5. No desactivar protecciones ni solicitar exclusiones de seguridad.
6. No modificar políticas de seguridad del sistema.
7. Conservar evidencia del incidente sin incluir datos sensibles.
8. Esperar autorización expresa antes de continuar con la operación afectada, una vez esclarecida la alerta.
9. Registrar en los informes tanto los intentos fallidos como los posteriores, aunque finalmente las pruebas resulten exitosas.

---

## 11. POLÍTICA PERMANENTE DE DESARROLLO AUTÓNOMO POR BLOQUES

Cada bloque expresamente autorizado por el propietario comprenderá de forma integral: diagnóstico, diseño técnico, planificación interna, implementación local, pruebas funcionales y de regresión, diagnóstico posterior, corrección de errores encontrados, repetición de pruebas afectadas, auditoría final, documentación, commits locales independientes e informe final consolidado.

Las subetapas serán mecanismos internos de organización y no requerirán autorizaciones adicionales cuando estén comprendidas dentro del bloque autorizado.

### 11.1. Reglas de autonomía
- Continuar automáticamente mientras el trabajo se encuentre dentro del alcance autorizado.
- Resolver obstáculos técnicos mediante alternativas legítimas y seguras.
- No solicitar confirmaciones intermedias innecesarias ni entregar informes parciales como resultado final.
- No dejar pendientes tareas que puedan completarse autónomamente.
- Corregir los errores detectados dentro del alcance y repetir las pruebas afectadas después de corregir.
- No declarar `PASS` sin evidencia.
- Evitar ciclos indefinidos de autocorrección; si un problema persiste tras intentos razonables, documentarlo y continuar las tareas independientes.

### 11.2. Límites de autorización
Continuará siendo necesaria autorización expresa para: `git push`, publicaciones en producción, despliegues en Apps Script, modificaciones de bases de datos reales, creación o eliminación de hojas de Google Sheets, eliminaciones irreversibles, cambios de arquitectura fuera del alcance, nuevos servicios externos o gastos económicos, cambios de autenticación o permisos, y acciones posteriores a bloqueos de seguridad conforme a la Sección 10.
