# Etapa 9.2.D — Informe Comparativo de Rendimiento (v48 vs. v49)

**Fecha del informe:** 13/12/2026 · **Rama:** `desarrollo-7b2` · **Apps Script medido:** `v49` · **Frontend publicado:** commit `8aca77e` (Service Worker `v3.4`) · **Referencia:** `v48` (Etapa 9.2.C, captura 12/12/2026)  
**Fuentes consolidadas:**
- `carpeta-92d6-v49-docente-bloque-2c.json` (colector `9.2.D.6-r6`, captura real `2026-12-13T17:52:45-05:00`, duración `51 731 ms`, estado `COMPLETED`).
- `carpeta-92d6-v49-cliente-cache.json` (colector `9.2.D.6-r6`, captura real `2026-12-13T17:54:32-05:00`, estado `COMPLETED`).

**Datos:** solo agregados numéricos; sin nombres, CURP, matrículas ni identificadores personales. Los JSON originales permanecen intactos en Descargas.

---

## 1. Veredicto de la Etapa 9.2.D

| Objetivo | Resultado real observado (`v48 → v49`) | Estado |
|---|---|---|
| Reducción de latencia T1 (cliente) | `9.112 s → 5.0162 s` (`-44.95 %`) | **CUMPLIDO** |
| Reducción de latencia T1 (servidor) | `7.168 s → 3.172 s` (`-55.75 %`) | **CUMPLIDO** |
| Reducción de latencia T2 (cliente) | `4.938 s → 4.0864 s` (`-17.25 %`) | **CUMPLIDO** |
| Reducción de latencia T2 (servidor) | `2.787 s → 1.859 s` (`-33.30 %`) | **CUMPLIDO** |
| Reducción de respuesta lógica T1 | `357 405 → 262 408 bytes` (`-26.58 %`) | **CUMPLIDO** |
| Conservación de lecturas físicas | `T1 = 8` y `T2 = 5` (sin regresiones respecto a `v48`) | **CUMPLIDO** |
| Caché en RAM en cliente (T1 repetida) | Primera carga `5 960.8 ms` → Repetida `105.2 ms` (`0 RPC`) | **CUMPLIDO** |
| Eficiencia de navegación (8 operaciones UI) | `8` operaciones atendidas con únicamente `3 RPC` (`4` cacheHits, `2` cacheMisses) | **CUMPLIDO** |
| Integridad y seguridad | `0` errores RPC, `0` escrituras instrumentadas, `3/3` sondas de seguridad `PASS` | **CUMPLIDO** |

---

## 2. Mediciones Reales en Producción (`v49` + GitHub Pages `8aca77e`)

### 2.1. Bloque 2C — Servidor y Latencia (`carpeta-92d6-v49-docente-bloque-2c.json`)
- **Muestras:** `8/8` satisfactorias (`0` fallidas, `0` incompletas, `0` canceladas, `0` omitidas).
- **Sondas de seguridad:** `3/3 PASS`.
- **Integridad:** `0` errores RPC, `0` timeouts, `0` escrituras instrumentadas, `CARPETA_PERF_TRACE = 0`.
- **Comparativa `v48 → v49`:**
  - **T1 cliente:** `9.112 s → 5.0162 s`
  - **T1 servidor:** `7.168 s → 3.172 s`
  - **T2 cliente:** `4.938 s → 4.0864 s`
  - **T2 servidor:** `2.787 s → 1.859 s`
  - **Respuesta lógica T1:** `357 405 bytes → 262 408 bytes`
  - **Lecturas físicas conservadas:** `T1 = 8`, `T2 = 5`

### 2.2. Caché en Cliente (`carpeta-92d6-v49-cliente-cache.json`)
- **Primera carga T1:** `5 960.8 ms`
- **Consulta repetida T1:** `105.2 ms` (`0 RPC`)
- **Operaciones de interfaz:** `8` operaciones ejecutadas con únicamente `3 RPC` (`rpcTotal: 3`, `cacheHits: 4`, `cacheMisses: 2`, `rpcErrors: 0`).

---

## 3. Distinción entre Resultados Reales y Pruebas Sintéticas

| Tipo de evidencia | Alcance y entorno | Resultado |
|---|---|---|
| **Mediciones reales (producción)** | Apps Script `v49` + GitHub Pages `8aca77e`, datos reales en sesión autorizada (`CARPETA_PERF_TRACE = 0`) | `8/8` muestras de rendimiento, `3/3` sondas de seguridad, `8` operaciones UI en `3 RPC` |
| **Pruebas físicas en producción (GitHub Pages)** | Navegación real en PC y celular sobre `8aca77e` | `21/21 PASS` (docente PC `9/9`, Portal Familiar PC `5/5`, celular `7/7`) |
| **Pruebas físicas en localhost** | Validación local multidispositivo previa al cierre | `14/14 PASS` |
| **Pruebas sintéticas / automatizadas** | Node/V8 y Chrome Headless CDP con datos ficticios | `51/51 PASS` (`0` excepciones JS, `0` PII) |

> [!NOTE]
> Los benchmarks sintéticos en Node/V8 realizados durante D.3 y D.4 (por ejemplo, reducciones teóricas de hasta `-74 %` en payloads con 100 versiones simuladas) no son representativos de producción y se mantienen estrictamente separados de las mediciones reales reportadas en la §2.

---

## 4. Limitaciones Metodológicas

1. **Tamaño de muestra:** El bloque 2C en producción consta de `8` muestras de rendimiento y `1` sesión controlada de `8` operaciones de caché en cliente; los tiempos absolutos de red y de Google Apps Script están sujetos a variabilidad externa del servicio entre fechas (`12/12` vs `13/12`).
2. **Instrumentación:** Las mediciones se realizaron con `CARPETA_PERF_TRACE = 0` y sin escrituras instrumentadas, por lo que no miden el costo de mutaciones (`syncTrimesterEvaluationBatch`) ni escenarios de alta concurrencia multiusuario simultánea.
3. **Caché en RAM:** La reutilización en cliente opera exclusivamente en memoria temporal (RAM) de la pestaña activa; un recargo completo del navegador (`F5`) reinicia el estado en `0` aciertos y vuelve a requerir `1` RPC inicial.
