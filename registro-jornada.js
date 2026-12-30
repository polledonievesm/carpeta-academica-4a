/* ==========================================================================
   REGISTRO DIARIO EN 2 PASOS, EVALUACIÓN POR PDA Y CONDUCTA SEMANAL
   Carpeta Académica - 4.º Grado
   ========================================================================== */

(function () {
  'use strict';

  const DRAFT_JORNADA_KEY = 'carpeta_academica_jornada_draft_v2';
  let currentDailyMode = 'jornada'; // 'jornada', 'single', 'consulta'
  let currentStep = 'activities'; // 'activities' (Paso 1) o 'evaluation' (Paso 2)
  let currentEvaluatingActId = null;

  // Actividades del día actual
  let jornadaActivities = [
    {
      id: 'act-1',
      materia: 'Lenguajes',
      actividad: '',
      material: 'Lenguajes',
      tipoActividad: 'Clase',
      paginas: '',
      pdaTema: '',
      saved: false
    },
    {
      id: 'act-2',
      materia: 'Saberes y Pensamiento Científico',
      actividad: '',
      material: 'Saberes y Pensamiento Científico',
      tipoActividad: 'Clase',
      paginas: '',
      pdaTema: '',
      saved: false
    }
  ];
  let jornadaNextId = 3;

  // Alumnos y evaluaciones
  let allGroupStudents = [];
  let dayAttendanceMap = {}; // id -> { status: 'A'|'F'|'R'|'J', note: '' }
  let jornadaStudents = []; // Alumnos a evaluar (presentes + justificados)
  let jornadaEvaluations = {}; // actId -> { studentId -> { entrega, desempeno, observacion, conducta, nota, evaluated } }
  let isSavingJornada = false;
  let activeJornadaDate = ''; // Fecha actualmente activa en el modelo en memoria
  let jornadaStudentsDate = ''; // Fecha a la que pertenecen los alumnos y asistencia vigentes en memoria
  let isDateAttendanceLoading = false; // Indica si hay una consulta de asistencia en curso
  let loadDateRequestId = 0;   // Secuencia para descartar respuestas asíncronas tardías de fecha
  let evalDataRequestId = 0;   // Secuencia para descartar respuestas asíncronas tardías de actividad

  // Invalidar cualquier consulta de detalle en vuelo al cambiar de contexto
  function invalidateDetailQueries() {
    evalDataRequestId++;
    currentEvaluatingActId = null;
  }

  function getToday() {
    if (typeof window.todayCancun === 'function') {
      return window.todayCancun();
    }
    return new Date().toISOString().slice(0, 10);
  }

  function showToast(msg, isError) {
    if (typeof window.toast === 'function') {
      window.toast(msg, isError);
    } else {
      alert(msg);
    }
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sortStudents(list) {
    if (typeof window.sortStudentsAlphabetically === 'function') {
      return window.sortStudentsAlphabetically(list);
    }
    return (list || []).slice().sort((a, b) => {
      const nameA = String(a.name || a.nombreCompleto || '').trim();
      const nameB = String(b.name || b.nombreCompleto || '').trim();
      return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' });
    });
  }

  function getSubjects() {
    if (window.state && Array.isArray(window.state.subjects) && window.state.subjects.length) {
      return window.state.subjects.map(s => s.nombre || s);
    }
    return [
      'Lenguajes',
      'Saberes y Pensamiento Científico',
      'Saberes y Pensamiento Matemático',
      'Ética, Naturaleza y Sociedades',
      'De lo Humano y lo Comunitario',
      'Inglés',
      'Educación Física',
      'Artes'
    ];
  }

  // Resolver ID de proyecto válido obligatorio para Google Sheets
  async function resolveValidProjectId(materia) {
    let projects = window.state?.projects || [];
    if (!projects.length && typeof window.server === 'function') {
      try {
        const boot = await window.server('getBootstrapDataLite');
        if (boot?.projects?.length) {
          window.state = Object.assign(window.state || {}, boot);
          projects = boot.projects;
        }
      } catch (e) {
        console.warn('Carga de proyectos para vinculación:', e);
      }
    }

    if (!projects.length) {
      return '';
    }

    const normMat = String(materia || '').trim().toLowerCase();

    // 1. Proyecto activo que coincida exactamente con la materia o campo formativo
    const matchActive = projects.find(p => p.estado === 'Activo' && (
      String(p.campoFormativo || '').toLowerCase() === normMat ||
      String(p.materia || '').toLowerCase() === normMat ||
      (normMat.includes('matemát') && String(p.campoFormativo || '').toLowerCase().includes('científico'))
    ));
    if (matchActive) return String(matchActive.id);

    // 2. Cualquier proyecto que coincida con el campo formativo
    const matchAny = projects.find(p => (
      String(p.campoFormativo || '').toLowerCase() === normMat ||
      String(p.materia || '').toLowerCase() === normMat ||
      (normMat.includes('matemát') && String(p.campoFormativo || '').toLowerCase().includes('científico'))
    ));
    if (matchAny) return String(matchAny.id);

    // 3. Primer proyecto activo disponible
    const anyActive = projects.find(p => p.estado === 'Activo');
    if (anyActive) return String(anyActive.id);

    // 4. Primer proyecto cualquiera del grupo
    return String(projects[0].id);
  }

  // Guardado continuo automático en borrador (localStorage)
  function saveDraftToStorage(customDate) {
    try {
      const dateInput = document.getElementById('jornadaDate');
      const date = customDate || activeJornadaDate || dateInput?.value || getToday();
      if (!date) return false;

      // Si se pasa customDate y es diferente de la fecha activa en memoria,
      // no debemos sobreescribir customDate con las actividades o evaluaciones de la fecha activa
      if (customDate && activeJornadaDate && customDate !== activeJornadaDate) {
        return false;
      }

      // Evitar serializar un estado incompleto o transitorio durante la carga de una nueva fecha
      if (isDateAttendanceLoading && (!jornadaActivities || !jornadaActivities.length)) {
        return false;
      }

      const draft = {
        date,
        activities: jornadaActivities,
        evaluations: jornadaEvaluations,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(DRAFT_JORNADA_KEY + '_' + date, JSON.stringify(draft));
      showAutosaveIndicator();
      return true;
    } catch (e) {
      console.warn('Error al guardar borrador local:', e);
      return false;
    }
  }

  // Actualizar borrador almacenado de una fecha específica sin alterar la fecha visual activa
  function updateStoredDraftForDate(date, actId, serverClassId, sentActRev, evalRevsSnapshot) {
    try {
      const raw = localStorage.getItem(DRAFT_JORNADA_KEY + '_' + date);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (!draft || !Array.isArray(draft.activities)) return;

      const act = draft.activities.find(a => a.id === actId);
      if (act) {
        if (serverClassId) act.serverClassId = serverClassId;
        // Solo marcar guardada si la versión en borrador coincide exactamente con la enviada
        if ((act._rev || 1) === sentActRev) {
          act.saved = true;
          act._dirty = false;
          if (act._pendingOperation && act._pendingOperation.sentRev === sentActRev) {
            act._pendingOperation = null;
          }
        }
      }

      if (draft.evaluations && draft.evaluations[actId] && evalRevsSnapshot) {
        Object.keys(evalRevsSnapshot).forEach(sid => {
          const e = draft.evaluations[actId][sid];
          if (e && (e._rev || 1) === evalRevsSnapshot[sid]) {
            e._dirty = false;
          }
        });
      }

      // Comprobar si todas las actividades de esa fecha están guardadas y no tienen modificaciones pendientes
      const allActsSaved = draft.activities.every(a => a.saved && !a._dirty);
      let hasAnyDirty = false;
      if (draft.evaluations) {
        draft.activities.forEach(a => {
          const actE = draft.evaluations[a.id] || {};
          if (Object.values(actE).some(e => e._dirty)) hasAnyDirty = true;
        });
      }

      if (allActsSaved && !hasAnyDirty) {
        clearDraftFromStorage(date);
      } else {
        draft.updatedAt = new Date().toISOString();
        localStorage.setItem(DRAFT_JORNADA_KEY + '_' + date, JSON.stringify(draft));
      }
    } catch (e) {
      console.warn('Error al actualizar borrador en segundo plano:', e);
    }
  }

  function restoreDraftFromStorage(date) {
    try {
      const raw = localStorage.getItem(DRAFT_JORNADA_KEY + '_' + date);
      if (!raw) return false;
      const draft = JSON.parse(raw);
      if (draft && Array.isArray(draft.activities) && draft.evaluations) {
        // Compatibilidad con borradores previos: asegurar _rev y _dirty válidos
        draft.activities.forEach(a => {
          if (typeof a._rev !== 'number') a._rev = 1;
          if (typeof a._dirty !== 'boolean') a._dirty = !a.saved;
        });
        Object.keys(draft.evaluations).forEach(actId => {
          const actE = draft.evaluations[actId] || {};
          Object.keys(actE).forEach(sid => {
            const ev = actE[sid];
            if (typeof ev._rev !== 'number') ev._rev = 1;
            if (typeof ev._dirty !== 'boolean') ev._dirty = false;
          });
        });
        jornadaActivities = draft.activities;
        jornadaEvaluations = draft.evaluations;
        return true;
      }
    } catch (e) {}
    return false;
  }

  function clearDraftFromStorage(date) {
    try {
      localStorage.removeItem(DRAFT_JORNADA_KEY + '_' + date);
    } catch (e) {}
  }

  function showAutosaveIndicator() {
    const indicator = document.getElementById('jornadaAutosaveBadge');
    if (indicator) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      indicator.innerHTML = `<span style="color:#0a8754;font-weight:700;">✓ Borrador guardado automáticamente (${timeStr})</span>`;
      indicator.classList.remove('hidden-control');
    }
  }

  // Obtener lista de PDAs / Temas disponibles según la materia
  function getPdasForSubject(materia) {
    const list = [];
    const matNorm = String(materia || '').toLowerCase();

    // 1. Matemáticas
    if (matNorm.includes('matemát') || matNorm.includes('matemat') || matNorm.includes('científico') || matNorm.includes('cientifico')) {
      if (Array.isArray(window.BANCO_OBSERVACIONES_MATEMATICAS)) {
        const seenTemas = new Set();
        window.BANCO_OBSERVACIONES_MATEMATICAS.forEach(item => {
          if (item.tema && !seenTemas.has(item.tema)) {
            seenTemas.add(item.tema);
            list.push({
              area: 'Matemáticas',
              bloque: item.bloque || '',
              tema: item.tema,
              label: (item.bloque ? item.bloque + ': ' : '') + item.tema
            });
          }
        });
      }
    }

    // 2. Banco general de PDA (Lenguajes, Ética, De lo Humano, etc.)
    if (Array.isArray(window.BANCO_OBSERVACIONES_PDA)) {
      const seenPdas = new Set();
      window.BANCO_OBSERVACIONES_PDA.forEach(item => {
        const itemCampo = String(item.campo || '').toLowerCase();
        let match = false;
        if (matNorm.includes('lenguaje') && itemCampo.includes('lenguaje')) match = true;
        else if (matNorm.includes('ética') && itemCampo.includes('ética')) match = true;
        else if (matNorm.includes('humano') && itemCampo.includes('humano')) match = true;
        else if (matNorm.includes('científico') && itemCampo.includes('científico')) match = true;

        if (match && item.pda && !seenPdas.has(item.pda)) {
          seenPdas.add(item.pda);
          list.push({
            area: item.campo,
            bloque: item.contenido || '',
            tema: item.pda,
            label: item.pda
          });
        }
      });
    }

    return list;
  }

  // Obtener las 5 observaciones del banco para una materia, tema y nivel
  function getObservationsForPda(materia, temaOrPda, nivel) {
    const results = [];
    const normTema = String(temaOrPda || '').trim().toLowerCase();
    const normNivel = String(nivel || 'Logrado').trim().toLowerCase();

    // Buscar en Banco de Matemáticas
    if (Array.isArray(window.BANCO_OBSERVACIONES_MATEMATICAS) && normTema) {
      window.BANCO_OBSERVACIONES_MATEMATICAS.forEach(item => {
        if (String(item.tema || '').trim().toLowerCase() === normTema &&
            String(item.nivel || '').trim().toLowerCase() === normNivel) {
          results.push(item.texto);
        }
      });
    }

    // Buscar en Banco de PDA
    if (!results.length && Array.isArray(window.BANCO_OBSERVACIONES_PDA) && normTema) {
      window.BANCO_OBSERVACIONES_PDA.forEach(item => {
        if ((String(item.pda || '').trim().toLowerCase() === normTema ||
             String(item.contenido || '').trim().toLowerCase() === normTema) &&
            String(item.nivel || '').trim().toLowerCase() === normNivel) {
          results.push(item.texto);
        }
      });
    }

    // Observaciones pedagógicas predeterminadas si no se encontró el tema específico
    if (!results.length) {
      if (normNivel === 'logrado') {
        results.push(
          'Resuelve y realiza las actividades demostrando dominio del aprendizaje.',
          'Identifica con facilidad los conceptos y los aplica sin necesidad de ayuda.',
          'Explica con sus propias palabras los procedimientos y conceptos trabajados.',
          'Muestra constancia, orden, limpieza y precisión en sus trabajos diarios.',
          'Alcanzó satisfactoriamente el aprendizaje esperado programado para la jornada.'
        );
      } else if (normNivel === 'en proceso') {
        results.push(
          'Comprende el procedimiento básico, pero requiere afianzar algunos pasos.',
          'Muestra avances significativos, necesitando guía en ejercicios más complejos.',
          'Realiza la actividad con algunas indicaciones y acompañamiento docente.',
          'Resuelve ejercicios pero necesita revisar sus respuestas antes de entregar.',
          'Está en proceso de consolidar el aprendizaje esperado de la sesión.'
        );
      } else if (normNivel === 'requiere apoyo') {
        results.push(
          'Requiere apoyo personalizado y ejemplos sencillos para comprender el tema.',
          'Se le dificulta seguir los pasos requeridos sin acompañamiento cercano.',
          'Necesita mayor tiempo y práctica guiada para completar sus actividades.',
          'Requiere orientación constante para mantenerse enfocado en la tarea.',
          'Presenta dificultad en este aprendizaje; se sugiere practicar en casa.'
        );
      } else {
        results.push(
          'Pendiente de entrega (falta justificada con tolerancia de 5 días hábiles).',
          'Actividad pendiente por ausencia justificada del alumno.',
          'En espera de entrega para regularización académica.'
        );
      }
    }

    return results.slice(0, 5);
  }

  // Cambiar entre pestañas principales: 'jornada', 'single', 'consulta'
  function switchMode(mode, options = {}) {
    const skipLoadAttendance = Boolean(options && options.skipLoadAttendance);
    if (currentDailyMode === 'jornada' && mode !== 'jornada') {
      invalidateDetailQueries();
    }
    const isAlreadyInMode = (currentDailyMode === mode);
    currentDailyMode = mode;
    const btnJornada = document.getElementById('btnModeJornada');
    const btnSingle = document.getElementById('btnModeSingleActivity');
    const btnConsulta = document.getElementById('btnModeConsulta');

    const jornadaWrap = document.getElementById('jornadaWrap');
    const singleWrap = document.getElementById('classForm');
    const consultaWrap = document.getElementById('dailyConsultaWrap');

    btnJornada?.classList.toggle('primary', mode === 'jornada');
    btnSingle?.classList.toggle('primary', mode === 'single');
    btnConsulta?.classList.toggle('primary', mode === 'consulta');

    jornadaWrap?.classList.toggle('hidden-control', mode !== 'jornada');
    singleWrap?.classList.toggle('hidden-control', mode !== 'single');
    consultaWrap?.classList.toggle('hidden-control', mode !== 'consulta');

    if (mode === 'jornada') {
      showStep('activities');
      initJornada();
    } else if (mode === 'single') {
      if (typeof window.renderClassOptions === 'function') window.renderClassOptions();
      const dateEl = document.getElementById('classDate');
      if (dateEl && !dateEl.value) dateEl.value = getToday();
      if (!skipLoadAttendance && (!isAlreadyInMode || !singleWrap || singleWrap.classList.contains('hidden-control')) && typeof window.loadClassAttendance === 'function') {
        window.loadClassAttendance();
      }
    } else if (mode === 'consulta') {
      initConsultaView();
    }
  }
  window.switchDailyMode = switchMode;
  window.openJornadaCapture = function (options) {
    switchMode('jornada', options);
  };

  // Mostrar Paso 1 (actividades) o Paso 2 (calificar actividad)
  async function showStep(step, actId = null) {
    currentStep = step;

    const stepActivities = document.getElementById('jornadaActivitiesStep');
    const stepEvaluation = document.getElementById('jornadaEvaluationStep');

    if (step === 'activities') {
      invalidateDetailQueries();
      stepActivities?.classList.remove('hidden-control');
      stepEvaluation?.classList.add('hidden-control');
      renderActivitiesList();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (step === 'evaluation') {
      stepActivities?.classList.add('hidden-control');
      stepEvaluation?.classList.remove('hidden-control');

      const targetDate = activeJornadaDate || document.getElementById('jornadaDate')?.value || getToday();
      const targetActId = actId;
      const thisEvalRequestId = ++evalDataRequestId;
      currentEvaluatingActId = actId;

      renderEvaluationView(actId);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Si la actividad ya estaba guardada en el servidor, cargar evaluaciones remotas
      const act = jornadaActivities.find(a => a.id === actId);
      if (act && act.saved && act.serverClassId && typeof window.server === 'function') {
        try {
          const classData = await window.server('getClassRecord', act.serverClassId);
          // Validar vigencia estricta: si hubo un cambio de actividad (1 -> 2 -> 1) o de fecha, descartar
          if (thisEvalRequestId !== evalDataRequestId ||
              targetDate !== activeJornadaDate ||
              currentEvaluatingActId !== targetActId ||
              currentStep !== 'evaluation') {
            return;
          }
          if (classData && Array.isArray(classData.evaluations)) {
            if (!jornadaEvaluations[actId]) jornadaEvaluations[actId] = {};
            classData.evaluations.forEach(row => {
              const currentEval = jornadaEvaluations[actId][row.alumnoId];
              // Punto 3: No sobrescribir si el alumno tiene modificaciones locales pendientes (_dirty)
              if (currentEval && currentEval._dirty) {
                return;
              }
              const hasEntrega = Boolean(row.trabajo && row.trabajo !== 'Pendiente');
              jornadaEvaluations[actId][row.alumnoId] = {
                entrega: row.trabajo === 'Completo' ? 'Entregado' : (row.trabajo === 'No trabajó' ? 'No entregado' : (row.trabajo || '')),
                desempeno: row.desempeno || '',
                observacion: row.observacionLibre || '',
                conducta: row.conducta || '',
                nota: '',
                evaluated: hasEntrega,
                _dirty: false,
                _rev: currentEval?._rev || 1,
                _modifiedAt: 0
              };
            });
            renderEvaluationView(actId);
          }
        } catch (e) {
          if (thisEvalRequestId !== evalDataRequestId ||
              targetDate !== activeJornadaDate ||
              currentEvaluatingActId !== targetActId ||
              currentStep !== 'evaluation') {
            return;
          }
          console.warn('Carga de evaluaciones de la actividad:', e);
        }
      }
    }
  }

  // Navegación de fecha (Anterior, Siguiente, Hoy)
  function changeDateByOffset(offset) {
    const input = document.getElementById('jornadaDate');
    if (!input || !input.value) return;
    const parts = input.value.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    input.value = `${y}-${m}-${day}`;
    loadAttendanceForDate(input.value);
  }

  // Cargar asistencia y actividades existentes de la fecha
  async function loadAttendanceForDate(date) {
    const notice = document.getElementById('jornadaAttendanceNotice');
    const justAlert = document.getElementById('jornadaJustifiedAlert');
    const justText = document.getElementById('jornadaJustifiedText');
    if (!date) return;

    const isSameDate = (activeJornadaDate === date);

    // Evitar solicitudes concurrentes redundantes para la misma fecha en vuelo
    if (isSameDate && isDateAttendanceLoading) {
      return;
    }

    // Si había una fecha previa activa y es distinta, persistir su borrador antes de cambiar
    if (activeJornadaDate && !isSameDate) {
      const savedOk = saveDraftToStorage(activeJornadaDate);
      if (!savedOk) {
        const dateInputEl = document.getElementById('jornadaDate');
        if (dateInputEl && dateInputEl.value !== activeJornadaDate) {
          dateInputEl.value = activeJornadaDate;
        }
        showToast('No se pudo respaldar el borrador en disco. Cambio de fecha cancelado para no perder datos.', true);
        return;
      }
    }

    // Invalidar cualquier consulta de detalle pendiente al iniciar una nueva carga de fecha
    invalidateDetailQueries();

    const thisRequestId = ++loadDateRequestId;
    activeJornadaDate = date;
    isDateAttendanceLoading = true;

    const dateInput = document.getElementById('jornadaDate');
    if (dateInput && dateInput.value !== date) {
      dateInput.value = date;
    }

    if (notice) {
      notice.className = 'class-attendance-notice';
      notice.textContent = 'Consultando asistencia y actividades de la fecha…';
    }

    let hasLocalDraft = false;

    if (!isSameDate) {
      // Cambio de fecha: desvincular inmediatamente alumnos y asistencia previos
      jornadaStudents = [];
      dayAttendanceMap = {};
      jornadaStudentsDate = '';

      // Si estábamos en evaluación de una actividad de la fecha anterior, volver al listado
      if (currentStep === 'evaluation') {
        showStep('activities');
      }

      hasLocalDraft = restoreDraftFromStorage(date);
      if (!hasLocalDraft) {
        jornadaActivities = [
          { id: 'act-1', materia: 'Lenguajes', actividad: '', material: 'Lenguajes', tipoActividad: 'Clase', paginas: '', pdaTema: '', saved: false, _dirty: false, _rev: 1 },
          { id: 'act-2', materia: 'Saberes y Pensamiento Científico', actividad: '', material: 'Saberes y Pensamiento Científico', tipoActividad: 'Clase', paginas: '', pdaTema: '', saved: false, _dirty: false, _rev: 1 }
        ];
        jornadaEvaluations = {};
      }
    } else {
      // Misma fecha activa (reentrada, recarga o evento de actualización):
      // NUNCA descartar ni sobrescribir los cambios recientes en memoria.
      // Reconciliar con localStorage protegiendo el trabajo pendiente en memoria:
      try {
        const raw = localStorage.getItem(DRAFT_JORNADA_KEY + '_' + date);
        if (raw) {
          const stored = JSON.parse(raw);
          if (stored && Array.isArray(stored.activities)) {
            hasLocalDraft = true;
            stored.activities.forEach(sAct => {
              const memAct = jornadaActivities.find(a => a.id === sAct.id);
              if (!memAct) {
                jornadaActivities.push(sAct);
              } else if (!memAct._dirty && (sAct._rev || 1) > (memAct._rev || 1)) {
                Object.assign(memAct, sAct);
              }
            });
            if (stored.evaluations) {
              Object.keys(stored.evaluations).forEach(actId => {
                if (!jornadaEvaluations[actId]) jornadaEvaluations[actId] = {};
                const sEvals = stored.evaluations[actId] || {};
                Object.keys(sEvals).forEach(sid => {
                  const sEval = sEvals[sid];
                  const memEval = jornadaEvaluations[actId][sid];
                  if (!memEval) {
                    jornadaEvaluations[actId][sid] = sEval;
                  } else if (!memEval._dirty && (sEval._rev || 1) > (memEval._rev || 1)) {
                    jornadaEvaluations[actId][sid] = sEval;
                  }
                });
              });
            }
          }
        }
      } catch (storageErr) {
        // Si falla localStorage, se conserva el estado en memoria intacto
        console.warn('Lectura de almacenamiento local omitida:', storageErr);
      }
    }

    renderActivitiesList();

    try {
      let dayData = null;
      let dailyReport = null;
      let queryError = null;

      if (typeof window.server === 'function') {
        try {
          const results = await Promise.all([
            window.server('getDayData', date),
            window.server('getDailyAcademicReport', date)
          ]);
          dayData = results[0];
          dailyReport = results[1];
        } catch (err) {
          queryError = err;
        }
      }

      // Validar vigencia estricta post-await 1: si la solicitud es obsoleta (ej. A -> B -> A), descartar
      if (thisRequestId !== loadDateRequestId || date !== activeJornadaDate) {
        return;
      }

      if (queryError) {
        isDateAttendanceLoading = false;
        console.warn('Error al consultar datos de la fecha:', queryError);
        const isSessionErr = (typeof window.isSessionError === 'function' && window.isSessionError(queryError?.message));
        if (notice && !isSessionErr) {
          notice.className = 'class-attendance-notice error';
          notice.textContent = 'No se pudo consultar el servidor. Conservando la información local.';
        }
        if (jornadaStudentsDate !== date) {
          jornadaStudents = [];
          dayAttendanceMap = {};
        }
        renderActivitiesList();
        if (currentStep === 'evaluation' && currentEvaluatingActId) {
          renderEvaluationView(currentEvaluatingActId);
        }
        return;
      }

      const existing = dayData?.existing || {};
      const registeredIds = Object.keys(existing);
      dayAttendanceMap = {};

      const presentIds = new Set();
      const justifiedIds = new Set();
      const absentIds = new Set();

      registeredIds.forEach(id => {
        const val = existing[id];
        const st = String(typeof val === 'object' ? (val?.status || '') : val).trim().toUpperCase();
        const note = typeof val === 'object' ? (val?.note || '') : '';
        dayAttendanceMap[id] = { status: st, note: note };

        if (st === 'A' || st === 'R' || st === 'PRESENTE' || st === 'RETARDO') {
          presentIds.add(String(id));
          const num = Number(id);
          if (!isNaN(num)) presentIds.add(String(num));
        } else if (st === 'J' || st === 'JUSTIFICADO' || st === 'JUSTIFICADA') {
          justifiedIds.add(String(id));
          const num = Number(id);
          if (!isNaN(num)) justifiedIds.add(String(num));
        } else if (st === 'F' || st === 'FALTA') {
          absentIds.add(String(id));
          const num = Number(id);
          if (!isNaN(num)) absentIds.add(String(num));
        }
      });

      // Obtener todos los alumnos del grupo
      let allStudents = (window.state && Array.isArray(window.state.students) && window.state.students.length > 0)
        ? window.state.students
        : (window.state?.attendance?.students || []);

      if (!allStudents.length && typeof window.server === 'function') {
        try {
          const boot = await window.server('getBootstrapDataLite');
          // Validar vigencia estricta post-await 2:
          if (thisRequestId !== loadDateRequestId || date !== activeJornadaDate) {
            return;
          }
          if (boot?.students?.length) {
            window.state = Object.assign(window.state || {}, boot);
            allStudents = boot.students;
          }
        } catch (e) {
          if (thisRequestId !== loadDateRequestId || date !== activeJornadaDate) {
            return;
          }
          console.warn('Carga diferida de alumnos:', e);
        }
      }

      allGroupStudents = sortStudents(allStudents);

      // Alumnos a evaluar: Presentes y Justificados (para regularización)
      jornadaStudents = allGroupStudents.filter((s, idx) => {
        const sid = String(s.id);
        const snum = Number(s.id);
        const isPres = presentIds.has(sid) || (!isNaN(snum) && presentIds.has(String(snum))) || presentIds.has(String(idx + 1));
        const isJust = justifiedIds.has(sid) || (!isNaN(snum) && justifiedIds.has(String(snum))) || justifiedIds.has(String(idx + 1));
        return isPres || isJust;
      });
      jornadaStudentsDate = date;
      isDateAttendanceLoading = false;

      // 1. Si el servidor tiene actividades registradas en esta fecha, reconciliar con el borrador local
      if (dailyReport && Array.isArray(dailyReport.activities) && dailyReport.activities.length > 0) {
        const remoteActs = dailyReport.activities.map((a, i) => {
          const pdaStr = a.instrucciones ? String(a.instrucciones).replace(/^PDA:\s*/i, '').trim() : '';
          return {
            id: 'srv-act-' + (a.id || i + 1),
            serverClassId: String(a.id || ''),
            materia: a.subject || 'Lenguajes',
            actividad: a.name || 'Actividad del día',
            material: a.material || a.subject || 'Lenguajes',
            tipoActividad: a.tipoActividad || 'Clase',
            paginas: a.paginas || '',
            pdaTema: pdaStr || a.name || '',
            saved: true,
            _dirty: false,
            _rev: 1
          };
        });

        const hasPendingLocalWork = hasLocalDraft || jornadaActivities.some(a => a._dirty || a.actividad);
        if (!hasPendingLocalWork) {
          jornadaActivities = remoteActs;
        } else {
          // Reconciliación: conservar locales con trabajo pendiente e incorporar remotas faltantes
          const reconciled = jornadaActivities.filter(loc => loc._dirty || loc.actividad || loc.serverClassId);
          remoteActs.forEach(rem => {
            const localMatch = reconciled.find(loc => loc.serverClassId && String(loc.serverClassId) === String(rem.serverClassId));
            if (localMatch) {
              // Misma actividad: actualizar metadatos del servidor solo si no hay cambios locales pendientes
              if (!localMatch._dirty) {
                localMatch.materia = rem.materia;
                localMatch.actividad = rem.actividad;
                localMatch.material = rem.material;
                localMatch.tipoActividad = rem.tipoActividad;
                localMatch.paginas = rem.paginas;
                localMatch.pdaTema = rem.pdaTema;
                localMatch.saved = true;
              }
            } else {
              // Actividad remota que no estaba en el borrador: agregarla sin duplicar
              reconciled.push(rem);
            }
          });
          jornadaActivities = reconciled.length ? reconciled : remoteActs;
          saveDraftToStorage(date);
        }
      } else {
        if (!hasLocalDraft && (!jornadaActivities || !jornadaActivities.length)) {
          jornadaActivities = [
            { id: 'act-1', materia: 'Lenguajes', actividad: '', material: 'Lenguajes', tipoActividad: 'Clase', paginas: '', pdaTema: '', saved: false, _dirty: false, _rev: 1 },
            { id: 'act-2', materia: 'Saberes y Pensamiento Científico', actividad: '', material: 'Saberes y Pensamiento Científico', tipoActividad: 'Clase', paginas: '', pdaTema: '', saved: false, _dirty: false, _rev: 1 }
          ];
        }
      }

      // Asegurar que existen evaluaciones para cada alumno en cada actividad
      jornadaActivities.forEach(act => {
        if (!jornadaEvaluations[act.id]) jornadaEvaluations[act.id] = {};
        jornadaStudents.forEach(st => {
          if (!jornadaEvaluations[act.id][st.id]) {
            const att = dayAttendanceMap[st.id]?.status || '';
            const isJust = (att === 'J');
            jornadaEvaluations[act.id][st.id] = {
              entrega: isJust ? 'Pendiente' : '',
              desempeno: isJust ? 'Pendiente' : '',
              observacion: isJust ? 'Pendiente de entrega (falta justificada con tolerancia de 5 días).' : '',
              conducta: '',
              nota: '',
              evaluated: false,
              _dirty: false,
              _rev: 1
            };
          } else {
            const e = jornadaEvaluations[act.id][st.id];
            if (typeof e._rev !== 'number') e._rev = 1;
            if (typeof e._dirty !== 'boolean') e._dirty = false;
            // Si viene de un borrador previo no evaluado pero precargado con 'Entregado'
            const isJust = (dayAttendanceMap[st.id]?.status === 'J');
            if (!e.evaluated && e.entrega === 'Entregado' && e.desempeno === 'Logrado' && e.conducta === 'Positiva') {
              e.entrega = isJust ? 'Pendiente' : '';
              e.desempeno = isJust ? 'Pendiente' : '';
              e.observacion = isJust ? 'Pendiente de entrega (falta justificada con tolerancia de 5 días).' : '';
              e.conducta = '';
              e.evaluated = false;
            }
          }
        });
      });

      // Actualizar avisos de asistencia
      if (!registeredIds.length) {
        if (notice) {
          notice.className = 'class-attendance-notice error';
          notice.innerHTML = `⚠️ No se ha guardado el pase de lista de esta fecha. <button type="button" class="btn small primary" data-action="go-attendance-date" style="margin-left:8px;">Pasar lista ahora →</button>`;
        }
        if (justAlert) justAlert.classList.add('hidden-control');
      } else {
        if (notice) {
          const presCount = presentIds.size;
          const justCount = justifiedIds.size;
          notice.className = 'class-attendance-notice success';
          notice.textContent = `✓ ${presCount} alumno(s) presentes listos para calificar · ${absentIds.size} faltas · ${justCount} justificados.`;
        }

        if (justAlert && justText) {
          if (justifiedIds.size > 0) {
            justAlert.classList.remove('hidden-control');
            justText.textContent = `⏳ ${justifiedIds.size} alumno(s) con Justificante ("J") en esta fecha (tolerancia de 5 días hábiles para regularizar).`;
          } else {
            justAlert.classList.add('hidden-control');
          }
        }
      }

      if (currentStep === 'evaluation' && currentEvaluatingActId) {
        if (jornadaActivities.some(a => a.id === currentEvaluatingActId)) {
          renderEvaluationView(currentEvaluatingActId);
        } else {
          showStep('activities');
        }
      } else {
        renderActivitiesList();
      }
    } catch (err) {
      // Validar vigencia también en error para no alterar otra fecha ni retirar indicador vigente
      if (thisRequestId !== loadDateRequestId || date !== activeJornadaDate) {
        return;
      }
      isDateAttendanceLoading = false;
      if (jornadaStudentsDate !== date) {
        jornadaStudents = [];
        dayAttendanceMap = {};
      }
      if (notice) {
        notice.className = 'class-attendance-notice error';
        notice.textContent = 'Error al consultar asistencia: ' + (err.message || 'Verifica la conexión');
      }
    } finally {
      if (thisRequestId === loadDateRequestId) {
        isDateAttendanceLoading = false;
      }
    }
  }

  // Agregar actividad al día
  function addActivity() {
    const newAct = {
      id: 'act-' + (jornadaNextId++),
      materia: 'Lenguajes',
      actividad: '',
      material: 'Lenguajes',
      tipoActividad: 'Clase',
      paginas: '',
      pdaTema: '',
      saved: false,
      _dirty: true,
      _rev: 1
    };
    jornadaActivities.push(newAct);

    jornadaEvaluations[newAct.id] = {};
    jornadaStudents.forEach(st => {
      const att = dayAttendanceMap[st.id]?.status || '';
      const isJust = (att === 'J');
      jornadaEvaluations[newAct.id][st.id] = {
        entrega: isJust ? 'Pendiente' : '',
        desempeno: isJust ? 'Pendiente' : '',
        observacion: isJust ? 'Pendiente de entrega (falta justificada con tolerancia de 5 días).' : '',
        conducta: '',
        nota: '',
        evaluated: false,
        _dirty: false,
        _rev: 1
      };
    });

    saveDraftToStorage();
    renderActivitiesList();
  }

  // Quitar actividad
  function removeActivity(actId) {
    if (jornadaActivities.length <= 1) {
      showToast('Debes mantener al menos una actividad en la jornada.', true);
      return;
    }
    const previousActivities = [...jornadaActivities];
    const previousEvaluation = jornadaEvaluations[actId];

    jornadaActivities = jornadaActivities.filter(a => a.id !== actId);
    delete jornadaEvaluations[actId];

    const savedOk = saveDraftToStorage();
    if (!savedOk) {
      jornadaActivities = previousActivities;
      if (previousEvaluation !== undefined) {
        jornadaEvaluations[actId] = previousEvaluation;
      }
      showToast('No se pudo actualizar el almacenamiento local. Se canceló la eliminación para no perder datos.', true);
      renderActivitiesList();
      return;
    }
    renderActivitiesList();
  }

  // Contar estadísticas de cumplimiento para una actividad
  function calculateActivityStats(actId) {
    const evals = jornadaEvaluations[actId] || {};
    let entregados = 0;
    let incompletos = 0;
    let noEntregados = 0;
    let pendientes = 0;
    let sinEvaluar = 0;
    let calificadosCount = 0;

    jornadaStudents.forEach(st => {
      const e = evals[st.id] || {};
      const att = dayAttendanceMap[st.id]?.status || '';
      const isJust = (att === 'J');
      const isEval = Boolean(e.evaluated && (e.entrega || e.desempeno || e.conducta));

      if (isEval) {
        calificadosCount++;
        if (e.entrega === 'Entregado' || e.entrega === 'Completo') entregados++;
        else if (e.entrega === 'Incompleto') incompletos++;
        else if (e.entrega === 'No entregado' || e.entrega === 'No trabajó') noEntregados++;
        else if (e.entrega === 'Pendiente') pendientes++;
      } else {
        if (isJust || e.entrega === 'Pendiente') {
          pendientes++;
        } else {
          sinEvaluar++;
        }
      }
    });

    return {
      entregados,
      incompletos,
      noEntregados,
      pendientes,
      sinEvaluar,
      calificados: calificadosCount,
      total: jornadaStudents.length
    };
  }

  // Renderizar tarjetas de actividades del día (Paso 1)
  function renderActivitiesList() {
    const host = document.getElementById('jornadaActivitiesList');
    if (!host) return;

    const subjects = getSubjects();
    let html = '';

    jornadaActivities.forEach((act, index) => {
      const stats = calculateActivityStats(act.id);
      const pdas = getPdasForSubject(act.materia);

      let pdaOptionsHtml = '<option value="">-- Selecciona el PDA o aprendizaje evaluado --</option>';
      let lastGroup = '';
      pdas.forEach(p => {
        if (p.bloque && p.bloque !== lastGroup) {
          if (lastGroup) pdaOptionsHtml += '</optgroup>';
          pdaOptionsHtml += `<optgroup label="${escapeHtml(p.bloque)}">`;
          lastGroup = p.bloque;
        }
        const isSel = (act.pdaTema === p.tema || act.pdaTema === p.label);
        pdaOptionsHtml += `<option value="${escapeHtml(p.tema)}" ${isSel ? 'selected' : ''}>${escapeHtml(p.label)}</option>`;
      });
      if (lastGroup) pdaOptionsHtml += '</optgroup>';

      html += `
        <article class="jornada-activity-card" data-act-id="${escapeHtml(act.id)}" style="background:#fff;border:1px solid #d7e1e9;border-radius:12px;padding:16px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,0.04);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="jornada-activity-badge">Actividad ${index + 1} de la jornada</span>
              <span class="badge" style="background:#e8f4f8;color:#0b315d;font-weight:700;">${escapeHtml(act.materia)}</span>
              ${act.saved ? '<span class="badge" style="background:#e6f9f0;color:#0a8754;font-size:0.7rem;font-weight:700;">✓ Guardada en Google</span>' : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="btn primary small" data-action="open-eval-act" data-id="${escapeHtml(act.id)}" style="padding:5px 12px;font-weight:700;">
                ✏️ Calificar esta actividad
              </button>
              ${jornadaActivities.length > 1 ? `<button type="button" class="btn small danger" data-action="remove-jornada-act" data-id="${escapeHtml(act.id)}" style="padding:4px 9px;">✕ Quitar</button>` : ''}
            </div>
          </div>

          <!-- Campos de configuración rápida -->
          <div class="form-grid two" style="margin-bottom:10px;">
            <label style="font-weight:700;font-size:0.85rem;">Campo formativo o materia
              <select class="input j-field" data-prop="materia">
                ${subjects.map(s => `<option ${act.materia === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>
            </label>
            <label style="font-weight:700;font-size:0.85rem;">Nombre de la actividad realizada
              <input class="input j-field" data-prop="actividad" value="${escapeHtml(act.actividad)}" placeholder="Ej. Ejercicios de fracciones en el LTG" required>
            </label>
          </div>

          <!-- Selector de PDA del banco oficial -->
          <div style="margin-bottom:10px;">
            <label style="font-weight:700;font-size:0.85rem;color:#035388;">PDA o contenido a evaluar (Banco oficial)
              <select class="input j-field" data-prop="pdaTema" style="background:#f4f9fd;border-color:#b6d7ee;font-weight:600;">
                ${pdaOptionsHtml}
              </select>
            </label>
          </div>

          <div class="form-grid three" style="margin-bottom:12px;">
            <label style="font-size:0.82rem;">Cuaderno, libro o material
              <select class="input j-field" data-prop="material">
                <optgroup label="Cuadernos">
                  <option ${act.material === 'Lenguajes' ? 'selected' : ''}>Lenguajes</option>
                  <option ${act.material === 'Saberes y Pensamiento Matemático' ? 'selected' : ''}>Saberes y Pensamiento Matemático</option>
                  <option ${act.material === 'Saberes y Pensamiento Científico' ? 'selected' : ''}>Saberes y Pensamiento Científico</option>
                  <option ${act.material === 'Ética, Naturaleza y Sociedades' ? 'selected' : ''}>Ética, Naturaleza y Sociedades</option>
                  <option ${act.material === 'De lo Humano y lo Comunitario' ? 'selected' : ''}>De lo Humano y lo Comunitario</option>
                  <option ${act.material === 'Dibujo' ? 'selected' : ''}>Dibujo</option>
                  <option ${act.material === 'Ortografía' ? 'selected' : ''}>Ortografía</option>
                </optgroup>
                <optgroup label="Libros">
                  <option ${act.material === 'Libro de Texto Gratuito (LTG)' ? 'selected' : ''}>Libro de Texto Gratuito (LTG)</option>
                  <option ${act.material === 'La Guía Escolar' ? 'selected' : ''}>La Guía Escolar</option>
                  <option ${act.material === 'PRACMATICA' ? 'selected' : ''}>PRACMATICA</option>
                  <option ${act.material === 'C.A.P. (Comprender, Aprender y Practicar)' ? 'selected' : ''}>C.A.P. (Comprender, Aprender y Practicar)</option>
                </optgroup>
                <option ${act.material === 'Hoja de trabajo' ? 'selected' : ''}>Hoja de trabajo</option>
                <option ${act.material === 'Otro material' ? 'selected' : ''}>Otro material</option>
              </select>
            </label>
            <label style="font-size:0.82rem;">Tipo de actividad
              <select class="input j-field" data-prop="tipoActividad">
                <option ${act.tipoActividad === 'Clase' ? 'selected' : ''}>Clase</option>
                <option ${act.tipoActividad === 'Tarea para casa' ? 'selected' : ''}>Tarea para casa</option>
              </select>
            </label>
            <label style="font-size:0.82rem;">Páginas (opcional)
              <input class="input j-field" data-prop="paginas" value="${escapeHtml(act.paginas)}" placeholder="Ej. Págs. 34 a 37">
            </label>
          </div>

          <!-- Contadores de cumplimiento en vivo -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:1px dashed #e2e8f0;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="jornada-stat-pill status-entregado">✓ ${stats.entregados} Entregaron</span>
              <span class="jornada-stat-pill status-incompleto">⚠️ ${stats.incompletos} Incompletos</span>
              <span class="jornada-stat-pill status-no-entrego">✕ ${stats.noEntregados} No entregaron</span>
              <span class="jornada-stat-pill status-pendiente">⏳ ${stats.pendientes} Pendientes</span>
              ${stats.sinEvaluar > 0 ? `<span class="jornada-stat-pill" style="background:#fff8e6;color:#975a16;border:1px solid #fde2a8;">⚠️ ${stats.sinEvaluar} Sin calificar</span>` : ''}
            </div>
            <div>
              <button type="button" class="btn small" data-action="open-eval-act" data-id="${escapeHtml(act.id)}" style="background:#f0f7fb;color:#0b315d;border-color:#c4dff0;font-weight:700;">
                📊 Ver y calificar alumnos (${stats.calificados} de ${stats.total}) →
              </button>
            </div>
          </div>
        </article>
      `;
    });

    host.innerHTML = html;
  }

  // Renderizar la pantalla de evaluación de una actividad específica (Paso 2)
  function renderEvaluationView(actId) {
    const act = jornadaActivities.find(a => a.id === actId);
    if (!act) {
      showStep('activities');
      return;
    }

    const titleEl = document.getElementById('evalStepActivityTitle');
    const metaEl = document.getElementById('evalStepActivityMeta');
    const countersBar = document.getElementById('evalCountersBar');
    const host = document.getElementById('jornadaSingleEvaluationList');

    if (titleEl) titleEl.textContent = act.actividad || 'Actividad sin título';
    if (metaEl) {
      metaEl.innerHTML = `
        <b>${escapeHtml(act.materia)}</b> · ${escapeHtml(act.material)} ${act.paginas ? '(' + escapeHtml(act.paginas) + ')' : ''}
        ${act.pdaTema ? `<br><span class="jornada-pda-badge">🎯 PDA: ${escapeHtml(act.pdaTema)}</span>` : ''}
        <span id="jornadaAutosaveBadge" style="margin-left:8px;font-size:0.75rem;"></span>
      `;
    }

    updateEvaluationCounters(actId);

    if (!host) return;
    if (isDateAttendanceLoading) {
      host.innerHTML = '<div class="panel" style="text-align:center;padding:24px;"><p class="muted">Consultando alumnos y asistencia de la fecha…</p></div>';
      return;
    }
    if (jornadaStudentsDate !== activeJornadaDate || !jornadaStudents.length) {
      const isNoAttendanceDay = !dayAttendanceMap || Object.keys(dayAttendanceMap).length === 0;
      const msg = isNoAttendanceDay
        ? 'Primero guarda la asistencia de esta fecha para cargar los alumnos presentes.'
        : 'No hay alumnos disponibles para calificar en esta fecha.';
      const actionBtn = isNoAttendanceDay
        ? '<div style="margin-top:12px;"><button type="button" class="btn small primary" data-action="go-attendance-date">Ir a Pase de lista →</button></div>'
        : '';
      host.innerHTML = `<div class="panel" style="text-align:center;padding:24px;"><p class="muted">${msg}</p>${actionBtn}</div>`;
      return;
    }

    const evals = jornadaEvaluations[actId] || {};
    let html = '';

    jornadaStudents.forEach((student, index) => {
      const e = evals[student.id] || {
        entrega: '',
        desempeno: '',
        observacion: '',
        conducta: '',
        nota: '',
        evaluated: false
      };

      const stName = typeof window.fullName === 'function' ? window.fullName(student) : (student.name || student.nombre || student.id);
      const attInfo = dayAttendanceMap[student.id]?.status || 'A';
      const isJustified = (attInfo === 'J');

      // Determinar si ya está calificado para resaltar en VERDE o ÁMBAR
      const isEvaluated = Boolean(e.evaluated && (e.entrega || e.desempeno || e.conducta));

      let cardClass = 'eval-student-card';
      let statusBadge = '';

      if (isJustified) {
        cardClass += ' is-justified';
        statusBadge = '<span class="badge" style="background:#fffbe6;color:#874d00;border:1px solid #ffe58f;font-size:0.7rem;">⏳ Justificado (5 días)</span>';
      } else if (isEvaluated) {
        cardClass += ' is-evaluated';
        statusBadge = '<span class="badge" style="background:#e6f9f0;color:#0a8754;border:1px solid #b7eed4;font-size:0.72rem;font-weight:700;">✓ Calificado</span>';
      } else {
        cardClass += ' is-pending';
        statusBadge = '<span class="badge" style="background:#fff8e6;color:#b7791f;border:1px solid #fde2a8;font-size:0.72rem;font-weight:700;">⚠️ Sin calificar</span>';
      }

      // Observaciones sugeridas según el nivel seleccionado
      const observations = getObservationsForPda(act.materia, act.pdaTema, e.desempeno || 'Logrado');
      let obsOptionsHtml = '<option value="">-- Selecciona observación del banco --</option>';
      observations.forEach((obs, obsIdx) => {
        const isSel = (e.observacion === obs);
        obsOptionsHtml += `<option value="${escapeHtml(obs)}" ${isSel ? 'selected' : ''}>Opción ${obsIdx + 1}: ${escapeHtml(obs)}</option>`;
      });

      html += `
        <article class="${cardClass}" data-student="${escapeHtml(student.id)}">
          <!-- Columna 1: Nombre del alumno y estatus -->
          <div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
              <span style="font-weight:800;color:#168f98;font-size:0.85rem;">${index + 1}.</span>
              <strong style="color:#17324d;font-size:0.9rem;">${escapeHtml(stName)}</strong>
            </div>
            <div>${statusBadge}</div>
          </div>

          <!-- Columna 2: Estado de Entrega -->
          <label style="margin:0;font-size:0.78rem;font-weight:700;">Entrega
            <select class="input j-eval-field" data-prop="entrega" style="padding:5px 8px;font-size:0.82rem;font-weight:700;">
              <option value="" ${!e.entrega ? 'selected' : ''}>-- Sin evaluar --</option>
              <option value="Entregado" ${e.entrega === 'Entregado' ? 'selected' : ''}>Entregado</option>
              <option value="Incompleto" ${e.entrega === 'Incompleto' ? 'selected' : ''}>Incompleto</option>
              <option value="No entregado" ${e.entrega === 'No entregado' ? 'selected' : ''}>No entregado</option>
              <option value="Pendiente" ${e.entrega === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            </select>
          </label>

          <!-- Columna 3: Nivel de Desempeño -->
          <label style="margin:0;font-size:0.78rem;font-weight:700;">Desempeño
            <select class="input j-eval-field j-eval-nivel" data-prop="desempeno" style="padding:5px 8px;font-size:0.82rem;font-weight:700;">
              <option value="" ${!e.desempeno ? 'selected' : ''}>-- Sin evaluar --</option>
              <option value="Logrado" ${e.desempeno === 'Logrado' ? 'selected' : ''}>Logrado</option>
              <option value="En proceso" ${e.desempeno === 'En proceso' ? 'selected' : ''}>En proceso</option>
              <option value="Requiere apoyo" ${e.desempeno === 'Requiere apoyo' ? 'selected' : ''}>Requiere apoyo</option>
              <option value="Pendiente" ${e.desempeno === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            </select>
          </label>

          <!-- Columna 4: Observación del PDA (Directa del banco) -->
          <div class="eval-col-full" style="display:flex;flex-direction:column;gap:4px;">
            <label style="margin:0;font-size:0.78rem;font-weight:700;color:#035388;">Observación del PDA (Banco de 3,000)
              <select class="input j-eval-field j-obs-select" data-prop="observacionSelect" style="padding:4px 6px;font-size:0.8rem;background:#f8fafc;">
                ${obsOptionsHtml}
              </select>
            </label>
            <input class="input j-eval-field j-obs-input" data-prop="observacion" value="${escapeHtml(e.observacion)}" placeholder="Texto final de la observación (editable)">
          </div>

          <!-- Columna 5: Conducta del día -->
          <div style="display:flex;flex-direction:column;gap:4px;">
            <label style="margin:0;font-size:0.78rem;font-weight:700;">Conducta diaria
              <select class="input j-eval-field" data-prop="conducta" style="padding:4px 6px;font-size:0.8rem;font-weight:700;">
                <option value="" ${!e.conducta ? 'selected' : ''}>-- Sin evaluar --</option>
                <option value="Positiva" ${e.conducta === 'Positiva' ? 'selected' : ''}>Positiva (10 pts)</option>
                <option value="Seguimiento" ${e.conducta === 'Seguimiento' ? 'selected' : ''}>Seguimiento (8 pts)</option>
                <option value="Requiere apoyo" ${e.conducta === 'Requiere apoyo' ? 'selected' : ''}>Requiere apoyo (5 pts)</option>
              </select>
            </label>
            <input class="input j-eval-field" data-prop="nota" value="${escapeHtml(e.nota || '')}" placeholder="Nota conducta (opc.)" style="padding:3px 6px;font-size:0.75rem;">
          </div>
        </article>
      `;
    });

    host.innerHTML = html;
    updateBatchObservations(actId);
    const quickSearchVal = document.getElementById('evalQuickSearch')?.value;
    if (quickSearchVal) {
      applyQuickSearch(quickSearchVal);
    }
  }

  // Actualizar los contadores superiores en tiempo real
  function updateEvaluationCounters(actId) {
    const countersBar = document.getElementById('evalCountersBar');
    const progressEl = document.getElementById('evalStepProgress');
    if (!countersBar) return;

    const stats = calculateActivityStats(actId);
    countersBar.innerHTML = `
      <span class="jornada-stat-pill status-entregado" style="font-size:0.82rem;padding:4px 10px;">✓ ${stats.entregados} Entregaron</span>
      <span class="jornada-stat-pill status-incompleto" style="font-size:0.82rem;padding:4px 10px;">⚠️ ${stats.incompletos} Incompletos</span>
      <span class="jornada-stat-pill status-no-entrego" style="font-size:0.82rem;padding:4px 10px;">✕ ${stats.noEntregados} No entregaron</span>
      <span class="jornada-stat-pill status-pendiente" style="font-size:0.82rem;padding:4px 10px;">⏳ ${stats.pendientes} Pendientes</span>
      ${stats.sinEvaluar > 0 ? `<span class="jornada-stat-pill" style="font-size:0.82rem;padding:4px 10px;background:#fff8e6;color:#975a16;border:1px solid #fde2a8;">⚠️ ${stats.sinEvaluar} Sin calificar</span>` : ''}
    `;

    if (progressEl) {
      progressEl.textContent = `${stats.calificados} de ${stats.total} alumnos calificados`;
    }
  }

  // Actualizar el selector de observaciones en el panel de lote según el PDA de la actividad
  function updateBatchObservations(actId) {
    const batchObsSelect = document.getElementById('batchObservacion');
    if (!batchObsSelect) return;
    const act = jornadaActivities.find(a => a.id === actId);
    if (!act) return;

    const batchDesempeno = document.getElementById('batchDesempeno')?.value || 'Logrado';
    const observations = getObservationsForPda(act.materia, act.pdaTema, batchDesempeno);

    let html = '<option value="">-- Misma observación del banco --</option>';
    observations.forEach((obs, idx) => {
      html += `<option value="${escapeHtml(obs)}">Opción ${idx + 1}: ${escapeHtml(obs)}</option>`;
    });
    batchObsSelect.innerHTML = html;
  }

  // Parsear texto de números de lista: "2, 5, 7" o "1-4, 8, 10" -> Set con [1, 2, 3, 4, 8, 10]
  function parseStudentNumbers(inputStr) {
    const nums = new Set();
    if (!inputStr) return nums;
    const cleaned = String(inputStr).replace(/\s*-\s*/g, '-');
    const tokens = cleaned.split(/[,;\s]+/).map(t => t.trim()).filter(Boolean);
    tokens.forEach(tok => {
      if (tok.includes('-')) {
        const parts = tok.split('-');
        const start = parseInt(parts[0], 10);
        const end = parseInt(parts[1], 10);
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let n = start; n <= end; n++) nums.add(n);
        }
      } else {
        const n = parseInt(tok, 10);
        if (!isNaN(n)) nums.add(n);
      }
    });
    return nums;
  }

  // Aplicar calificación masiva a alumnos específicos por número de lista
  function applyBatchGrading(actId) {
    if (!actId || !jornadaEvaluations[actId]) return;
    if (isDateAttendanceLoading || jornadaStudentsDate !== activeJornadaDate || !jornadaStudents.length) {
      showToast('No es posible calificar: la lista de alumnos no corresponde a la fecha activa o está cargando.', true);
      return;
    }
    const act = jornadaActivities.find(a => a.id === actId);
    const numInput = document.getElementById('batchStudentNumbers');
    const numbersSet = parseStudentNumbers(numInput?.value || '');

    if (numbersSet.size === 0) {
      showToast('Escribe al menos un número de lista (ej: 2, 5, 7 o 1-4).', true);
      numInput?.focus();
      return;
    }

    const entregaVal = document.getElementById('batchEntrega')?.value;
    const desempenoVal = document.getElementById('batchDesempeno')?.value;
    const observacionVal = document.getElementById('batchObservacion')?.value;
    const conductaVal = document.getElementById('batchConducta')?.value;

    let appliedCount = 0;
    const appliedNames = [];

    jornadaStudents.forEach((st, idx) => {
      const studentNum = idx + 1;
      if (numbersSet.has(studentNum) || numbersSet.has(Number(st.id))) {
        const e = jornadaEvaluations[actId][st.id];
        if (e) {
          if (entregaVal) e.entrega = entregaVal;
          if (desempenoVal) e.desempeno = desempenoVal;
          if (observacionVal) {
            e.observacion = observacionVal;
          } else if (!e.observacion && act) {
            const obs = getObservationsForPda(act.materia, act.pdaTema, e.desempeno || 'Logrado');
            if (obs.length) e.observacion = obs[0];
          }
          if (conductaVal) e.conducta = conductaVal;
          e.evaluated = true;
          e._dirty = true;
          e._rev = (e._rev || 1) + 1;
          e._modifiedAt = Date.now();
          appliedCount++;
          appliedNames.push(`#${studentNum} ${st.name || st.nombre || ''}`.trim());
        }
      }
    });

    if (appliedCount === 0) {
      showToast(`No se encontraron alumnos con los números indicados en la lista del día.`, true);
      return;
    }

    if (act) {
      act.saved = false;
      act._dirty = true;
      act._rev = (act._rev || 1) + 1;
      act._modifiedAt = Date.now();
    }

    saveDraftToStorage();
    renderEvaluationView(actId);

    const feedback = document.getElementById('batchFeedback');
    if (feedback) {
      feedback.textContent = `✓ Calificación aplicada a ${appliedCount} alumno(s): ${appliedNames.slice(0, 3).join(', ')}${appliedNames.length > 3 ? '...' : ''}`;
      setTimeout(() => { if (feedback) feedback.textContent = ''; }, 6000);
    }
    showToast(`✓ Se calificó exitosamente a ${appliedCount} alumno(s)`);
    if (numInput) {
      numInput.value = '';
      numInput.focus();
    }
  }

  // Búsqueda y filtrado rápido por número o nombre de alumno
  function applyQuickSearch(filterText) {
    const listContainer = document.getElementById('jornadaSingleEvaluationList');
    if (!listContainer) return;
    const cards = listContainer.querySelectorAll('.eval-student-card');
    const clearBtn = document.getElementById('btnClearQuickSearch');
    const q = (filterText || '').trim().toLowerCase();

    if (!q) {
      cards.forEach(card => card.style.display = '');
      if (clearBtn) clearBtn.style.display = 'none';
      return;
    }

    if (clearBtn) clearBtn.style.display = 'inline-block';
    const isNum = !isNaN(parseInt(q, 10));

    cards.forEach(card => {
      const numSpan = card.querySelector('div:first-child span');
      const numText = numSpan ? numSpan.textContent.replace('.', '').trim() : '';
      const nameEl = card.querySelector('div:first-child strong');
      const nameText = nameEl ? nameEl.textContent.toLowerCase() : '';

      let match = false;
      if (isNum && numText === q) {
        match = true;
      } else if (nameText.includes(q)) {
        match = true;
      }

      card.style.display = match ? '' : 'none';
    });
  }

  // Regla de las 5:20 PM: Cerrar y autocompletar no entregados
  function applyAutoClose520(actId) {
    if (!actId || !jornadaEvaluations[actId]) return;
    if (isDateAttendanceLoading || jornadaStudentsDate !== activeJornadaDate || !jornadaStudents.length) {
      showToast('No es posible calificar: la lista de alumnos no corresponde a la fecha activa o está cargando.', true);
      return;
    }
    let modified = 0;

    jornadaStudents.forEach(st => {
      const e = jornadaEvaluations[actId][st.id];
      const att = dayAttendanceMap[st.id]?.status || '';
      const isJustified = (att === 'J');

      // Si el alumno estuvo presente y no se le marcó entrega o estaba sin evaluar
      if (!isJustified && (!e.evaluated || e.entrega === 'Pendiente' || !e.entrega)) {
        e.entrega = 'No entregado';
        e.desempeno = 'Requiere apoyo';
        e.observacion = 'No presentó la actividad en la fecha programada.';
        e.evaluated = true;
        e._dirty = true;
        e._rev = (e._rev || 1) + 1;
        e._modifiedAt = Date.now();
        modified++;
      }
    });

    const actClose = jornadaActivities.find(a => a.id === actId);
    if (actClose) {
      actClose.saved = false;
      actClose._dirty = true;
      actClose._rev = (actClose._rev || 1) + 1;
      actClose._modifiedAt = Date.now();
    }

    saveDraftToStorage();
    renderEvaluationView(actId);
    showToast(`✓ Cierre aplicado: se marcaron ${modified} alumno(s) como 'No entregado' y 'Requiere apoyo'.`);
  }

  // Acciones masivas: Todos entregaron
  function markAllDelivered(actId) {
    if (!actId || !jornadaEvaluations[actId]) return;
    if (isDateAttendanceLoading || jornadaStudentsDate !== activeJornadaDate || !jornadaStudents.length) {
      showToast('No es posible calificar: la lista de alumnos no corresponde a la fecha activa o está cargando.', true);
      return;
    }
    const act = jornadaActivities.find(a => a.id === actId);

    jornadaStudents.forEach(st => {
      const att = dayAttendanceMap[st.id]?.status || '';
      if (att !== 'J') {
        const e = jornadaEvaluations[actId][st.id];
        e.entrega = 'Entregado';
        e.desempeno = 'Logrado';
        e.evaluated = true;
        e._dirty = true;
        e._rev = (e._rev || 1) + 1;
        e._modifiedAt = Date.now();
        const obsList = getObservationsForPda(act?.materia, act?.pdaTema, 'Logrado');
        e.observacion = obsList[0] || 'Alcanzó satisfactoriamente el aprendizaje esperado del día.';
      }
    });

    if (act) {
      act.saved = false;
      act._dirty = true;
      act._rev = (act._rev || 1) + 1;
      act._modifiedAt = Date.now();
    }

    saveDraftToStorage();
    renderEvaluationView(actId);
    showToast('✓ Todos los alumnos presentes marcados como Entregado (Logrado)');
  }

  // Acciones masivas: Conducta positiva a todos
  function markAllConductAdequate(actId) {
    if (!actId || !jornadaEvaluations[actId]) return;
    if (isDateAttendanceLoading || jornadaStudentsDate !== activeJornadaDate || !jornadaStudents.length) {
      showToast('No es posible calificar: la lista de alumnos no corresponde a la fecha activa o está cargando.', true);
      return;
    }
    const act = jornadaActivities.find(a => a.id === actId);

    jornadaStudents.forEach(st => {
      const e = jornadaEvaluations[actId][st.id];
      e.conducta = 'Positiva';
      e._dirty = true;
      e._rev = (e._rev || 1) + 1;
      e._modifiedAt = Date.now();
    });

    if (act) {
      act.saved = false;
      act._dirty = true;
      act._rev = (act._rev || 1) + 1;
      act._modifiedAt = Date.now();
    }

    saveDraftToStorage();
    renderEvaluationView(actId);
    showToast('✓ Conducta Positiva (10 pts) asignada a todos los alumnos');
  }

  // Guardar actividades de la jornada (Paso 1)
  async function saveJornadaActivitiesOnly(e) {
    if (e && e.preventDefault) e.preventDefault();
    const dateInput = document.getElementById('jornadaDate');
    const date = activeJornadaDate || dateInput?.value || getToday();

    if (!jornadaActivities.length) {
      showToast('Agrega al menos una actividad.', true);
      return;
    }

    // Validar nombres
    for (let i = 0; i < jornadaActivities.length; i++) {
      if (!jornadaActivities[i].actividad.trim()) {
        showToast(`Escribe el nombre de la Actividad ${i + 1}.`, true);
        return;
      }
    }

    saveDraftToStorage(date);
    showToast(`✓ Se guardó la configuración de las ${jornadaActivities.length} actividades del día ${date}. Ahora puedes calificar cada una.`);
    renderActivitiesList();
  }

  // Guardar calificaciones de una actividad específica (Paso 2)
  async function saveSingleActivityEvaluations() {
    if (isSavingJornada || !currentEvaluatingActId) return;
    const act = jornadaActivities.find(a => a.id === currentEvaluatingActId);
    if (!act) return;

    const savingDate = activeJornadaDate || document.getElementById('jornadaDate')?.value || getToday();

    // Verificación rigurosa de vigencia de alumnos:
    // Si la fecha está cargando o los alumnos en memoria no pertenecen exactamente a la fecha que se va a guardar,
    // o no hay alumnos disponibles, abortar antes de cualquier await sin enviar payload
    if (isDateAttendanceLoading || jornadaStudentsDate !== savingDate || !jornadaStudents.length) {
      showToast('No es posible guardar: la lista de alumnos no corresponde a la fecha seleccionada o aún se está consultando.', true);
      return;
    }

    // Bloqueo inmediato para evitar doble clic o reentradas concurrentes
    isSavingJornada = true;
    const saveBtn = document.getElementById('btnSaveActivityEvaluations');
    const saveBtnTop = document.getElementById('btnSaveActivityEvaluationsTop');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Guardando en Google Sheets…'; }
    if (saveBtnTop) { saveBtnTop.disabled = true; }

    try {
      // 1. CAPTURA INMUTABLE DE CONTEXTO ANTES DE CUALQUIER AWAIT
      const savingActId = currentEvaluatingActId;
      const sentActRev = act._rev || 1;

      // Comprobar si existe una operación previa en estado 'uncertain' para EXACTAMENTE esta revisión
      const existingOp = act._pendingOperation;
      const isUncertainRetry = Boolean(
        existingOp &&
        existingOp.status === 'uncertain' &&
        existingOp.sentRev === sentActRev &&
        existingOp.payload
      );

      let requestKey = '';
      let payload = null;
      let evalRevsSnapshot = {};

      if (isUncertainRetry) {
        // Reintento de operación incierta: conservar exactamente la misma clave y el mismo payload capturado originalmente
        requestKey = existingOp.requestKey;
        payload = JSON.parse(JSON.stringify(existingOp.payload));
        evalRevsSnapshot = existingOp.evalRevs || {};
        if (act.serverClassId && !payload.id) {
          payload.id = act.serverClassId;
        }
      } else {
        // Nueva operación: capturar snapshots inmutables del estado actual
        const actSnapshot = {
          id: act.id,
          serverClassId: act.serverClassId || '',
          materia: act.materia,
          actividad: (act.actividad || '').trim() || 'Actividad del día',
          material: act.material || act.materia,
          tipoActividad: act.tipoActividad || 'Clase',
          paginas: act.paginas || '',
          pdaTema: act.pdaTema || ''
        };

        const studentsSnapshot = jornadaStudents.map(st => ({
          id: String(st.id),
          name: st.name || st.nombre || ''
        }));

        const evalsMap = jornadaEvaluations[savingActId] || {};
        const evalsSnapshot = {};

        studentsSnapshot.forEach(st => {
          const e = evalsMap[st.id] || {};
          evalsSnapshot[st.id] = {
            entrega: e.entrega || '',
            desempeno: e.desempeno || '',
            observacion: e.observacion || '',
            conducta: e.conducta || '',
            nota: e.nota || '',
            evaluated: !!e.evaluated
          };
          evalRevsSnapshot[st.id] = e._rev || 1;
        });

        const evaluacionesPayload = studentsSnapshot.map(st => {
          const e = evalsSnapshot[st.id];
          const rawEntrega = e.entrega || 'Pendiente';

          let trabajoStandard = 'Completo';
          if (rawEntrega === 'Incompleto') trabajoStandard = 'Incompleto';
          else if (rawEntrega === 'No entregado') trabajoStandard = 'No trabajó';
          else if (rawEntrega === 'Pendiente' || !rawEntrega) trabajoStandard = 'Pendiente';

          return {
            alumnoId: st.id,
            trabajo: trabajoStandard,
            conducta: e.conducta || 'Positiva',
            participacion: 'Media',
            desempeno: e.desempeno || 'Pendiente',
            observacionLibre: e.observacion || (trabajoStandard === 'Pendiente' ? 'Pendiente de entrega / regularización.' : '')
          };
        });

        // 2. Obtener ID de proyecto (primer await de la nueva operación)
        const projectId = await resolveValidProjectId(actSnapshot.materia);

        // Clave de operación determinista y estable para esta revisión
        requestKey = `ACT-${savingDate}-${actSnapshot.id}-R${sentActRev}-${Date.now().toString(36)}`;

        payload = {
          id: actSnapshot.serverClassId || '',
          materia: actSnapshot.materia,
          fecha: savingDate,
          actividad: actSnapshot.actividad,
          material: actSnapshot.material,
          tipoActividad: actSnapshot.tipoActividad,
          paginas: actSnapshot.paginas,
          instrucciones: actSnapshot.pdaTema ? ('PDA: ' + actSnapshot.pdaTema) : '',
          proyectoId: projectId || '',
          horaInicio: '13:00',
          horaFin: '14:00',
          requestKey: requestKey,
          evaluaciones: evaluacionesPayload
        };
      }

      // Registrar operación activa e indexarla en borrador antes de contactar al servidor
      act._pendingOperation = {
        requestKey: requestKey,
        sentRev: sentActRev,
        evalRevs: evalRevsSnapshot,
        payload: payload,
        status: 'in_flight',
        startedAt: Date.now()
      };
      saveDraftToStorage(savingDate);

      let result = null;
      if (typeof window.server === 'function') {
        result = await window.server('saveClassRecord', payload);
      }

      const returnedServerId = result?.activity?.id || act.serverClassId || payload.id || '';

      // Confirmación exitosa: limpiar operación pendiente para esta revisión
      if (act._pendingOperation && act._pendingOperation.sentRev === sentActRev) {
        act._pendingOperation = null;
      }

      // 3. Reconciliación basada estrictamente en revisiones exactas (_rev):
      if (activeJornadaDate === savingDate) {
        const targetAct = jornadaActivities.find(a => a.id === savingActId);
        if (targetAct) {
          if (returnedServerId) targetAct.serverClassId = returnedServerId;
          // Solo marcar guardada si no hubo modificaciones locales posteriores al momento de enviar
          if ((targetAct._rev || 1) === sentActRev) {
            targetAct.saved = true;
            targetAct._dirty = false;
          }
        }

        // Limpiar _dirty solo en las evaluaciones cuya revisión no cambió durante el guardado
        const curEvals = jornadaEvaluations[savingActId] || {};
        Object.keys(evalRevsSnapshot).forEach(sid => {
          const e = curEvals[sid];
          if (e && (e._rev || 1) === evalRevsSnapshot[sid]) {
            e._dirty = false;
          }
        });

        // Guardar el borrador de la fecha activa
        saveDraftToStorage(savingDate);

        // Limpiar borrador local de savingDate SOLO si TODAS las actividades están guardadas
        // y ninguna tiene modificaciones pendientes (_dirty)
        const allActsSaved = jornadaActivities.every(a => a.saved && !a._dirty);
        let hasAnyDirty = false;
        jornadaActivities.forEach(a => {
          const actE = jornadaEvaluations[a.id] || {};
          if (Object.values(actE).some(e => e._dirty)) hasAnyDirty = true;
        });

        if (allActsSaved && !hasAnyDirty) {
          clearDraftFromStorage(savingDate);
        }

        // Solo regresar al Paso 1 si seguimos evaluando esa misma actividad en esa fecha
        if (currentEvaluatingActId === savingActId) {
          showStep('activities');
        }
      } else {
        // El usuario ya navegó a otra fecha (B): actualizar borrador de savingDate sin tocar fecha B
        updateStoredDraftForDate(savingDate, savingActId, returnedServerId, sentActRev, evalRevsSnapshot);
      }

      // Notificar al sistema global que se guardó una actividad
      if (window.state && window.state.stats) {
        window.state.stats.activities = Number(window.state.stats.activities || 0) + (act.serverClassId ? 0 : 1);
        if (typeof window.renderStats === 'function') window.renderStats();
      }
      window.dispatchEvent(new CustomEvent('class-saved', { detail: payload }));

      showToast(`✓ Calificaciones guardadas exitosamente para: ${payload.actividad}`);
    } catch (err) {
      console.error('Error al guardar evaluaciones:', err);
      // Registrar resultado incierto con el payload exacto para reintento fiel
      if (act && act._pendingOperation && act._pendingOperation.sentRev === (act._rev || 1)) {
        act._pendingOperation.status = 'uncertain';
        act._pendingOperation.lastError = err.message || 'Error de comunicación';
        act._pendingOperation.failedAt = Date.now();
      }
      saveDraftToStorage(savingDate);
      showToast('Error al guardar: ' + (err.message || 'Intente de nuevo'), true);
    } finally {
      isSavingJornada = false;
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Guardar calificaciones de la actividad'; }
      if (saveBtnTop) { saveBtnTop.disabled = false; }
    }
  }

  // Inicializar vista de jornada
  function initJornada() {
    const dateInput = document.getElementById('jornadaDate');
    if (dateInput && !dateInput.value) {
      dateInput.value = getToday();
    }
    const targetDate = dateInput?.value || getToday();
    loadAttendanceForDate(targetDate);
  }

  // Inicializar vista de historial y consulta (Paso 5: Cálculo semanal de conducta)
  function initConsultaView() {
    const dailyDate = document.getElementById('consultaDailyDate');
    const weekDate = document.getElementById('consultaWeekDate');
    const studentSelect = document.getElementById('consultaStudentSelect');

    if (dailyDate && !dailyDate.value) dailyDate.value = getToday();
    if (weekDate && !weekDate.value) weekDate.value = getToday();

    if (studentSelect) {
      const allStudents = (window.state && Array.isArray(window.state.students))
        ? window.state.students
        : (window.state?.attendance?.students || []);
      const sorted = sortStudents(allStudents);
      let html = '<option value="">Selecciona un alumno</option>';
      sorted.forEach(s => {
        const name = typeof window.fullName === 'function' ? window.fullName(s) : (s.name || s.nombre);
        html += `<option value="${escapeHtml(s.id)}">${escapeHtml(name)}</option>`;
      });
      studentSelect.innerHTML = html;
    }

    loadConsultaDaily();
  }

  async function loadConsultaDaily() {
    const host = document.getElementById('consultaDailyResults');
    const date = document.getElementById('consultaDailyDate')?.value || getToday();
    if (!host || !date) return;

    host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">Cargando actividades del día…</p>';

    try {
      let report = null;
      if (typeof window.server === 'function') {
        report = await window.server('getDailyAcademicReport', date);
      }

      if (!report || !report.activityCount) {
        host.innerHTML = `<div class="panel" style="text-align:center;padding:24px;"><p class="muted">No hay actividades registradas en la fecha <b>${escapeHtml(date)}</b>.</p></div>`;
        return;
      }

      const actsHtml = report.activities.map(a => `
        <div style="background:#fff;border:1px solid #d7e1e9;border-radius:8px;padding:10px 14px;margin-bottom:8px;">
          <span class="badge">${escapeHtml(a.subject || 'Materia')}</span>
          <strong style="margin-left:6px;color:#17324d;">${escapeHtml(a.name || 'Actividad')}</strong>
          <span class="muted" style="font-size:0.8rem;margin-left:8px;">(${escapeHtml(a.material || 'Clase')})</span>
        </div>
      `).join('');

      host.innerHTML = `
        <div class="stats" style="margin-bottom:14px;">
          <div class="stat"><b>${report.activityCount}</b><span>Actividades</span></div>
          <div class="stat"><b>${report.groups.complete.length}</b><span>Entregaron todo</span></div>
          <div class="stat"><b>${report.groups.partial.length}</b><span>Incompletas</span></div>
          <div class="stat"><b>${report.groups.none.length}</b><span>No trabajaron</span></div>
        </div>
        <h4 style="margin:12px 0 6px 0;">Actividades realizadas:</h4>
        ${actsHtml}
      `;
    } catch (err) {
      host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">No fue posible cargar el reporte del día.</p>';
    }
  }

  // Cálculo y reporte semanal con fórmula de conducta
  async function loadConsultaWeekly() {
    const host = document.getElementById('consultaWeeklyResults');
    const studentSelect = document.getElementById('consultaStudentSelect');
    const dateInput = document.getElementById('consultaWeekDate');
    const studentId = studentSelect?.value;
    const date = dateInput?.value || getToday();

    if (!host) return;
    if (!studentId) {
      host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">Selecciona un alumno para consultar sus actividades de la semana.</p>';
      return;
    }

    host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">Calculando historial y promedio de conducta semanal…</p>';

    try {
      let r = null;
      if (typeof window.server === 'function') {
        r = await window.server('getStudentAcademicReport', studentId, 'weekly', date);
      }

      if (!r || !r.summary) {
        host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">No hay registros académicos en esta semana para este alumno.</p>';
        return;
      }

      // CÁLCULO PROPORCIONAL DE CONDUCTA SEMANAL (Punto 5)
      // Positiva = 10 pts, Seguimiento = 8 pts, Requiere apoyo = 5 pts
      const days = r.attendance?.days || [];
      let totalPuntosConducta = 0;
      let diasEfectivosClase = 0;
      const desgloseDias = [];

      days.forEach(d => {
        if (!d.noClass && (d.status === 'A' || d.status === 'R')) {
          diasEfectivosClase++;
          // Buscar conducta registrada en las actividades de ese día
          const actsDia = (r.activities || []).filter(a => a.date === d.date);
          let conductaDia = 'Positiva';
          let notaDia = '';

          if (actsDia.length > 0) {
            const first = actsDia[0];
            conductaDia = first.conduct || 'Positiva';
            notaDia = first.observation || '';
          }

          let puntos = 10;
          if (conductaDia === 'Seguimiento') puntos = 8;
          else if (conductaDia === 'Requiere apoyo') puntos = 5;

          totalPuntosConducta += puntos;
          desgloseDias.push({
            dia: d.label || d.displayDate,
            conducta: conductaDia,
            puntos: puntos,
            nota: notaDia
          });
        }
      });

      const promedioConducta = diasEfectivosClase > 0
        ? (totalPuntosConducta / diasEfectivosClase).toFixed(1)
        : '10.0';

      let nivelConducta = 'Conducta adecuada';
      if (Number(promedioConducta) >= 9.0) nivelConducta = 'Excelente desempeño';
      else if (Number(promedioConducta) >= 7.5) nivelConducta = 'Seguimiento favorable';
      else nivelConducta = 'Requiere apoyo y acompañamiento';

      const desgloseHtml = desgloseDias.map(d => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f8fafc;border-radius:6px;margin-bottom:6px;">
          <div>
            <strong>${escapeHtml(d.dia)}:</strong>
            <span style="margin-left:6px;font-weight:600;">${escapeHtml(d.conducta)} (${d.puntos} pts)</span>
            ${d.nota ? `<small class="muted" style="display:block;margin-top:2px;">${escapeHtml(d.nota)}</small>` : ''}
          </div>
        </div>
      `).join('') || '<p class="muted">Sin días de asistencia en esta semana.</p>';

      host.innerHTML = `
        <div class="stats" style="margin-bottom:14px;">
          <div class="stat"><b>${r.summary.activities || 0}</b><span>Actividades</span></div>
          <div class="stat"><b>${r.summary.complete || 0}</b><span>Completas</span></div>
          <div class="stat"><b>${r.summary.partial || 0}</b><span>Incompletas</span></div>
          <div class="stat"><b>${r.summary.none || 0}</b><span>No realizadas</span></div>
        </div>

        <!-- Módulo de Conducta Semanal Proporcional -->
        <article class="panel" style="background:#f4fbfb;border:1px solid #bce4e3;border-radius:10px;padding:14px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <div>
              <p class="eyebrow" style="margin:0;color:#0d7a82;">EVALUACIÓN SEMANAL DE CONDUCTA</p>
              <h3 style="margin:2px 0;color:#0b315d;">Promedio: ${promedioConducta} / 10 · ${nivelConducta}</h3>
              <small class="muted">Calculado sobre ${diasEfectivosClase} día(s) hábiles con clase evaluada.</small>
            </div>
            <div style="font-size:1.8rem;font-weight:800;color:#0d7a82;">${promedioConducta}</div>
          </div>
          <div style="margin-top:8px;">
            <strong style="font-size:0.8rem;color:#17324d;">Detalle por día:</strong>
            <div style="margin-top:6px;">${desgloseHtml}</div>
          </div>
        </article>
      `;
    } catch (err) {
      host.innerHTML = '<p class="muted" style="padding:16px;text-align:center;">Error al cargar el reporte semanal.</p>';
    }
  }

  // Enlazar eventos de la interfaz
  function bindEvents() {
    // Sincronización automática cuando se guarde o actualice la asistencia en otra pestaña
    window.addEventListener('attendance-updated', () => {
      const dateInput = document.getElementById('jornadaDate');
      const curDate = dateInput?.value || getToday();
      loadAttendanceForDate(curDate);
    });

    // Modo tabs en Registro Diario
    document.getElementById('btnModeJornada')?.addEventListener('click', () => switchMode('jornada'));
    document.getElementById('btnModeSingleActivity')?.addEventListener('click', () => switchMode('single'));
    document.getElementById('btnModeConsulta')?.addEventListener('click', () => switchMode('consulta'));

    // Navegación de fecha
    document.getElementById('btnJornadaPrevDay')?.addEventListener('click', () => changeDateByOffset(-1));
    document.getElementById('btnJornadaNextDay')?.addEventListener('click', () => changeDateByOffset(1));
    document.getElementById('btnJornadaToday')?.addEventListener('click', () => {
      const input = document.getElementById('jornadaDate');
      if (input) {
        input.value = getToday();
        loadAttendanceForDate(input.value);
      }
    });
    document.getElementById('jornadaDate')?.addEventListener('change', e => {
      loadAttendanceForDate(e.target.value);
    });

    // Agregar actividad y limpiar
    document.getElementById('btnAddJornadaActivity')?.addEventListener('click', addActivity);
    document.getElementById('btnLimpiarJornada')?.addEventListener('click', () => {
      if (confirm('¿Limpiar las actividades capturadas para esta jornada?')) {
        jornadaActivities = [
          { id: 'act-1', materia: 'Lenguajes', actividad: '', material: 'Lenguajes', tipoActividad: 'Clase', paginas: '', pdaTema: '', saved: false }
        ];
        saveDraftToStorage();
        renderActivitiesList();
      }
    });

    // Guardar actividades de la jornada (Paso 1)
    document.getElementById('jornadaForm')?.addEventListener('submit', saveJornadaActivitiesOnly);
    document.getElementById('btnSubmitJornadaTop')?.addEventListener('click', saveJornadaActivitiesOnly);
    document.getElementById('btnSubmitJornadaBottom')?.addEventListener('click', saveJornadaActivitiesOnly);

    // Navegación entre Paso 1 y Paso 2
    document.getElementById('btnBackToJornadaActs')?.addEventListener('click', () => showStep('activities'));

    // Guardar evaluaciones de la actividad (Paso 2)
    document.getElementById('btnSaveActivityEvaluations')?.addEventListener('click', saveSingleActivityEvaluations);
    document.getElementById('btnSaveActivityEvaluationsTop')?.addEventListener('click', saveSingleActivityEvaluations);

    // Acciones masivas en Paso 2
    document.getElementById('btnEvalAllComplete')?.addEventListener('click', () => markAllDelivered(currentEvaluatingActId));
    document.getElementById('btnEvalAllAdequate')?.addEventListener('click', () => markAllConductAdequate(currentEvaluatingActId));
    document.getElementById('btnAutoClose520')?.addEventListener('click', () => applyAutoClose520(currentEvaluatingActId));

    // Asignación rápida por lotes y filtro de búsqueda (Paso 2)
    document.getElementById('btnApplyBatchGrading')?.addEventListener('click', () => applyBatchGrading(currentEvaluatingActId));
    document.getElementById('batchDesempeno')?.addEventListener('change', () => updateBatchObservations(currentEvaluatingActId));
    document.getElementById('evalQuickSearch')?.addEventListener('input', e => applyQuickSearch(e.target.value));
    document.getElementById('btnClearQuickSearch')?.addEventListener('click', () => {
      const inp = document.getElementById('evalQuickSearch');
      if (inp) {
        inp.value = '';
        applyQuickSearch('');
      }
    });

    // Inputs dinámicos en Paso 1 (Actividades)
    const handleActivityField = (e) => {
      const field = e.target.closest('.j-field');
      if (field) {
        const card = field.closest('.jornada-activity-card');
        const actId = card?.dataset.actId;
        const prop = field.dataset.prop;
        const act = jornadaActivities.find(a => a.id === actId);
        if (act && prop) {
          act[prop] = field.value;
          act._rev = (act._rev || 1) + 1;
          act._dirty = true;
          act.saved = false;
          // Si cambió la materia, recargar selector de PDA
          if (prop === 'materia') {
            renderActivitiesList();
          }
          saveDraftToStorage();
        }
      }
    };
    document.addEventListener('input', handleActivityField);
    document.addEventListener('change', handleActivityField);

    // Inputs dinámicos en Paso 2 (Evaluaciones por alumno)
    document.addEventListener('input', e => {
      const evalField = e.target.closest('.j-eval-field');
      if (evalField && currentEvaluatingActId) {
        if (isDateAttendanceLoading || jornadaStudentsDate !== activeJornadaDate) {
          e.preventDefault();
          return;
        }
        const row = evalField.closest('.eval-student-card');
        const studentId = row?.dataset.student;
        const prop = evalField.dataset.prop;

        if (studentId && jornadaEvaluations[currentEvaluatingActId]?.[studentId]) {
          const evalItem = jornadaEvaluations[currentEvaluatingActId][studentId];
          evalItem.evaluated = true; // Marcado explícitamente
          evalItem._dirty = true;    // Punto 3: Distinción explícita de modificación local
          evalItem._rev = (evalItem._rev || 1) + 1;
          evalItem._modifiedAt = Date.now();

          const curAct = jornadaActivities.find(a => a.id === currentEvaluatingActId);
          if (curAct) {
            curAct.saved = false;
            curAct._dirty = true;
            curAct._rev = (curAct._rev || 1) + 1;
            curAct._modifiedAt = Date.now();
          }

          if (prop === 'observacionSelect') {
            evalItem.observacion = evalField.value;
            const inputField = row.querySelector('.j-obs-input');
            if (inputField) inputField.value = evalField.value;
          } else if (prop === 'desempeno') {
            evalItem.desempeno = evalField.value;
            // Actualizar opciones del select de observaciones según el nuevo nivel
            const act = jornadaActivities.find(a => a.id === currentEvaluatingActId);
            const obsSelect = row.querySelector('.j-obs-select');
            if (obsSelect && act) {
              const newObs = getObservationsForPda(act.materia, act.pdaTema, evalField.value);
              let opts = '<option value="">-- Selecciona observación del banco --</option>';
              newObs.forEach((o, i) => {
                opts += `<option value="${escapeHtml(o)}">Opción ${i + 1}: ${escapeHtml(o)}</option>`;
              });
              obsSelect.innerHTML = opts;
              // Asignar primera opción automáticamente
              if (newObs.length) {
                evalItem.observacion = newObs[0];
                const inputField = row.querySelector('.j-obs-input');
                if (inputField) inputField.value = newObs[0];
              }
            }
          } else if (prop) {
            evalItem[prop] = evalField.value;
          }

          // Actualizar estado visual de la tarjeta (Verde si está calificado, Ámbar si sin calificar)
          const att = dayAttendanceMap[studentId]?.status || '';
          const isJustified = (att === 'J');
          if (!isJustified) {
            const hasData = Boolean(evalItem.entrega || evalItem.desempeno || evalItem.conducta);
            const badgeWrap = row.querySelector('div:first-child > div:nth-child(2)');
            if (evalItem.evaluated && hasData) {
              row.classList.add('is-evaluated');
              row.classList.remove('is-pending');
              if (badgeWrap) badgeWrap.innerHTML = '<span class="badge" style="background:#e6f9f0;color:#0a8754;border:1px solid #b7eed4;font-size:0.72rem;font-weight:700;">✓ Calificado</span>';
            } else {
              row.classList.add('is-pending');
              row.classList.remove('is-evaluated');
              if (badgeWrap) badgeWrap.innerHTML = '<span class="badge" style="background:#fff8e6;color:#b7791f;border:1px solid #fde2a8;font-size:0.72rem;font-weight:700;">⚠️ Sin calificar</span>';
            }
          }

          saveDraftToStorage();
          updateEvaluationCounters(currentEvaluatingActId);
        }
      }
    });

    // Cambio en select de alumno en consulta semanal
    document.getElementById('consultaStudentSelect')?.addEventListener('change', loadConsultaWeekly);
    document.getElementById('consultaWeekDate')?.addEventListener('change', loadConsultaWeekly);
    document.getElementById('consultaDailyDate')?.addEventListener('change', loadConsultaDaily);
  }

  // Registro descentralizado de acciones para el despachador de navegación (Regla 2)
  window.actions = window.actions || {};
  window.actions['open-eval-act'] = (el) => {
    const actId = el?.dataset?.id || (typeof el === 'string' ? el : null);
    if (actId) showStep('evaluation', actId);
  };
  window.actions['remove-jornada-act'] = (el) => {
    const actId = el?.dataset?.id || (typeof el === 'string' ? el : null);
    if (actId) removeActivity(actId);
  };
  window.actions['go-attendance-date'] = () => {
    if (typeof window.showView === 'function') {
      window.showView('attendance');
      const attDate = document.getElementById('attendanceDate');
      const jDate = document.getElementById('jornadaDate');
      if (attDate && jDate && jDate.value) {
        attDate.value = jDate.value;
        if (typeof window.loadAttendanceDay === 'function') window.loadAttendanceDay();
      }
    }
  };
  window.actions['run-consult-daily'] = () => loadConsultaDaily();
  window.actions['run-consult-weekly'] = () => loadConsultaWeekly();

  // Inicialización global
  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    // Observar salida de vista de registro diario para invalidar consultas de detalle
    const dailyViewEl = document.getElementById('daily');
    if (dailyViewEl && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        if (!dailyViewEl.classList.contains('active')) {
          invalidateDetailQueries();
        }
      });
      observer.observe(dailyViewEl, { attributes: true, attributeFilter: ['class'] });
    }
    // Exponer función de apertura para integración con app.js
    window.openJornadaCapture = function () {
      switchMode('jornada');
    };
  });
})();
