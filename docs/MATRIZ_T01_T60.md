# Matriz de Pruebas Funcionales T01–T60 (Bloque Integral 9.2.K–L–M)

**Fecha:** 15/12/2026 · **Rama:** `desarrollo-7b2`

| Rango | Escenarios cubiertos | Evidencia | Clasificación |
|---|---|---|---|
| **T01–T05** | Apertura menú, URL directa, recarga, sesión docente, bloqueo familiar | `KLM/verificar.cjs`, `cdp_5_resolutions` (`0` excepciones) | **IMPLEMENTADO Y VALIDADO CON DATOS SINTÉTICOS** |
| **T06–T18** | Campos vacíos, continuidad/cambio escuela, calendario 185 d (`60/60/65`), bisiesto `2028-02-29`, fechas inválidas, superposiciones | `calendar-config.js` + `KLM/verificar.cjs` | **IMPLEMENTADO Y VALIDADO CON DATOS SINTÉTICOS** |
| **T19–T34** | Selección `35`/`0`/`20`, duplicados, borrador, eliminación, conflicto de versión, `v51`/`v52` | `KLM/verificar.cjs` (`all 35 OK`, `new 0 OK`, `mixed 20 OK`), `InstaladorMulticiclo.gs` | **IMPLEMENTADO Y VALIDADO CON DATOS SINTÉTICOS** |
| **T35–T43** | Exportación PDF/XLSX/JSON/ZIP parcial, manifiesto SHA-256, rechazo de respaldo alterado | `KLM/verificar.cjs` + `comprobar.cjs` (`Fallos: 0`) | **PARCIALMENTE IMPLEMENTADO** (exportación parcial; falta copia completa de módulos y restauración verificada) |
| **T44–T51** | Confirmación `CERRAR <ciclo>`, bloqueo solo lectura en archivado | `Multiciclo.gs` (`multicicloValidateCloseConfirmation_`, `multicicloAssertWritableCycle_`) | **PARCIALMENTE IMPLEMENTADO** (cierre real bloqueado hasta completar 9.2.L) |
| **T52–T60** | Portal Familiar multiciclo (`renderFamilyCycleSelector`), `FAM-TECH-001`, regresión general | `familias.js` (`node --check` OK) | **PARCIALMENTE IMPLEMENTADO** (selector UI listo; endpoint servidor bloqueado hasta validar vínculo en Apps Script) |
