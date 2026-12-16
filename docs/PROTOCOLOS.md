# Procedimientos de Carpeta Académica

Complemento de [GEMINI.md](../GEMINI.md). Consultar solo lo aplicable al bloque. La numeración conserva las referencias del documento maestro. Revisión del 13 de diciembre de 2026 en Cancún.

## Interfaz

Usar datos ficticios y bloquear escrituras reales. Abrir desde el menú visible, hacer clic, comprobar el resultado esperado y repetir al regresar. Verificar también teclado o tacto según el control. Si falla, corregir y volver a ejecutar. Probar el resultado de la acción aunque no haya errores de consola.

Para el Centro, acceder desde Administración con una sesión autorizada. Probar iniciar, navegar, pausar, reanudar, finalizar, exportar y limpiar. Abrir el JSON y revisar que no incluya datos personales. Cambiar de sesión y comprobar que la medición anterior no continúa. Probar los controles automáticos por separado. Cuando una opción esté pendiente, declararla así. No habilitar funciones administrativas en producción sin autorización adecuada.

## Evaluaciones trimestrales

Usar el código completo con 35 alumnos ficticios. Registrar versión, caso, acción, resultado esperado y observado, tipo de prueba, duración y evidencia. No atribuir resultados a producción con simulaciones.

| Caso | Acción y resultado exigido |
|---|---|
| T01 | Primera apertura. Datos y estados de carga coherentes. |
| T02 | Reabrir con información vigente. Sin descargas redundantes. |
| T03 | Cambiar T1, T2 y T3. Mostrar el trimestre seleccionado y sus meses. |
| T04 | Regresar a T1. Reutilizar datos completos mientras sigan vigentes. |
| T05 | Cambiar de alumno. Mantener datos y borradores separados. |
| T06 | Cambiar pestañas del mismo trimestre. Medir desde el clic hasta que se pueda trabajar. |
| T07 | Salir y volver. Conservar contexto y cambios pendientes según diseño. |
| T08 | Simular fallo de un mes. Mostrar carga parcial, sin convertirla en faltas. |
| T09 | Recuperar el mes fallido. Conservar los meses válidos. |
| T10 | Simular fallo académico. Impedir cálculos y cierres incompletos. |
| T11 | Invertir el orden de respuestas. Conservar la información más reciente. |
| T12 | Alternar rápidamente. Mantener la vista y el trimestre elegidos al final. |
| T13 | Editar sin guardar. Recuperar el borrador correcto al regresar. |
| T14 | Cerrar o cambiar sesión. Descartar respuestas anteriores y separar datos. |
| T15 | Modificar asistencia simulada. Actualizar cálculos afectados y conservar los demás. |
| T16 | Repetir navegación con caché vigente. Contar solicitudes enviadas y reutilizadas. |
| T17 | Trimestre futuro vacío. Distinguir ausencia de registros de error. |
| T18 | Trimestre con registros anticipados. Preservarlos. |
| T19 | Solapar consultas. Comprobar que los indicadores no anuncien un fin prematuro. |
| T20 | Simular fallo y recuperación. Comprobar aviso, reintento válido y fin del indicador. |

Comparar calificaciones, promedios, asistencias, días inhábiles, indicadores y borradores contra resultados conocidos. Conservar el caso del 31 de marzo sin falta desplazada, 1 de abril F, 2 R, 5 normal, 6–7 vacaciones, 8 suspensión y 12 CTE de 2027. Probar fechas como texto y como objetos de fecha. Comparar consulta mensual, trimestral y versión empleada al guardar. La validación física de tiempos y dispositivos se registra por separado.

## 6. ESTÁNDAR OBLIGATORIO DE DOCUMENTACIÓN Y TRAZABILIDAD DEL CÓDIGO
Esta regla es de cumplimiento obligatorio y permanente para todos los módulos actuales y futuros de Carpeta Académica (Google Apps Script, JavaScript Vanilla, HTML y CSS):

### 6.1. Encabezado Obligatorio de Archivo
Todo archivo debe comenzar con un bloque de documentación que detalle:
- Nombre exacto del archivo.
- Nombre del módulo al que pertenece.
- Propósito general del archivo en la arquitectura del sistema.
- Fecha de creación (si es conocida; en caso contrario: «Fecha histórica no verificada»).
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
- Fecha de creación (o «Fecha histórica no verificada»).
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
3. Comprobar que los archivos de análisis local, respaldos y credenciales estén excluidos en `.gitignore`.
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

