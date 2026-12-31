/**
 * ============================================================================
 * TÍTULO: Copias de Seguridad Aisladas por Docente, Grupo y Ciclo Escolar
 * ARCHIVO: js/core/backup.js
 * MÓDULO: Administración — Sistema y mantenimiento (Respaldos y recuperación)
 * ETAPA O VERSIÓN: Etapa F (Cierre técnico · Esquema respaldos v3)
 * FECHA DE CREACIÓN: Fecha de creación no registrada (Código base modular).
 * FECHA DE ÚLTIMA MODIFICACIÓN: 31/12/2026
 *
 * QUÉ HACE:
 *   Exporta respaldos JSON versionados (esquema v3) estrictamente acotados a la
 *   sesión docente autenticada y al ámbito académico activo (docente, escuela,
 *   ciclo y grupo), restaurando únicamente borradores locales válidos sin alterar
 *   el estado operativo confirmado por el servidor ni Google Sheets.
 *
 * PARA QUÉ SIRVE:
 *   Prevenir la mezcla de borradores entre docentes o ciclos distintos, bloquear
 *   escrituras de claves arbitrarias en localStorage y permitir la inspección en
 *   solo lectura de respaldos antiguos sin contaminar el ciclo vigente.
 *
 * DEPENDENCIAS:
 *   js/core/state-api.js (state, DRAFT_KEYS, getSessionGeneration),
 *   js/core/utils.js (getAuthenticatedDraftIdentity, getDraftAcademicScope,
 *   getDraftStorageContext, getScopedDraftKey, readDraft, saveDraftRecord,
 *   normalizeDraftScopeSegment, PortafolioIdentity, toast, escapeHtml).
 *
 * HISTORIAL DE MODIFICACIONES:
 *   - Fecha no registrada: Implementación base de descarga y restauración JSON.
 *   - 31/12/2026 (Etapa F): Exclusión inicial de claves de sesión y datos dinámicos.
 *   - 31/12/2026 (Cierre Etapa F §1): Aislamiento estricto por identidad y ámbito
 *     reutilizando getAuthenticatedDraftIdentity/getDraftAcademicScope/getDraftStorageContext,
 *     esquema versionado v3, validación de lista blanca, eliminación de Object.assign(state),
 *     verificación de sesión al inicio y fin asíncrono e inspección separada de solo lectura.
 * ============================================================================
 */
