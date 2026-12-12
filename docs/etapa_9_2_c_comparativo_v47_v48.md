# Etapa 9.2.C — Comparación definitiva v47 vs. v48

**Fecha del informe:** 12/12/2026 · **Rama:** `desarrollo-7b2` · **Apps Script medido:** `v48` (JSON `carpeta-92c-v48-docente-bloque-2c.json`, colector `9.2.C-r5`, captura 12/12/2026 08:49 America/Cancun) · **Referencia:** `v47` (JSON `carpeta-92b4-docente-bloque-2c.json`, captura 08/12/2026) y línea base oficial 9.2.B.4 (`61/61`).
**Datos:** solo agregados numéricos; sin nombres, CURP, matrículas ni identificadores. Los JSON originales permanecen intactos en Descargas.

## 1. Veredicto

| Objetivo | Resultado | Estado |
|---|---|---|
| T1 (anterior): `12 → 8` lecturas | `12/12/12` → `8/8/8` (-4, -33.3 %) | **CUMPLIDO** |
| T2 (vigente): `8 → 5` lecturas | `8/8/8/8/8` → `5/5/5/5/5` (-3, -37.5 %) | **CUMPLIDO** |
| 0 escrituras, 0 `lockWait`, 0 errores | Cumplido en v47 y v48 | **CUMPLIDO** |
| Respuesta idéntica en tamaño | T1 `357 405 B`, T2 `1 300 B` en ambas versiones | **CUMPLIDO** (compatible con paridad funcional) |
| Mejora de latencia total | **No demostrada** (ver §5) | **NO CONCLUYENTE** |

> [!IMPORTANT]
> La mejora **comprobada** es la reducción de lecturas a Google Sheets (determinista, sin varianza). La reducción de **tiempo** total no es estadísticamente demostrable con 5 y 3 muestras: en T2 el cambio es pequeño y favorable; en T1 la mediana es peor, pero está dentro de la variabilidad natural y con lecturas de hojas no modificadas también más lentas ese día.

## 2. Validaciones de integridad

| Validación | v47 (08/12) | v48 (12/12) |
|---|---|---|
| Estado del colector | `COMPLETED` | `COMPLETED` |
| Muestras de rendimiento | 8/8 satisfactorias (5 T2 + 3 T1) | 8/8 satisfactorias (5 T2 + 3 T1) |
| Fallidas / incompletas / canceladas / omitidas | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Sondas de seguridad | 3/3 `PASS` | 3/3 `PASS` (`teacherWithoutPerfTrace`, `invalidSessionWithPerfTrace` → `SESSION_EXPIRED`, `anonymousRouteWithPerfTrace` → rechazo; `serverPerf = null` en las 3; sesión docente preservada) |
| `sheetsWriteCount` / `lockWaitMs` | 0 / 0 | 0 / 0 |
| `cacheHit` cliente / `rpcDeduped` / `rpcErrors` / `rpcTimeouts` | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| RPC de fondo ignorados | 0 | 0 |
| Privacidad (CURP, correos, tokens, contraseñas, nombres) | Sin coincidencias | Sin coincidencias (las únicas apariciones de «studentId» son texto de exclusión §7.7, sin valores) |
| Duración total de la captura | 74.8 s | 73.0 s (límite 120 s) |
| `CARPETA_PERF_TRACE` | 0 (confirmado por el propietario) | 0 (confirmado por el propietario) |

Nota: la tabla `Configuración` se leyó 2 veces en ambas versiones por estar excluida de la caché (Fail-Secure, diseño intencional). No se interpretan métricas `reqCache*`: el colector no las exporta.

## 3. Lecturas a Google Sheets — desglose por tabla (por solicitud)

**T2 vigente** (n=5 en cada versión)

| Tabla | v47 lecturas | v48 lecturas | Δ |
|---|---|---|---|
| `Configuración` | 2 | 2 | 0 |
| `EvalVersiones` | 4 | 1 | **-3** |
| `PeriodosEvaluacion` | 1 | 1 | 0 |
| `EvalConfig` | 1 | 1 | 0 |
| **Total** | **8** | **5** | **-3 (-37.5 %)** |

**T1 anterior** (n=3 en cada versión)

