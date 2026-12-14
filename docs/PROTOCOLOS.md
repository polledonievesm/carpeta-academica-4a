
# Registro Permanente de Regresiones Funcionales

## REG-001 — Centro de Rendimiento y Mantenimiento (Pantalla vacía en validación física)
- **Fecha:** 13/12/2026 · **Módulo:** `Administración → Rendimiento y mantenimiento` (`js/core/perf-center.js`, `index.html`).
- **Síntoma:** Al abrir la vista desde el menú lateral en `https://127.0.0.1:5500/`, la pantalla aparece completamente vacía pese a haberse reportado `PASS` en pruebas automatizadas previas.
- **Causa confirmada:** Pendiente de corrección en el siguiente bloque; las pruebas previas inyectaron `state.session = { token: 'doc-demo-tok' }` en lugar de validar el flujo real de sesión/renderizado visible y dimensiones reales.
- **Resultado esperado:** Al pulsar **Administración → Rendimiento y mantenimiento** con sesión docente real, `#perfCenterRoot` debe mostrar el título, botones de control, resumen y tabla de módulos con dimensiones visibles (`> 0 px`).