## 8. CUENTA TÉCNICA PERMANENTE DE REVISIÓN DEL PORTAL FAMILIAR
**Fecha de formalización:** 06/12/2026

### Datos de identificación registrados
- **Usuario:** `revisor.tecnico`
- **ID:** `FAM-TECH-001`
- **Alumno virtual:** `TECNICO-DEMO-001`
- **Identificación:** `ALUMNO DE PRUEBAS (REVISIÓN TÉCNICA)`
- **Ejemplo local sujeto a verificación del certificado y puerto:** `https://127.0.0.1:5500/?familia=acceso`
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

## 11. REGLAS PERMANENTES DEL ENTORNO DE DESARROLLO Y VALIDACIÓN MULTIDISPOSITIVO
**Fecha de formalización:** 06/12/2026  
**Alcance:** Obligatorio para todas las mejoras presentes y futuras de Carpeta Académica durante el desarrollo y la validación local.

> **«Toda mejora de Carpeta Académica deberá estar disponible para su validación local multidispositivo antes de autorizar su publicación».**

### Reglas permanentes
1. Toda mejora deberá contar con un entorno local de validación.
2. El propietario podrá revisar los cambios sin publicarlos en Internet.
3. El entorno deberá facilitar las pruebas desde computadora, tableta y celular.
4. Antigravity deberá verificar y preparar automáticamente el servidor al finalizar cada implementación.
5. Las direcciones de acceso deberán incluirse en cada informe de validación de interfaz.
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

### Procedimiento al concluir mejoras funcionales con validación multidispositivo autorizada
1. Verificar el estado del servidor local (`node scratch/local_server.js --status`).
2. Iniciarlo si no está activo y activar el modo multidispositivo seguro (`--lan --https`) durante la sesión autorizada de desarrollo y validación.
3. Detectar dinámicamente la dirección IPv4 vigente y verificar la disponibilidad del puerto (`5500`).
4. Comprobar que se sirvan los archivos actualizados y que permanezcan bloqueados los recursos privados o internos.
5. Verificar el acceso desde `localhost` y desde la interfaz de red privada.
6. Mantener el servidor disponible durante la validación del propietario.
7. Incluir obligatoriamente en cada informe de validación de interfaz la sección **Entorno de validación multidispositivo** (estado del servidor, IPv4 vigente, puerto, direcciones de computadora/docente/Portal Familiar, estado HTTPS, verificaciones, limitaciones e instrucciones para desactivar el acceso de red privada).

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
- **Fechas reales:** no inventar fechas, autores ni antecedentes; cuando no pueda comprobarse una fecha histórica, escribir exactamente «Fecha histórica no verificada» (equivalente actualizado de «Fecha histórica no verificada»).
- **Separadores adaptados a responsabilidades reales:** usar bloques numerados (`// 01. ...`, `// 02. ...`) acordes al archivo concreto, sin imponer secciones artificiales vacías.
- **Documentación proporcional.** Conservar todos los campos de §06 en funciones nuevas o modificadas. Describir brevemente cada campo pertinente. Indicar cuando no aplique. Incluir errores, efectos secundarios y decisiones relevantes.
- **Historial sin código muerto:** conservar el historial detallado en `CHANGELOG.md` y Git; dejar en cada archivo únicamente la trazabilidad necesaria para comprenderlo; **nunca** conservar grandes bloques de código eliminado como comentarios.
- **Registro de comandos y archivos JSON:** registrar los comandos ejecutados (propósito, resultado, errores y correcciones, sin secretos ni PII) en el informe técnico de cada etapa, no dentro de funciones. Documentar `appsscript.json` y otros archivos JSON externamente (en `docs/INVENTARIO_TECNICO.md`) sin agregar comentarios que rompan su sintaxis JSON.

### 13.3. Reglas del inventario maestro y reutilización de funciones
- Antes de crear cualquier función nueva, es obligatorio consultar `docs/INVENTARIO_TECNICO.md` y buscar una implementación reutilizable existente.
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

### 13.10. Instrumentación opt-in de rendimiento — Etapa 9.2.B (07/12/2026)
- **Política permanente de observabilidad sin PII:** toda instrumentación de rendimiento (Frontend en `js/core/perf-telemetry.js` y Backend en `Database.gs`/`Api.gs`) deberá permanecer **desactivada por defecto**, operar exclusivamente mediante **listas permitidas (allowlists)** de acciones, tablas, vistas y códigos de error, jamás almacenar métricas en `localStorage`/`sessionStorage` ni crear hojas nuevas en Google Sheets, y limpiarse automáticamente al cerrar o cambiar de sesión.
- **Doble cerrojo Fail-Secure en servidor:** la telemetría del backend requiere simultáneamente `PropertiesService('CARPETA_PERF_TRACE') === '1'`, bandera explícita `__perfTrace` y verificación en servidor de sesión docente o cuenta técnica (`revisor.tecnico`), rechazando siempre rutas anónimas, banderas falsificadas y cuentas familiares reales.