| Tabla | v47 | v48 | Δ |
|---|---|---|---|
| `Configuración` | 2 | 2 | 0 |
| `EvalVersiones` | 4 | 1 | **-3** |
| `EvalConfig` | 2 | 1 | **-1** |
| `EvalCalificaciones` | 1 | 1 | 0 |
| `EvalDesempeno` | 1 | 1 | 0 |
| `EvalMensajes` | 1 | 1 | 0 |
| `PeriodosEvaluacion` | 1 | 1 | 0 |
| **Total** | **12** | **8** | **-4 (-33.3 %)** |

Las lecturas eliminadas son exactamente las repetidas de `EvalVersiones` y `EvalConfig` dentro de una misma ejecución, como se diseñó.

**Tiempo de lectura por tabla (mediana, ms)**

| Escenario / tabla | v47 | v48 | Δ ms | Nota |
|---|---|---|---|---|
| T2 `EvalVersiones` (suma por solicitud) | 798 | 375 | **-423 (-53 %)** | tabla optimizada |
| T2 `Configuración` | 269 | 318 | +49 | sin cambio estructural |
| T2 `PeriodosEvaluacion` | 342 | 622 | +280 | sin cambio estructural |
| T2 `EvalConfig` | 260 | 404 | +144 | sin cambio estructural |
| T1 `EvalVersiones` (suma) | 651 | 277 | **-374 (-57 %)** | tabla optimizada |
| T1 `EvalConfig` (suma) | 585 | 302 | -283 (-48 %) | tabla optimizada |
| T1 `EvalCalificaciones` | 474 | 892 | +418 | sin cambio estructural |
| T1 `EvalDesempeno` | 242 | 534 | +292 | sin cambio estructural |
| T1 `EvalMensajes` | 257 | 1078 | +821 | sin cambio estructural |
| T1 `PeriodosEvaluacion` | 310 | 391 | +81 | sin cambio estructural |

Lectura: en las tablas optimizadas el tiempo se redujo ~50 %; en las **tablas sin cambio** la latencia por lectura subió entre +18 % y +320 % ese día. Esto es evidencia de variabilidad de Sheets/Apps Script entre sesiones, no de regresión del código (su conteo de lecturas es idéntico).

## 4. Comparación de tiempos (ms)

### 4.1 T2 vigente (n=5)

| Métrica | Versión | Individuales | Mín | Mediana | Máx | IQR |
|---|---|---|---|---|---|---|
| Cliente | v47 | 5207.2, 4700.1, 7179.2, 6782.0, 4951.5 | 4700.1 | 5207.2 | 7179.2 | 1830.5 |
| Cliente | v48 | 4937.9, 4839.9, 6742.5, 7192.5, 4566.7 | 4566.7 | 4937.9 | 7192.5 | 1902.6 |
| Servidor total | v47 | 2822, 2683, 4343, 4152, 2719 | 2683 | 2822 | 4343 | 1433 |
| Servidor total | v48 | 2787, 2519, 4335, 4250, 2538 | 2519 | 2787 | 4335 | 1712 |
| Lectura Sheets | v47 | 1560, 1393, 2311, 2188, 1635 | 1393 | 1635 | 2311 | 628 |
| Lectura Sheets | v48 | 1659, 1240, 2084, 3002, 1681 | 1240 | 1681 | 3002 | 425 |
| Residual (procesamiento) | v47 | 1262, 1290, 2032, 1964, 1084 | 1084 | 1290 | 2032 | 702 |
| Residual (procesamiento) | v48 | 1127, 1279, 2251, 1248, 857 | 857 | 1248 | 2251 | 152 |
| Cliente − servidor (red/Apps Script/iframe) | v47 | — | 2017.1 | 2385.2 | 2836.2 | 397.5 |
| Cliente − servidor | v48 | — | 2028.7 | 2320.9 | 2942.5 | 256.6 |

### 4.2 T1 anterior (n=3)

| Métrica | Versión | Individuales | Mín | Mediana | Máx | IQR |
|---|---|---|---|---|---|---|
| Cliente | v47 | 14471.3, 8338.5, 8309.6 | 8309.6 | 8338.5 | 14471.3 | 3080.9 |
| Cliente | v48 | 8866.4, 11974.3, 9111.7 | 8866.4 | 9111.7 | 11974.3 | 1554.0 |
| Servidor total | v47 | 11956, 5939, 6001 | 5939 | 6001 | 11956 | 3008.5 |
| Servidor total | v48 | 6636, 9164, 7168 | 6636 | 7168 | 9164 | 1264 |
| Lectura Sheets | v47 | 3749, 2860, 2361 | 2361 | 2860 | 3749 | 694 |
| Lectura Sheets | v48 | 3004, 4342, 3837 | 3004 | 3837 | 4342 | 669 |
| Residual (procesamiento) | v47 | 8200, 3076, 3637 | 3076 | 3637 | 8200 | 2562 |
| Residual (procesamiento) | v48 | 3630, 4818, 3329 | 3329 | 3630 | 4818 | 744.5 |
| Cliente − servidor | v47 | — | 2308.6 | 2399.5 | 2515.3 | 103.3 |
| Cliente − servidor | v48 | — | 1943.7 | 2230.4 | 2810.3 | 433.3 |