(function () {
  'use strict';

  const BACKUP_SCHEMA = 'portafolio-docente-backup-v3';
  const BACKUP_SCHEMA_VERSION = 3;
  const BACKUP_PRIVACY_NOTICE = 'CONFIDENCIAL: Este respaldo puede contener información escolar y familiar. Guárdalo de forma privada en tu equipo o medio seguro; nunca lo compartas ni lo subas a repositorios públicos.';

  const ALLOWED_CONFIG_KEYS = Object.freeze([
    'escuela',
    'cct',
    'gradoGrupo',
    'group',
    'turno',
    'cicloEscolar',
    'cycleStart',
    'cycleEnd',
    'jornadaInicio',
    'jornadaFin'
  ]);

  const FORBIDDEN_PROPERTY_NAMES = new Set([
    '__proto__', 'constructor', 'prototype',
    'sessionToken', 'familySessionToken', 'token', 'password', 'passwordHash',
    'role', 'roles', 'permissions', 'permisos', 'user',
    'carpeta_academica_session_v1', 'carpeta_academica_family_session_v1',
    'carpeta_academica_session_sync_v1', 'carpeta_academica_family_remember_v1'
  ]);

  const ALLOWED_TOP_KEYS = new Set([
    'schema', 'schemaVersion', 'app', 'appVersion', 'exportedAt', 'fechaLegible',
    'privacyNotice', 'scope', 'snapshot', 'scopedDrafts'
  ]);

  function getDraftKeysMap_() {
    if (typeof DRAFT_KEYS !== 'undefined' && DRAFT_KEYS) return DRAFT_KEYS;
    if (typeof window !== 'undefined' && window.DRAFT_KEYS) return window.DRAFT_KEYS;
    return Object.freeze({
      project: 'carpeta_academica_draft_project_v1',
      classRecord: 'carpeta_academica_draft_activity_v1',
      instrument: 'carpeta_academica_draft_instrument_v1',
      createBatch: 'carpeta_academica_draft_create_batch_v1'
    });
  }

  function normSeg_(v) {
    if (typeof normalizeDraftScopeSegment === 'function') return normalizeDraftScopeSegment(v);
    if (typeof window !== 'undefined' && typeof window.normalizeDraftScopeSegment === 'function') {
      return window.normalizeDraftScopeSegment(v);
    }
    return String(v || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[°º]/g, '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]+/g, '');
  }

  function isFamilyOrUnauthorizedContext_() {
    try {
      if (typeof familySessionToken === 'string' && familySessionToken.trim().length > 0) return true;
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && (window.__familyDemoActive || (typeof window.familySessionToken === 'string' && window.familySessionToken.trim().length > 0))) {
        return true;
      }
      if (typeof document !== 'undefined' && document.body && document.body.classList.contains('family-mode')) return true;
    } catch (_) {}
    return false;
  }

  function currentSessionGen_() {
    if (typeof getSessionGeneration === 'function') return getSessionGeneration();
    if (typeof window !== 'undefined' && typeof window.getSessionGeneration === 'function') return window.getSessionGeneration();
    return 0;
  }

  /**
   * Comprueba que la operación se ejecute exclusivamente en una sesión docente autenticada
   * con ámbito académico válido (docente, ciclo y grupo).
   */
  function getAuthorizedBackupContext_() {
    if (isFamilyOrUnauthorizedContext_()) {
      return { ok: false, error: 'Los respaldos están disponibles exclusivamente para la sesión docente autorizada.' };
    }
    const teacherId = (typeof getAuthenticatedDraftIdentity === 'function')
      ? getAuthenticatedDraftIdentity()
      : (typeof window !== 'undefined' && typeof window.getAuthenticatedDraftIdentity === 'function'
        ? window.getAuthenticatedDraftIdentity()
        : null);
    if (!teacherId) {
      return { ok: false, error: 'Inicia sesión como docente autorizado antes de exportar o restaurar respaldos.' };
    }
    const scope = (typeof getDraftAcademicScope === 'function')
      ? getDraftAcademicScope()
      : (typeof window !== 'undefined' && typeof window.getDraftAcademicScope === 'function'
        ? window.getDraftAcademicScope()
        : null);
    if (!scope || !scope.cicloEscolar || !scope.grupo) {
      return { ok: false, error: 'No se pudo determinar el ciclo escolar y grupo activos para aislar el respaldo.' };
    }
    const st = (typeof state !== 'undefined' && state) ? state : (typeof window !== 'undefined' ? window.state : null);
    const cfg = (st && st.config && typeof st.config === 'object') ? st.config : {};
    const rawSchool = String(cfg.escuela || '').trim();
    const rawCycle = String(cfg.cicloEscolar || cfg.cycle || '').trim() || scope.cicloEscolar;
    const rawGroup = String(cfg.gradoGrupo || cfg.group || cfg.grupo || '').trim() || scope.grupo;

    return {
      ok: true,
      teacherId,
      cicloEscolar: scope.cicloEscolar,
      grupo: scope.grupo,
      school: normSeg_(rawSchool),
      rawSchool,
      rawCycle,
      rawGroup,
      sessionGen: currentSessionGen_()
    };
  }

  function hasForbiddenNestedKeys_(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 8) return false;
    if (Array.isArray(obj)) {
      return obj.some(item => hasForbiddenNestedKeys_(item, depth + 1));
    }
    for (const k of Object.keys(obj)) {
      if (FORBIDDEN_PROPERTY_NAMES.has(k)) return true;
      if (hasForbiddenNestedKeys_(obj[k], depth + 1)) return true;
    }
    return false;
  }

  function buildSafeConfigSnapshot_(cfg) {
    const out = {};
    if (!cfg || typeof cfg !== 'object') return out;
    ALLOWED_CONFIG_KEYS.forEach(k => {
      if (cfg[k] !== undefined && cfg[k] !== null && typeof cfg[k] !== 'object') {
        out[k] = cfg[k];
      }
    });
    return out;
  }

  function collectAuthorizedScopedDrafts_(ctx) {
    const keysMap = getDraftKeysMap_();
    const out = {};
    const readFn = (typeof readDraft === 'function') ? readDraft : (typeof window !== 'undefined' ? window.readDraft : null);
    const ctxFn = (typeof getDraftStorageContext === 'function') ? getDraftStorageContext : (typeof window !== 'undefined' ? window.getDraftStorageContext : null);
    if (typeof readFn !== 'function' || typeof ctxFn !== 'function') return out;

    Object.entries(keysMap).forEach(([slot, baseKey]) => {
      const dCtx = ctxFn(baseKey);
      if (!dCtx) return;
      const dOwner = dCtx.owner || dCtx.userId;
      if (dOwner !== ctx.teacherId || dCtx.cicloEscolar !== ctx.cicloEscolar || dCtx.grupo !== ctx.grupo) {
        return;
      }
      if (typeof getScopedDraftKey === 'function' && getScopedDraftKey(baseKey) !== dCtx.storageKey) {
        return;
      }
      const record = readFn(baseKey);
      if (!record || typeof record !== 'object') return;
      // Doble comprobación de propiedad y ámbito del borrador
      if (record.owner && record.owner !== ctx.teacherId) return;
      if (record.scope && (record.scope.cicloEscolar !== ctx.cicloEscolar || record.scope.grupo !== ctx.grupo)) return;
      out[slot] = {
        schemaVersion: 2,
        owner: ctx.teacherId,
        scope: { cicloEscolar: ctx.cicloEscolar, grupo: ctx.grupo },
        baseKey,
        status: String(record.status || 'Guardado'),
        updatedAt: String(record.updatedAt || new Date().toISOString()),
        data: record.data && typeof record.data === 'object' ? JSON.parse(JSON.stringify(record.data)) : {},
        extra: record.extra && typeof record.extra === 'object' ? JSON.parse(JSON.stringify(record.extra)) : null
      };
    });
    return out;
  }

  /**
   * Construye el objeto de respaldo versionado v3 estrictamente acotado al docente y ciclo activos.
   */
  function buildAuthorizedGroupBackupPayload() {
    const ctx = getAuthorizedBackupContext_();
    if (!ctx.ok) {
      throw new Error(ctx.error);
    }
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const scopedDrafts = collectAuthorizedScopedDrafts_(ctx);

    return {
      schema: BACKUP_SCHEMA,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      app: 'Portafolio Docente',
      appVersion: (typeof window !== 'undefined' && window.PORTAFOLIO_WEB_VERSION) ? String(window.PORTAFOLIO_WEB_VERSION) : '3.37',
      exportedAt: new Date().toISOString(),
      fechaLegible: new Date().toLocaleString('es-MX'),
      privacyNotice: BACKUP_PRIVACY_NOTICE,
      scope: {
        teacherId: ctx.teacherId,
        cicloEscolar: ctx.cicloEscolar,
        grupo: ctx.grupo,
        school: ctx.school,
        rawCycle: ctx.rawCycle,
        rawGroup: ctx.rawGroup,
        rawSchool: ctx.rawSchool
      },
      snapshot: {
        config: buildSafeConfigSnapshot_(st.config),
        studentsCount: Array.isArray(st.students) ? st.students.length : 0,
        projectsCount: Array.isArray(st.projects) ? st.projects.length : 0,
        subjectsCount: Array.isArray(st.subjects) ? st.subjects.length : 0,
        students: Array.isArray(st.students) ? JSON.parse(JSON.stringify(st.students)) : [],
        subjects: Array.isArray(st.subjects) ? JSON.parse(JSON.stringify(st.subjects)) : [],
        projects: Array.isArray(st.projects) ? JSON.parse(JSON.stringify(st.projects)) : [],
        stats: st.stats && typeof st.stats === 'object' ? JSON.parse(JSON.stringify(st.stats)) : {}
      },
      scopedDrafts
    };
  }

  /**
   * Valida estrictamente un archivo de respaldo contra la sesión y ámbito escolar activos.
   * Rechaza respaldos de otro docente, grupo, ciclo, escuela, claves desconocidas o propiedades no permitidas.
   */
  function validateBackupPayloadForRestore(data, ctx) {
    if (!ctx || !ctx.ok) {
      return { ok: false, code: 'UNAUTHORIZED', error: (ctx && ctx.error) || 'Sesión docente no autorizada.' };
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, code: 'INVALID_FORMAT', error: 'El archivo no tiene una estructura JSON válida de respaldo.' };
    }

    // Rechazar propiedades raíz no autorizadas (incluyendo localStorageDrafts heredados o llaves arbitrarias)
    const topKeys = Object.keys(data);
    for (const k of topKeys) {
      if (FORBIDDEN_PROPERTY_NAMES.has(k) || !ALLOWED_TOP_KEYS.has(k)) {
        return { ok: false, code: 'UNALLOWED_FIELD', error: `El archivo contiene una propiedad no permitida para restauración (${k}).` };
      }
    }

    if (data.schema !== BACKUP_SCHEMA || data.schemaVersion !== BACKUP_SCHEMA_VERSION) {
      return { ok: false, code: 'INVALID_SCHEMA', error: 'Formato o versión de respaldo no compatible con el esquema seguro v3.' };
    }
    if (!data.exportedAt || Number.isNaN(Date.parse(String(data.exportedAt)))) {
      return { ok: false, code: 'INVALID_DATE', error: 'El respaldo no contiene una fecha válida de exportación.' };
    }
    if (!data.scope || typeof data.scope !== 'object' || Array.isArray(data.scope)) {
      return { ok: false, code: 'MISSING_SCOPE', error: 'El respaldo no declara identidad docente ni ámbito escolar.' };
    }

    const bTeacher = normSeg_(data.scope.teacherId);
    const bCycle = normSeg_(data.scope.cicloEscolar);
    const bGroup = normSeg_(data.scope.grupo);
    const bSchool = normSeg_(data.scope.school);

    if (!bTeacher || !bCycle || !bGroup) {
      return { ok: false, code: 'INCOMPLETE_SCOPE', error: 'El respaldo tiene datos de identidad o ámbito escolar incompletos.' };
    }
    if (bTeacher !== ctx.teacherId) {
      return { ok: false, code: 'TEACHER_MISMATCH', error: 'Respaldo rechazado: pertenece a otro docente y no puede restaurarse en esta cuenta.' };
    }
    if (bCycle !== ctx.cicloEscolar) {
      return { ok: false, code: 'CYCLE_MISMATCH', error: `Respaldo rechazado: corresponde al ciclo ${data.scope.rawCycle || bCycle} y el ciclo activo es ${ctx.rawCycle}. Usa «Revisar respaldo en solo lectura» para consultarlo sin mezclarlo.` };
    }
    if (bGroup !== ctx.grupo) {
      return { ok: false, code: 'GROUP_MISMATCH', error: `Respaldo rechazado: corresponde al grupo ${data.scope.rawGroup || bGroup} y el grupo activo es ${ctx.rawGroup}.` };
    }
    if (ctx.school && bSchool && bSchool !== ctx.school) {
      return { ok: false, code: 'SCHOOL_MISMATCH', error: 'Respaldo rechazado: corresponde a una escuela distinta a la configurada.' };
    }

    // Validar snapshot.config contra lista blanca (sin permitir configuraciones extrañas ni tokens)
    if (data.snapshot && typeof data.snapshot === 'object') {
      if (data.snapshot.config && typeof data.snapshot.config === 'object') {
        for (const ck of Object.keys(data.snapshot.config)) {
          if (!ALLOWED_CONFIG_KEYS.includes(ck) || FORBIDDEN_PROPERTY_NAMES.has(ck)) {
            return { ok: false, code: 'UNALLOWED_CONFIG_KEY', error: `El respaldo incluye una configuración no autorizada (${ck}).` };
          }
        }
      }
      if (hasForbiddenNestedKeys_(data.snapshot)) {
        return { ok: false, code: 'FORBIDDEN_PROP', error: 'El respaldo contiene propiedades reservadas de sesión o permisos y fue rechazado.' };
      }
    }

    // Validar scopedDrafts estrictamente contra DRAFT_KEYS
    const keysMap = getDraftKeysMap_();
    const allowedSlots = new Set(Object.keys(keysMap));
    const validatedDrafts = {};
    if (data.scopedDrafts !== undefined) {
      if (!data.scopedDrafts || typeof data.scopedDrafts !== 'object' || Array.isArray(data.scopedDrafts)) {
        return { ok: false, code: 'INVALID_DRAFTS', error: 'La sección de borradores del respaldo es inválida.' };
      }
      for (const [slot, rec] of Object.entries(data.scopedDrafts)) {
        if (!allowedSlots.has(slot) || FORBIDDEN_PROPERTY_NAMES.has(slot)) {
          return { ok: false, code: 'UNKNOWN_STORAGE_KEY', error: `El respaldo intenta escribir una clave de almacenamiento desconocida o no permitida (${slot}).` };
        }
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
          return { ok: false, code: 'INVALID_DRAFT_ENTRY', error: `El borrador «${slot}» tiene un formato inválido.` };
        }
        const recOwner = normSeg_(rec.owner);
        const recCycle = normSeg_(rec.scope && rec.scope.cicloEscolar);
        const recGroup = normSeg_(rec.scope && rec.scope.grupo);
        if (recOwner !== ctx.teacherId || recCycle !== ctx.cicloEscolar || recGroup !== ctx.grupo) {
          return { ok: false, code: 'DRAFT_SCOPE_MISMATCH', error: `El borrador «${slot}» no coincide con el docente, ciclo o grupo activos.` };
        }
        if (rec.baseKey && rec.baseKey !== keysMap[slot]) {
          return { ok: false, code: 'INVALID_BASE_KEY', error: `Clave interna del borrador «${slot}» alterada o incompatible.` };
        }
        if (hasForbiddenNestedKeys_(rec.data) || hasForbiddenNestedKeys_(rec.extra)) {
          return { ok: false, code: 'FORBIDDEN_DRAFT_PROP', error: `El borrador «${slot}» contiene claves de autenticación o permisos no permitidas.` };
        }
        validatedDrafts[slot] = {
          baseKey: keysMap[slot],
          status: String(rec.status || 'Restaurado de respaldo'),
          updatedAt: String(rec.updatedAt || data.exportedAt),
          data: rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data) ? JSON.parse(JSON.stringify(rec.data)) : {},
          extra: rec.extra && typeof rec.extra === 'object' ? JSON.parse(JSON.stringify(rec.extra)) : null
        };
      }
    }

    return { ok: true, validatedDrafts, scope: data.scope, exportedAt: data.exportedAt, fechaLegible: data.fechaLegible || data.exportedAt };
  }

  /**
   * Valida y resume un respaldo para consulta separada en modo solo lectura (sin escribir ni mezclar datos).
   */
  function inspectBackupPayloadReadOnly(data) {
    const ctx = getAuthorizedBackupContext_();
    if (!ctx.ok) {
      return { ok: false, code: 'UNAUTHORIZED', error: ctx.error };
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, code: 'INVALID_FORMAT', error: 'Archivo JSON inválido.' };
    }
    if (data.schema !== BACKUP_SCHEMA || data.schemaVersion !== BACKUP_SCHEMA_VERSION) {
      return { ok: false, code: 'INVALID_SCHEMA', error: 'Solo se pueden inspeccionar respaldos con el esquema seguro v3 de Portafolio Docente.' };
    }
    const bTeacher = normSeg_(data.scope && data.scope.teacherId);
    if (!bTeacher || bTeacher !== ctx.teacherId) {
      return { ok: false, code: 'TEACHER_MISMATCH', error: 'Por privacidad, solo puedes inspeccionar respaldos pertenecientes a tu propia cuenta docente.' };
    }
    const bCycle = normSeg_(data.scope && data.scope.cicloEscolar);
    const bGroup = normSeg_(data.scope && data.scope.grupo);
    const sameActiveScope = (bCycle === ctx.cicloEscolar && bGroup === ctx.grupo);
    const draftNames = data.scopedDrafts && typeof data.scopedDrafts === 'object' ? Object.keys(data.scopedDrafts) : [];

    return {
      ok: true,
      readOnly: true,
      sameActiveScope,
      schema: data.schema,
      exportedAt: data.exportedAt,
      fechaLegible: data.fechaLegible || data.exportedAt,
      cycle: (data.scope && (data.scope.rawCycle || data.scope.cicloEscolar)) || 'Sin ciclo',
      group: (data.scope && (data.scope.rawGroup || data.scope.grupo)) || 'Sin grupo',
      school: (data.scope && data.scope.rawSchool) || 'Sin escuela registrada',
      studentsCount: Number(data.snapshot?.studentsCount ?? (Array.isArray(data.snapshot?.students) ? data.snapshot.students.length : 0)),
      projectsCount: Number(data.snapshot?.projectsCount ?? (Array.isArray(data.snapshot?.projects) ? data.snapshot.projects.length : 0)),
      draftsCount: draftNames.length,
      draftSlots: draftNames
    };
  }

  /**
   * Aplica exclusivamente borradores locales validados al almacenamiento aislado vigente.
   * NUNCA modifica el estado operativo confirmado por el servidor (state) ni Google Sheets.
   */
  function applyValidatedDraftsRestore_(validatedDrafts, startCtx) {
    // Verificar sesión vigente nuevamente al finalizar la operación asíncrona
    const endCtx = getAuthorizedBackupContext_();
    if (!endCtx.ok || endCtx.sessionGen !== startCtx.sessionGen || endCtx.teacherId !== startCtx.teacherId ||
        endCtx.cicloEscolar !== startCtx.cicloEscolar || endCtx.grupo !== startCtx.grupo) {
      throw new Error('Operación cancelada: la sesión docente o el ámbito escolar cambió durante la lectura del archivo.');
    }
    const saveFn = (typeof saveDraftRecord === 'function') ? saveDraftRecord : (typeof window !== 'undefined' ? window.saveDraftRecord : null);
    if (typeof saveFn !== 'function') {
      throw new Error('Módulo de borradores aislados no disponible.');
    }
    let restoredCount = 0;
    Object.values(validatedDrafts).forEach(item => {
      const saved = saveFn(item.baseKey, {
        status: item.status,
        updatedAt: item.updatedAt,
        data: item.data,
        extra: item.extra
      });
      if (saved) restoredCount += 1;
    });
    try {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('drafts-updated'));
    } catch (_) {}
    return restoredCount;
  }

  function downloadGroupBackup() {
    try {
      const backupData = buildAuthorizedGroupBackupPayload();
      const groupSlug = normSeg_(backupData.scope.rawGroup || backupData.scope.grupo) || 'GRUPO';
      const cycleSlug = normSeg_(backupData.scope.rawCycle || backupData.scope.cicloEscolar) || 'CICLO';
      const dateStr = new Date().toISOString().slice(0, 10);

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `respaldo-portafolio-docente-${groupSlug}-${cycleSlug}-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (typeof toast === 'function') {
        toast('✓ Respaldo privado descargado (solo tu sesión y ciclo activo). Guárdalo de forma confidencial.');
      }
      return backupData;
    } catch (err) {
      console.error('Error al generar respaldo:', err);
      if (typeof toast === 'function') toast(err.message || 'No se pudo generar el respaldo.', true);
      return null;
    }
  }

  function restoreGroupBackupFromFile(file) {
    if (!file) return Promise.resolve({ ok: false, error: 'No se seleccionó archivo.' });
    const startCtx = getAuthorizedBackupContext_();
    if (!startCtx.ok) {
      if (typeof toast === 'function') toast(startCtx.error, true);
      return Promise.resolve({ ok: false, code: 'UNAUTHORIZED', error: startCtx.error });
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = function () {
        const msg = 'No se pudo leer el archivo de respaldo seleccionado.';
        if (typeof toast === 'function') toast(msg, true);
        resolve({ ok: false, code: 'READ_ERROR', error: msg });
      };
      reader.onload = function (e) {
        try {
          // Re-validar sesión al finalizar lectura asíncrona antes de procesar
          const midCtx = getAuthorizedBackupContext_();
          if (!midCtx.ok || midCtx.sessionGen !== startCtx.sessionGen || midCtx.teacherId !== startCtx.teacherId) {
            throw new Error('Operación cancelada: la sesión docente cambió o expiró durante la lectura del archivo.');
          }
          const data = JSON.parse(String(e.target.result || ''));
          const check = validateBackupPayloadForRestore(data, midCtx);
          if (!check.ok) {
            if (typeof toast === 'function') toast(check.error, true);
            resolve(check);
            return;
          }

          const draftCount = Object.keys(check.validatedDrafts).length;
          if (draftCount === 0) {
            const msg = 'El respaldo es válido para tu sesión y ciclo activo, pero no contiene borradores locales pendientes que restaurar. Los datos confirmados del servidor se mantienen intactos.';
            if (typeof toast === 'function') toast(msg, false);
            resolve({ ok: true, restoredDrafts: 0, message: msg });
            return;
          }

          const confirmMsg = `Se restaurarán ${draftCount} borrador(es) local(es) del respaldo del ${check.fechaLegible} para tu cuenta y ciclo activo (${midCtx.rawGroup} · ${midCtx.rawCycle}).\n\nEsta acción NO sobrescribe Google Sheets ni los datos confirmados por el servidor.\n\n¿Deseas continuar?`;
          if (typeof confirm === 'function' && !confirm(confirmMsg)) {
            resolve({ ok: false, code: 'CANCELLED', error: 'Restauración cancelada por el usuario.' });
            return;
          }

          const restoredCount = applyValidatedDraftsRestore_(check.validatedDrafts, startCtx);
          const okMsg = `✓ Se restauraron ${restoredCount} borrador(es) local(es) aislados sin modificar los datos confirmados del servidor.`;
          if (typeof toast === 'function') toast(okMsg, false);
          resolve({ ok: true, restoredDrafts: restoredCount, message: okMsg });
        } catch (err) {
          const msg = err && err.message ? err.message : 'No fue posible validar o restaurar el respaldo.';
          if (typeof toast === 'function') toast(msg, true);
          resolve({ ok: false, code: 'RESTORE_ERROR', error: msg });
        }
      };
      reader.readAsText(file);
    });
  }

  function inspectGroupBackupReadOnlyFile(file, targetEl) {
    if (!file) return Promise.resolve({ ok: false, error: 'No se seleccionó archivo.' });
    const startCtx = getAuthorizedBackupContext_();
    if (!startCtx.ok) {
      if (typeof toast === 'function') toast(startCtx.error, true);
      return Promise.resolve({ ok: false, code: 'UNAUTHORIZED', error: startCtx.error });
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve({ ok: false, error: 'No se pudo leer el archivo.' });
      reader.onload = (e) => {
        try {
          const endCtx = getAuthorizedBackupContext_();
          if (!endCtx.ok || endCtx.sessionGen !== startCtx.sessionGen || endCtx.teacherId !== startCtx.teacherId) {
            throw new Error('La sesión cambió durante la lectura del archivo.');
          }
          const data = JSON.parse(String(e.target.result || ''));
          const info = inspectBackupPayloadReadOnly(data);
          if (targetEl && typeof document !== 'undefined') {
            const esc = (typeof escapeHtml === 'function') ? escapeHtml : (v => String(v ?? ''));
            if (!info.ok) {
              targetEl.innerHTML = `<div class="sm-honesty-note" style="border-left-color:#B42318;background:#FEE4E2;color:#7F1D1D;">${esc(info.error)}</div>`;
            } else {
              targetEl.innerHTML = `
                <div class="sm-subbox" style="margin-top:10px;border-left:4px solid var(--pd-petrol);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>Vista previa en solo lectura (sin mezclar con el ciclo activo)</strong>
                    <span class="badge">${info.sameActiveScope ? 'Mismo ciclo activo' : 'Ciclo o grupo histórico'}</span>
                  </div>
                  <p class="muted" style="margin:6px 0 0;font-size:13px;">
                    Fecha: <strong>${esc(info.fechaLegible)}</strong> · Ciclo: <strong>${esc(info.cycle)}</strong> · Grupo: <strong>${esc(info.group)}</strong> · Escuela: ${esc(info.school)}
                  </p>
                  <p class="muted" style="margin:4px 0 0;font-size:13px;">
                    Resumen del archivo: <strong>${info.studentsCount}</strong> alumnos · <strong>${info.projectsCount}</strong> proyectos · <strong>${info.draftsCount}</strong> borrador(es) locales. Ningún dato de tu sesión actual fue modificado.
                  </p>
                </div>`;
            }
          }
          resolve(info);
        } catch (err) {
          const res = { ok: false, error: (err && err.message) || 'Archivo JSON inválido.' };
          if (targetEl) targetEl.textContent = res.error;
          resolve(res);
        }
      };
      reader.readAsText(file);
    });
  }

  function updateSettingsStats() {
    const sc = document.getElementById('settingsStudentCount');
    const pc = document.getElementById('settingsProjectCount');
    const cy = document.getElementById('settingsCycleLabel');
    const gr = document.getElementById('settingsGroupLabel');
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    if (sc) sc.textContent = (st.students || []).length;
    if (pc) pc.textContent = (st.projects || []).length;
    const id = window.PortafolioIdentity?.get?.() || {};
    if (cy) cy.textContent = id.cycle || 'Sin configurar';
    if (gr) gr.textContent = id.gradeGroup || 'Sin configurar';
  }

  window.PortafolioBackup = {
    SCHEMA: BACKUP_SCHEMA,
    SCHEMA_VERSION: BACKUP_SCHEMA_VERSION,
    PRIVACY_NOTICE: BACKUP_PRIVACY_NOTICE,
    buildPayload: buildAuthorizedGroupBackupPayload,
    validateForRestore: (data) => validateBackupPayloadForRestore(data, getAuthorizedBackupContext_()),
    inspectReadOnlyPayload: inspectBackupPayloadReadOnly,
    inspectReadOnlyFile: inspectGroupBackupReadOnlyFile,
    download: downloadGroupBackup,
    restoreFromFile: restoreGroupBackupFromFile
  };
  window.downloadGroupBackup = downloadGroupBackup;
  window.restoreGroupBackupFromFile = restoreGroupBackupFromFile;
  window.inspectGroupBackupReadOnlyFile = inspectGroupBackupReadOnlyFile;
  window.updateSettingsStats = updateSettingsStats;
})();