## 14. PROTOCOLO DE RECUPERACIÓN DE GITHUB PAGES

### 14.1. Antecedente histórico
- **Fecha:** 13 de diciembre de 2026.
- **Repositorio:** `polledonievesm/carpeta-academica-4a`.
- Último commit publicado anteriormente: `8f8e179`.
- Commit afectado: `8aca77e`.
- Ejecución bloqueada: `#70` (`49159455461`).
- `build` exitoso; `deploy` fallido con mensaje literal: `Deployment failed, try again later.`
- Reintento congelado en `queued` sin trabajos (`jobs: []`).
- Cancelación forzada rechazada con `HTTP 409`.
- La causa interna exacta no pudo confirmarse.

### 14.2. Solución aplicada exitosamente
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

### 14.3. Procedimiento obligatorio ante casos similares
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

### 14.4. Orden de recuperación recomendado
1. Diagnóstico exclusivamente de lectura.
2. Nueva publicación mediante API oficial.
3. Evaluación de Empty Commit.
4. Investigación de alternativas de publicación.
5. Evaluación de migración de servidor.

Cada acción que modifique el estado del repositorio o publique contenido requiere autorización expresa.

### 14.5. Prohibiciones permanentes
- No asumir automáticamente que el código está mal.
- No revertir mejoras sin evidencia.
- No eliminar repositorios.
- No crear copias innecesarias.
- No realizar commits vacíos automáticamente.
- No repetir solicitudes `POST` indiscriminadamente.
- No modificar Apps Script ni Google Sheets para solucionar problemas exclusivos de GitHub Pages.
- No publicar sin autorización.
- No exponer credenciales ni información escolar.

### 14.6. Historial acumulativo de incidentes
Registrar futuras incidencias incluyendo fecha, síntomas, diagnóstico, evidencias, acciones autorizadas, solución aplicada, resultados y medidas preventivas. Conservar los antecedentes históricos sin sobrescribirlos.

---

## Registro Permanente de Regresiones Funcionales

### REG-001 — Centro de Rendimiento y Mantenimiento (Pantalla vacía en validación física)
- **Fecha:** 13/12/2026 · **Módulo:** `Administración → Rendimiento y mantenimiento` (`js/core/perf-center.js`, `index.html`).
- **Síntoma:** Al abrir la vista desde el menú lateral en `https://127.0.0.1:5500/`, la pantalla aparece completamente vacía pese a haberse reportado `PASS` en pruebas automatizadas previas.
- **Estado:** REQUIERE CORRECCIÓN. Fallo físico confirmado. Causa de la pantalla vacía aún sin demostrar.
- **Antecedente de prueba:** el registro recibido indica que se inyectó una sesión simulada directamente en el estado. Esto limita lo demostrado por el ensayo previo. No demuestra por qué la pantalla quedó vacía.
- **Corrección:** pendiente. Registrar cambio, versión y evidencia al resolver el defecto.
- **Resultado esperado:** Al pulsar **Administración → Rendimiento y mantenimiento** con sesión docente real, `#perfCenterRoot` debe mostrar el título, botones de control, resumen y tabla de módulos con dimensiones visibles (`> 0 px`).

#### Reproducción y aceptación

1. Identificar origen, versión servida y caché activa. Usar navegador aislado con datos ficticios. Simular el servicio de acceso a través del formulario habitual, sin inyectar el estado de sesión ni llamar directamente a funciones de apertura. Distinguir esta prueba de una sesión real.
2. Desde Inicio, abrir Administración y pulsar Rendimiento y mantenimiento. Comprobar el título de la página, el contenido visible y que los controles no estén ocultos o cubiertos. Revisar captura con datos ficticios.
3. Iniciar la medición, ir a Evaluaciones y volver. Comprobar el indicador y resultados de una operación conocida. Pausar, reanudar, finalizar, descargar desde el botón y verificar el contenido anónimo. Limpiar y comprobar el resultado.
4. Recargar la ruta y probar el regreso desde otra vista. Verificar el comportamiento esperado con acceso autorizado, sin sesión y en contexto familiar. Ningún fallo debe dejar la vista vacía. No exponer diagnósticos a perfiles sin autorización.
5. Repetir el caso después de la corrección y antes de entregar cambios posteriores que afecten la vista. Registrar por separado la prueba automatizada y la comprobación física del propietario. No declarar cierre con evidencia incompleta.