*(IQR por interpolación lineal R7, como el colector; sin P95. `Residual` = `serverProcessingMs` = total − lectura de Sheets, verificado en las muestras.)*

### 4.3 Reducciones absolutas y porcentuales (v48 respecto a v47; negativo = mejora)

| Escenario | Métrica | Mediana v47 → v48 | Δ abs | Δ % mediana | Δ % media |
|---|---|---|---|---|---|
| T2 | Lecturas | 8 → 5 | -3 | **-37.5 %** | -37.5 % |
| T2 | Cliente | 5207.2 → 4937.9 ms | -269.3 | -5.2 % | -1.9 % |
| T2 | Servidor total | 2822 → 2787 ms | -35 | -1.2 % | -1.7 % |
| T2 | Lectura Sheets | 1635 → 1681 ms | +46 | +2.8 % | +6.4 % |
| T2 | Residual | 1290 → 1248 ms | -42 | -3.3 % | -11.4 % |
| T2 | Respuesta lógica | 1300 → 1300 B | 0 | 0 % | 0 % |
| T1 | Lecturas | 12 → 8 | -4 | **-33.3 %** | -33.3 % |
| T1 | Cliente | 8338.5 → 9111.7 ms | +773.2 | +9.3 % | -3.8 % |
| T1 | Servidor total | 6001 → 7168 ms | +1167 | +19.4 % | -3.9 % |
| T1 | Lectura Sheets | 2860 → 3837 ms | +977 | +34.2 % | +24.7 % |
| T1 | Residual | 3637 → 3630 ms | -7 | -0.2 % | -21.0 % |
| T1 | Respuesta lógica | 357 405 → 357 405 B (349.0 KB) | 0 | 0 % | 0 % |

## 5. Gráficas comparativas

**Lecturas a Google Sheets (mediana)**

```mermaid
xychart-beta
    title "Lecturas por solicitud: T2 y T1"
    x-axis ["T2 v47", "T2 v48", "T1 v47", "T1 v48"]
    y-axis "Lecturas" 0 --> 14
    bar [8, 5, 12, 8]
```

**Tiempo cliente, servidor y lectura Sheets en T2 (mediana, ms)**

```mermaid
xychart-beta
    title "T2 vigente - medianas (ms)"
    x-axis ["Cli v47", "Cli v48", "Srv v47", "Srv v48", "Lect v47", "Lect v48", "Resid v47", "Resid v48"]
    y-axis "ms" 0 --> 6000
    bar [5207, 4938, 2822, 2787, 1635, 1681, 1290, 1248]
```

**Tiempo cliente, servidor y lectura Sheets en T1 (mediana, ms)**

```mermaid
xychart-beta
    title "T1 anterior - medianas (ms)"
    x-axis ["Cli v47", "Cli v48", "Srv v47", "Srv v48", "Lect v47", "Lect v48", "Resid v47", "Resid v48"]
    y-axis "ms" 0 --> 10000
    bar [8339, 9112, 6001, 7168, 2860, 3837, 3637, 3630]
```

**Lectura de `EvalVersiones` por solicitud (mediana, ms): la tabla optimizada**

```mermaid
xychart-beta
    title "EvalVersiones: tiempo de lectura acumulado (ms)"
    x-axis ["T2 v47", "T2 v48", "T1 v47", "T1 v48"]
    y-axis "ms" 0 --> 900
    bar [798, 375, 651, 277]
```

## 6. Qué está comprobado y qué no

**Comprobado (determinista):**
1. T1 `12 → 8` y T2 `8 → 5` lecturas, en el 100 % de las muestras (`8/8`), con desglose coherente (`EvalVersiones` `4 → 1`, `EvalConfig` `2 → 1` en T1).
2. Salidas lógicas del mismo tamaño en ambas versiones; 0 escrituras, 0 esperas de bloqueo, 0 errores; seguridad `3/3`.
3. El tiempo de lectura de las tablas optimizadas bajó ~50 % (`EvalVersiones` -53 % T2, -57 % T1; `EvalConfig` T1 -48 %).