#### Matriz de cumplimiento

Usar una fila por requisito aplicable. Sustituir las filas de ejemplo con resultados observados en la versión probada. No incluir identificadores privados ni información escolar.

| Sección | Requisito | Verificación | Resultado | Evidencia | Pendiente y motivo |
|---|---|---|---|---|---|
| 04 | Panel visible desde el menú | Apertura física comunicada | FAIL | Captura del propietario | Identificar causa y repetir |
| 21 | Medición y exportación desde la vista corregida | Recorrido con clics y revisión del informe | NO EJECUTADO | Sin evidencia posterior al fallo | Repetir tras la corrección |

#### Control de integridad documental

Al registrar una incidencia, añadirla al manual vigente. Si el archivo falta o solo contiene incidencias, cotejar la ruta y recuperar los protocolos antes de consolidar. Validar los enlaces desde GEMINI.md y ESTADO_PROYECTO.md, conservar T01–T20 y los registros anteriores. No declarar finalizada una actualización documental con secciones perdidas.

---

## Protocolo Técnico de Diseño Multidispositivo (Bloque 9.2.N)
- **Matriz mínima de resoluciones (px CSS):** PC (`1920×1080`, `1366×768`), Tableta (`768×1024`, `1024×768`), Celular (`390×844`, `360×800`).
- **Comparación antes y después:** Registrar altura/ancho de contenido, desbordamiento horizontal, controles visibles, áreas táctiles (`≥ 44×44 px`) y capturas revisadas visualmente.

## Registro de Regresiones Visuales Permanentes (Casos A–H)
- **REG-002 (Caso A):** *Gestión de ciclos escolares* (PC) — Campos de formulario demasiado separados en computadora.
- **REG-003 (Caso B):** *Gestión de ciclos escolares* (PC) — Tres trimestres apilados verticalmente disponiendo de ancho horizontal.
- **REG-004 (Caso C):** *Gestión de ciclos escolares* (PC) — Configuraciones cortas ocupando una fila completa.
- **REG-005 (Caso D):** *Gestión de ciclos escolares* (PC) — Cuatro tarjetas distribuidas en tres columnas dejando una tarjeta aislada.
- **REG-006 (Caso E):** *Gestión de ciclos escolares* — Contador que indica `35` alumnos no continúan antes de seleccionar modalidad.
- **REG-007 (Caso F):** *Gestión de ciclos escolares* — Comparación final sin encabezados identificables.
- **REG-008 (Caso G):** *Gestión de ciclos escolares* — Progreso del asistente basado en paso visitado aunque falte información obligatoria.
- **REG-009 (Caso H):** *Gestión de ciclos escolares* — Mensajes de validación de calendario mostrados antes de introducir información.

<a id="aceptacion-92n"></a>
### Procedimiento de aceptación por dispositivo · 15/12/2026

1. Antes de editar, delimitar pantallas y componentes compartidos. Enumerar las acciones y estados afectados en cada módulo docente y familiar. Registrar la tarea principal y su criterio de éxito. Tomar una referencia con datos ficticios, menú y zoom documentados. Para una pantalla nueva usar la primera versión funcional.
2. Reutilizar componentes, variables de espaciado y una única lógica de datos y acciones. Ajustar Grid o Flexbox al ancho del contenedor tras descontar el menú. Evitar formularios duplicados, estilos globales sin revisión, alturas rígidas, zoom artificial, transformaciones de escala e !important sin motivo documentado.
3. En PC tomar como referencia 8–16 px de separación y 12–20 px de relleno. Agrupar por categoría, longitud y frecuencia. Dimensionar fechas, porcentajes, grado y grupo según su contenido. Mantener la acción principal a la vista en tareas breves cuando quepa. En listados probar 35 registros, listas pequeñas, mayores y nombres largos. Mantener identificable al alumno, alinear números y conservar foco y posición al capturar.
4. En tableta probar ambas orientaciones, giro durante la edición y menú expandido y contraído. En celular preservar el diseño validado, zonas seguras y alcance de acciones. Comprobar teclado virtual y pie fijo. Verificar la superficie pulsable completa de casillas y etiquetas. Registrar como pendiente el teclado físico o virtual si el entorno no lo reproduce.
5. En las seis resoluciones definidas arriba, repetir la tarea por el menú habitual y probar los pasos interiores, carga, vacío, pendiente, error, captura, guardado, cancelación, retorno y recarga según proceda. Probar anchos intermedios cerca de cambios de columna y ampliación cuando corresponda. Diferenciar emulación y dispositivo físico. Sin datos reales ni escrituras de producción.
6. Comparar con igual contenido, zoom y dimensiones útiles en px CSS. Medir en el contenedor desplazable: clientWidth, scrollWidth, clientHeight, scrollHeight y recorrido hasta la acción. Registrar filas y controles visibles, posición y acceso al botón principal. Exigir ausencia de desbordamiento horizontal general; en matrices anchas admitir solo desplazamiento interno. Justificar cualquier incremento relevante de desplazamiento o corregirlo. Verificar que los cambios de presentación no dupliquen consultas o eventos.
7. Distinguir valores desconocidos de cero, datos pendientes de datos ausentes, copia local de sincronización confirmada y fallos de estados vacíos. Acompañar cada color con texto. Evitar errores prematuros. Revisar capturas privadas con datos ficticios y repetir cada caso corregido. Si una herramienta falla, probar otra disponible, registrar el límite y continuar los casos independientes.

#### Plantilla de evidencia individual

| Módulo y vista | Estado y acción | Dispositivo y resolución CSS | Entorno | Esperado | Observado | Antes | Después | Evidencia revisada | Resultado §22 | Pendiente o motivo |
|---|---|---|---|---|---|---|---|---|---|---|
| Una fila por combinación | | | | | | | | | | |

#### Fichas complementarias de REG-002 a REG-009

Todos corresponden a Gestión de ciclos escolares en PC. Evidencia de origen: capturas del propietario del 15/12/2026, panel y pasos 1–5. No incluyen comprobación posterior. Estado de cada caso: abierto, pendiente de corrección y nueva prueba. Las referencias de código proceden de la copia de auditoría. Confirmar el comportamiento en el navegador local antes de atribuir una causa definitiva.

| Caso | Evidencia y reproducción con datos ficticios | Hallazgo técnico o causa pendiente | Prueba de aceptación |
|---|---|---|---|
| REG-002 | Abrir Información general y comparar filas | Revisar suma de márgenes de input, separación de cuadrícula y estilos heredados | Reducir huecos entre campos relacionados y verificar altura antes/después sin recortar etiquetas |
| REG-003 | Abrir Calendario con los tres periodos plegados | calendar() genera secciones consecutivas | Con ancho suficiente, T1, T2 y T3 alineados en una fila; con poco ancho, apilar sin recortes |
| REG-004 | Abrir Configuraciones | prefs() emite opciones en secuencia | Dos columnas en PC si caben, con cada casilla junto a su texto y explicación de bloqueos |
| REG-005 | Entrar al panel con cuatro tarjetas | La cuadrícula auto-fit admite tres columnas y deja una tarjeta sola | Dos filas equilibradas de dos tarjetas en escritorio y apilado móvil |
| REG-006 | Abrir Grupo con 35 alumnos sin elegir modalidad | tally() resta la selección vacía del padrón | Indicar selección pendiente, sin bajas implícitas; verificar los cuatro modos |
| REG-007 | Llegar a Revisión | review() emite filas sin cabeceras | Identificar dato, ciclo vigente y ciclo propuesto incluso en móvil |
| REG-008 | Saltar al paso 5 sin completar campos | La barra usa el número de paso | Distinguir ubicación de avance real y mantener bloqueada la preparación incompleta |
| REG-009 | Abrir Calendario por primera vez sin fechas | calendar() muestra las incidencias iniciales del cálculo | Mostrar orientación inicial y errores concretos al validar o introducir fechas incompatibles |

## REG-010 — Validación visual con capturas de pantalla de inicio de sesión (15/12/2026)
- **Módulo:** Verificación visual multidispositivo (`Evidencias_KLMN_323.zip`).
- **Síntoma:** Las 11 capturas entregadas mostraban la pantalla de inicio de sesión (`#loginScreen`) con SHA-256 idénticos entre resoluciones, sin mostrar *Gestión de ciclos escolares* ni los 5 pasos del asistente.
- **Causa:** El script CDP navegó a `https://127.0.0.1:5500/` sin activar una sesión docente sintética ni verificar que `#school-cycles.active` estuviera visible sin `#loginScreen` superpuesta.
- **Corrección:** Verificación obligatoria de vista activa, ausencia de `#loginScreen` visible, dimensiones reales y unicidad SHA-256 antes de aceptar cualquier captura.