**No comprobado / atribuible a variabilidad:**
1. **Latencia total.** T2: -5.2 % cliente y -1.2 % servidor, dentro del IQR (~1.8-1.9 s) → no distinguible del ruido. T1: la mediana empeora (+9.3 % cliente, +19.4 % servidor), pero la media mejora (-3.8 %/-3.9 %); n=3, el máximo de v47 (14.5 s) es un valor atípico, y el IQR no es comparable.
2. **Variabilidad de Apps Script/Sheets.** Las tablas con **el mismo número de lecturas** fueron más lentas en v48 (p. ej. `EvalMensajes` +821 ms, `PeriodosEvaluacion` T2 +280 ms). El costo medio por lectura subió (T2 204 → 336 ms; T1 238 → 480 ms) porque ahora las lecturas restantes son las más pesadas y, además, la sesión del 12/12 muestra mayor latencia de Sheets. Esto enmascara el ahorro y es consistente con la variabilidad natural, no con una regresión.
3. **Volumen académico (09 → 12/12).** Los tamaños lógicos de respuesta son idénticos al byte (`357 405 B` y `1 300 B`), por lo que **no hay indicio de cambio de volumen en estas respuestas**. Sin embargo, estas acciones no exponen el número de filas leídas, así que no es posible descartar por completo un cambio de volumen en las hojas fuente (p. ej. `EvalMensajes`, `EvalCalificaciones`); se declara como no verificable con las métricas disponibles.
4. Todas las muestras son «caché fría del cliente» y `coldStartVerified = false`; no se infiere arranque en frío de Apps Script.
5. Las métricas `reqCache*` no se exportan y no se reportan; no se calcula P95.

## 7. Limitaciones
- n=5 (T2) y n=3 (T1): suficiente para conteos deterministas, insuficiente para inferir cambios de latencia menores al IQR.
- v47 y v48 se midieron en días distintos (08/12 y 12/12) y con instancias de Apps Script diferentes; no hay medición pareada.
- Comparación con la línea base oficial v47: las medianas de T1 (`8.34 s` cliente / `6.00 s` servidor / `12` lecturas / `349.0 KB`) y T2 (`5.21 s` / `2.82 s` / `8` lecturas / `1.3 KB`) de la línea base coinciden exactamente con este archivo v47, por lo que ambas referencias son consistentes.

## 8. Cierre de etapa
**Conclusión:** Etapa 9.2.C **cerrada por cumplimiento de los objetivos de lecturas**, con seguridad, privacidad e integridad validadas. **No se declara mejora de latencia**; se registra «sin mejora de tiempo demostrable (dentro de la variabilidad)». Documentado en `GEMINI.md` (§13.10), `CHANGELOG.md` e `INVENTARIO_TECNICO.md`.

## 9. Propuesta breve — Etapa 9.2.D: Optimización de Evaluaciones Trimestrales (pendiente de autorización)
Hallazgo: T1 anterior devuelve `357 405 B` (349 KB) y su servidor consume ~6-7 s, de los cuales ~3.6 s es procesamiento residual y 2.9-3.8 s lectura (8 lecturas). T2 está en ~2.8 s servidor, dominado por ~2.4 s de cliente-servidor (red/iframe).
1. **Diagnóstico previo (sin código):** instrumentar el residual de T1 (`3.6 s`) por fases (parseo, agregación, serialización) con la telemetría opt-in existente.
2. **Reducir la carga útil de T1:** paginar o diferir tablas históricas (`EvalMensajes`, `EvalCalificaciones`, `EvalDesempeno`) y enviar solo lo necesario para la vista (principio de mínimo privilegio).
3. **Reutilización en cliente:** reutilizar T1 cerrado/publicado durante la sesión (reglas §10), con invalidación explícita al guardar/cerrar/publicar.
4. **Lecturas restantes:** evaluar si `Configuración` (2 lecturas, excluida de caché por seguridad) puede consolidarse en una sola lectura sin relajar Fail-Secure.
5. **Medición pareada:** n≥8 por escenario en la misma sesión (A/B alternado) para separar mejora real de variabilidad.
No se iniciará sin autorización expresa; sin despliegue ni `git push`.
