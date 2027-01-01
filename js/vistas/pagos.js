/**
 * ============================================================================
 * ARCHIVO: js/vistas/pagos.js
 * MÓDULO: Control de Pagos y Libros Financieros
 * PROPÓSITO GENERAL:
 *   Gestiona la vista docente de Control de pagos (eventos activos/archivados,
 *   alumnos participantes, abonos, pagos totales, cortes de dinero, retiros,
 *   reposiciones y resúmenes financieros) integrada con el libro independiente
 *   de pagos vinculado en Google Sheets.
 *
 * FECHA DE CREACIÓN: 07/11/2026 (Modularización integral del sistema)
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 *
 * FUNCIONES PRINCIPALES:
 *   renderPayments, openPayments, loadPayments, classifyPaymentsError,
 *   renderPaymentsHome, paymentEventCard, togglePaymentEventForm,
 *   createPaymentEvent, openPaymentEvent, backPaymentEvents,
 *   renderPaymentDetail, renderPaymentStudents, openStudentPayment,
 *   saveStudentPayment, savePaymentCut, savePaymentMovement,
 *   renderPaymentLedgers, renderPaymentFinancial.
 *
 * DEPENDENCIAS:
 *   state-api.js (state, sessionToken, paymentEventCache, server, runAction,
 *   getSessionGeneration, clearTeacherSession, SESSION_KEY),
 *   navigation.js (showView), auth-boot.js (isSessionError, showLogin),
 *   utils.js ($, escapeHtml, formatDateShort, formatTime, paymentMoney,
 *   todayCancun, formData, ensureRequestKey, resetRequestKey, setFormSaving,
 *   setLoading, toast), enhancements.js (extensión de entregas de producto).
 *
 * HISTORIAL ACUMULATIVO DE MODIFICACIONES:
 *   - 07/11/2026: Creación modular de Control de pagos.
 *   - 30/12/2026 (Auditoría funcional integral · REG-011):
 *     * Definición de `renderPayments()` no recursiva invocada por `showView('payments')`.
 *     * Clasificación precisa de errores (`classifyPaymentsError`) evitando el falso
 *       aviso «Falta vincular la hoja de pagos» ante errores de red, sesión o servidor.
 *     * Actualización de `state.paymentsLoadedAt` al crear eventos.
 *   - 30/12/2026 (Estabilización tras auditoría independiente · Errores A y B):
 *     * Error A: Control estricto de secuencia (`paymentDetailRequestSeq`, `paymentActiveEventId`,
 *       `paymentViewMode`) en `openPaymentEvent()` y `backPaymentEvents()` para descartar
 *       respuestas fuera de orden y evitar que una respuesta tardía reabra un evento después
 *       de regresar al listado o cambiar a otro evento.
 *     * Error B: Deduplicación por generación de sesión (`paymentsLoadGen`) en `loadPayments()`
 *       para no reutilizar promesas de una sesión anterior tras cambio de cuenta ni permitir
 *       que respuestas tardías sobrescriban la sesión vigente.
 * ============================================================================
 */

let paymentsLoadPromise = null;
let paymentsLoadGen = -1;
let paymentDetailRequestSeq = 0;
let paymentActiveEventId = null;
let paymentViewMode = 'home';

function paymentsCurrentSessionGen_() {
  return (typeof getSessionGeneration === 'function') ? getSessionGeneration() : 0;
}

function paymentsHasActiveToken_() {
  return (typeof sessionToken !== 'undefined' && Boolean(sessionToken)) ||
    Boolean(typeof window !== 'undefined' && window.sessionToken);
}

function paymentsCancelPendingDetail_() {
  paymentDetailRequestSeq += 1;
  paymentActiveEventId = null;
  paymentViewMode = 'home';
  if (typeof state !== 'undefined' && state) state.paymentDetail = null;
}

/**
 * TÍTULO: Clasificador preciso de errores del módulo Control de pagos
 * NOMBRE TÉCNICO: classifyPaymentsError
 * FECHA DE CREACIÓN: 30/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 * QUÉ HACE: Distingue entre fallo de sesión, libro realmente no vinculado, error de conexión/red
 *           y error de respuesta del servidor para mostrar un diagnóstico veraz al docente.
 * PARÁMETROS: @param {Error|string} error Error capturado al consultar Control de pagos.
 * RESULTADO: @return {{kind: 'session'|'unlinked'|'network'|'server', message: string}}
 */
function classifyPaymentsError(error) {
  const message = String((error && error.message) || error || 'No se pudo consultar Control de pagos.').trim();
  if (typeof isSessionError === 'function' && isSessionError(message)) {
    return { kind: 'session', message };
  }
  if (/controlPagosSpreadsheetId|falta vincular|no est[aá] vinculad|vincular hoja de control de pagos|hoja de control de pagos no|libro de pagos no (est[aá] )?vinculad|no se configur[oó] la hoja de pagos/i.test(message)) {
    return { kind: 'unlinked', message };
  }
  if (/failed to fetch|networkerror|load failed|err_network|sin conexi[oó]n|conexi[oó]n|timeout|tiempo de espera|tard[oó] demasiado|abort|http\s*5\d\d|offline/i.test(message)) {
    return { kind: 'network', message };
  }
  return { kind: 'server', message };
}

/**
 * TÍTULO: Inicializador de vista Control de pagos invocado por showView('payments')
 * NOMBRE TÉCNICO: renderPayments
 * FECHA DE CREACIÓN: 30/12/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 * QUÉ HACE: Cancela aperturas de detalle en vuelo, muestra el listado principal y usa caché
 *           vigente (< 2 min) o consulta el servidor una sola vez sin llamar a showView().
 * PARÁMETROS: @param {boolean|{force?:boolean}} [options=false] Fuerza recarga si es true.
 * RESULTADO: @return {Promise<object|null>|void}
 */
function renderPayments(options = false) {
  const force = options === true || Boolean(options && options.force);
  paymentsCancelPendingDetail_();
  const home = $('#paymentsHome');
  const detail = $('#paymentEventDetail');
  if (home) home.classList.remove('hidden-control');
  if (detail) detail.classList.add('hidden-control');

  if (!paymentsHasActiveToken_()) {
    const statusEl = $('#paymentLinkStatus');
    if (statusEl) statusEl.textContent = 'Inicia sesión para consultar el Control de pagos vinculado.';
    return;
  }

  if (!force && state.paymentsInitial && Date.now() - Number(state.paymentsLoadedAt || 0) < 120000) {
    renderPaymentsHome();
    window.CarpetaPerfCenter?.markVisitCacheHit?.('payments');
    return;
  }
  return loadPayments(force);
}

/**
 * TÍTULO: Apertura del módulo Control de pagos desde accesos rápidos
 * NOMBRE TÉCNICO: openPayments
 * FECHA DE CREACIÓN: 07/11/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 * QUÉ HACE: Activa la vista #payments y garantiza una única consulta inicial sin duplicados.
 * PARÁMETROS: @param {boolean} [force=false] Si es true, omite caché y consulta al servidor.
 * RESULTADO: @return {Promise<object|null>|void}
 */
function openPayments(force = false) {
  const forceRefresh = force === true;
  const section = document.getElementById('payments');
  const alreadyActive = Boolean(section && section.classList.contains('active'));
  if (!alreadyActive) {
    showView('payments');
    if (forceRefresh) return loadPayments(true);
    return;
  }
  return renderPayments({ force: forceRefresh });
}

/**
 * TÍTULO: Consulta al servidor de eventos, alumnos y estado de Control de pagos
 * NOMBRE TÉCNICO: loadPayments
 * FECHA DE CREACIÓN: 07/11/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 * QUÉ HACE: Obtiene `getPaymentsInitialData` con deduplicación vinculada estrictamente a la
 *           generación de sesión vigente (`paymentsLoadGen`), descartando respuestas tardías
 *           de sesiones anteriores y clasificando errores de forma veraz.
 * PARÁMETROS: @param {boolean} [force=true] Permite omitir caché cuando lo solicita el usuario.
 * RESULTADO: @return {Promise<object|null>}
 */
async function loadPayments(force = true) {
  paymentsCancelPendingDetail_();
  if (!paymentsHasActiveToken_()) {
    const statusEl = $('#paymentLinkStatus');
    if (statusEl) statusEl.textContent = 'Inicia sesión para consultar el Control de pagos vinculado.';
    return null;
  }

  const reqGen = paymentsCurrentSessionGen_();
  const isCurrentGen = () => paymentsCurrentSessionGen_() === reqGen;

  // 01/01/2027 · Etapa K (§8) · Si el docente fuerza recarga manual (ej. cambios en otro dispositivo),
  // invalidar también el detalle de eventos en RAM para evitar datos desactualizados al abrir un evento.
  if (force === true) {
    paymentEventCache.clear();
    window.PortafolioRamCache?.invalidateMany?.(['paymentsInitial', 'paymentDetail']);
  }

  // Error B: solo deduplicar solicitudes que pertenezcan exactamente a la misma generación de sesión.
  if (paymentsLoadPromise && paymentsLoadGen === reqGen) {
    return paymentsLoadPromise;
  }

  $('#paymentsHome')?.classList.remove('hidden-control');
  $('#paymentEventDetail')?.classList.add('hidden-control');
  const statusEl = $('#paymentLinkStatus');
  if (statusEl) statusEl.textContent = 'Consultando la hoja de Control de pagos…';
  setLoading(true);

  const run = (async () => {
    try {
      const data = await server('getPaymentsInitialData');
      if (!isCurrentGen() || !paymentsHasActiveToken_()) return null;
      if (!data || typeof data !== 'object' || (!Array.isArray(data.events) && !Array.isArray(data.archivedEvents) && !Array.isArray(data.students))) {
        throw new Error('El servidor devolvió una respuesta inesperada para Control de pagos.');
      }
      state.paymentsInitial = data;
      state.paymentsLoadedAt = Date.now();
      renderPaymentsHome();
      return data;
    } catch (e) {
      if (!isCurrentGen() || /SESSION_STALE/i.test(String(e && e.message || ''))) return null;
      const info = classifyPaymentsError(e);
      if (info.kind === 'session') {
        if (statusEl) {
          statusEl.innerHTML = '<strong>Sesión vencida o no iniciada.</strong> Inicia sesión nuevamente para consultar Control de pagos.';
        }
        if (typeof clearTeacherSession === 'function') {
          clearTeacherSession({ reason: 'session_expired', message: info.message, showLoginModal: true, reload: false });
        } else {
          sessionToken = '';
          localStorage.removeItem(SESSION_KEY);
          showLogin(info.message);
        }
      } else if (info.kind === 'unlinked') {
        if (statusEl) {
          statusEl.innerHTML = '<strong>Falta vincular la hoja de pagos.</strong> En tu Google Sheets abre <em>Carpeta Académica → Vincular hoja de Control de pagos</em> y pega la dirección de la hoja que contiene las pestañas Alumnos, Eventos, Participantes, Pagos, Cortes de dinero y Retiros y reposiciones.';
        }
        toast(info.message, true);
      } else if (info.kind === 'network') {
        if (statusEl) {
          statusEl.innerHTML = `<strong>No fue posible conectar con Control de pagos.</strong> Revisa tu conexión a internet e intenta de nuevo. <button type="button" class="btn small" data-action="refresh-payments" style="margin-left:8px;">Reintentar</button>`;
        }
        toast(info.message, true);
      } else {
        if (statusEl) {
          statusEl.innerHTML = `<strong>Error al consultar Control de pagos:</strong> ${escapeHtml(info.message)} <button type="button" class="btn small" data-action="refresh-payments" style="margin-left:8px;">Reintentar</button>`;
        }
        toast(info.message, true);
      }
      return null;
    } finally {
      if (paymentsLoadPromise === run) {
        paymentsLoadPromise = null;
        paymentsLoadGen = -1;
      }
      if (isCurrentGen()) setLoading(false);
    }
  })();

  paymentsLoadGen = reqGen;
  paymentsLoadPromise = run;
  return run;
}

function renderPaymentsHome() {
  const data = state.paymentsInitial;
  if (!data) {
    const statusEl = $('#paymentLinkStatus');
    if (statusEl) statusEl.textContent = 'Abre este módulo para consultar el Control de pagos vinculado.';
    return;
  }
  const active = Array.isArray(data.events) ? data.events : [];
  const archived = Array.isArray(data.archivedEvents) ? data.archivedEvents : [];
  const students = Array.isArray(data.students) ? data.students : [];

  $('#paymentLinkStatus').innerHTML = active.length || archived.length
    ? '<strong>Control de pagos integrado.</strong> Los movimientos se guardan directamente en tu hoja de cálculo de pagos.'
    : '<strong>Control de pagos integrado.</strong> Tu libro de pagos está conectado correctamente y por el momento no tiene eventos registrados.';

  $('#paymentOverview').innerHTML = [
    ['Eventos activos', active.length],
    ['Archivados', archived.length],
    ['Alumnos en pagos', students.length],
    ['Cobro potencial', paymentMoney(active.reduce((sum, event) => sum + Number(event.charge || 0) * students.length, 0))]
  ].map(([label, value]) => `<div class="stat"><b>${escapeHtml(value)}</b><span>${escapeHtml(label)}</span></div>`).join('');

  $('#paymentEventCount').textContent = `${active.length} ${active.length === 1 ? 'evento' : 'eventos'}`;
  $('#paymentEventsGrid').innerHTML = active.length
    ? active.map(paymentEventCard).join('')
    : '<div class="empty-history"><strong>No hay eventos activos</strong><p>Crea el primero para registrar pagos del grupo.</p></div>';
  $('#paymentArchivedGrid').innerHTML = archived.length
    ? archived.map(paymentEventCard).join('')
    : '<p class="muted">No hay eventos archivados.</p>';
}

function paymentEventCard(event) {
  const action = event.active
    ? `<button class="btn danger" data-action="archive-payment-event" data-id="${escapeHtml(event.id)}">Archivar</button>`
    : `<button class="btn" data-action="reactivate-payment-event" data-id="${escapeHtml(event.id)}">Reactivar</button>`;
  return `<article class="payment-event-card"><div><span class="badge">${event.active ? 'Activo' : 'Archivado'}</span><h3>${escapeHtml(event.name)}</h3><p>${escapeHtml(formatDateShort(event.date))}${event.time ? ' · ' + escapeHtml(formatTime(event.time)) : ''}</p></div><div class="payment-values"><span>Cobro <b>${paymentMoney(event.charge)}</b></span><span>Entrega <b>${paymentMoney(event.delivery)}</b></span><span>Margen <b>${paymentMoney(event.margin)}</b></span></div><div class="button-row"><button class="btn primary" data-action="open-payment-event" data-id="${escapeHtml(event.id)}">Abrir</button>${action}</div></article>`;
}

function togglePaymentEventForm() {
  const panel = $('#paymentEventFormPanel');
  const opening = panel.classList.contains('hidden-control');
  panel.classList.toggle('hidden-control');
  if (opening) {
    const form = $('#paymentEventForm');
    form.reset();
    form.elements.date.value = todayCancun();
    form.elements.time.value = '13:00';
    form.elements.delivery.value = '0';
    const prodField = $('#paymentProductField');
    if (prodField) {
      prodField.classList.add('hidden-control');
      const prodInput = prodField.querySelector('input');
      if (prodInput) prodInput.required = false;
    }
    form.elements.name.focus();
  }
}

async function createPaymentEvent(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (form.dataset.saving === '1') return;
  const reqGen = paymentsCurrentSessionGen_();
  const payload = formData(form);
  payload.requestKey = ensureRequestKey(form, 'PAYEV');
  setFormSaving(form, true);
  const ok = await runAction(async () => {
    const result = await server('createPaymentEvent', payload);
    if (paymentsCurrentSessionGen_() !== reqGen) return;
    window.PortafolioRamCache?.invalidateMany?.(['paymentsInitial', 'paymentDetail']);
    $('#paymentEventFormPanel').classList.add('hidden-control');
    state.paymentsInitial = await server('getPaymentsInitialData');
    if (paymentsCurrentSessionGen_() !== reqGen) return;
    state.paymentsLoadedAt = Date.now();
    renderPaymentsHome();
    toast(result.message);
    await openPaymentEvent(result.eventId, true);
  });
  setFormSaving(form, false);
  if (ok) resetRequestKey(form);
}

/**
 * TÍTULO: Apertura individual de un evento de pago con control estricto de secuencia
 * NOMBRE TÉCNICO: openPaymentEvent
 * FECHA DE CREACIÓN: 07/11/2026
 * FECHA DE ÚLTIMA MODIFICACIÓN: 30/12/2026
 * QUÉ HACE: Garantiza que únicamente la selección más reciente de la sesión activa pueda
 *           actualizar la pantalla de detalle, evitando respuestas fuera de orden o reapertura
 *           tras regresar al listado (Error A).
 * PARÁMETROS:
 *   @param {string} eventId Identificador del evento seleccionado.
 *   @param {boolean} [force=false] Si es true, omite la caché local del evento.
 * RESULTADO: @return {Promise<void>}
 */
async function openPaymentEvent(eventId, force = false) {
  const targetId = String(eventId || '').trim();
  if (!targetId) return;
  const reqGen = paymentsCurrentSessionGen_();
  const reqSeq = ++paymentDetailRequestSeq;
  paymentActiveEventId = targetId;
  paymentViewMode = 'detail';

  const isCurrentGen = () => paymentsCurrentSessionGen_() === reqGen && paymentsHasActiveToken_();
  const isStillCurrentTarget = () => {
    const activeViewEl = (typeof document !== 'undefined' && typeof document.querySelector === 'function')
      ? document.querySelector('.view.active')
      : null;
    const paymentsStillActive = !activeViewEl || activeViewEl.id === 'payments';
    return isCurrentGen() &&
      paymentsStillActive &&
      paymentViewMode === 'detail' &&
      paymentDetailRequestSeq === reqSeq &&
      paymentActiveEventId === targetId;
  };

  // 01/01/2027 · Etapa J (P5) · Reutilizar caché RAM aislada con TTL 90 s sin disparar
  // revalidación redundante en cada clic; toda escritura actualiza/invalida de inmediato.
  const PAYMENT_DETAIL_TTL_MS = 90000;
  let cached = null;
  if (!force && typeof window !== 'undefined' && window.PortafolioRamCache) {
    const hit = window.PortafolioRamCache.get('paymentDetail', targetId);
    if (hit.hit && hit.value && hit.value.event) cached = hit.value;
  }
  if (cached && !force) {
    state.paymentDetail = cached;
    renderPaymentDetail();
    $('#paymentsHome').classList.add('hidden-control');
    $('#paymentEventDetail').classList.remove('hidden-control');
    window.CarpetaPerfCenter?.markVisitCacheHit?.('payments');
    window.scrollTo(0, 0);
    return;
  }

  await runAction(async () => {
    const detail = (typeof window !== 'undefined' && window.PortafolioRamCache)
      ? await window.PortafolioRamCache.getOrFetch(
          'paymentDetail',
          targetId,
          () => server('getPaymentEventDetail', targetId),
          { ttlMs: PAYMENT_DETAIL_TTL_MS, force: Boolean(force), viewId: 'payments', validate: (d) => Boolean(d && d.event) }
        )
      : await server('getPaymentEventDetail', targetId);
    if (!isCurrentGen()) return;
    paymentEventCache.set(targetId, detail);
    if (!isStillCurrentTarget()) return;
    state.paymentDetail = detail;
    renderPaymentDetail();
    $('#paymentsHome').classList.add('hidden-control');
    $('#paymentEventDetail').classList.remove('hidden-control');
    window.scrollTo(0, 0);
  });
}

function backPaymentEvents() {
  paymentsCancelPendingDetail_();
  $('#paymentEventDetail')?.classList.add('hidden-control');
  $('#paymentsHome')?.classList.remove('hidden-control');
  const isStaleOrInvalidated = !state.paymentsLoadedAt || (Date.now() - Number(state.paymentsLoadedAt || 0) >= 120000);
  if (state.paymentsInitial) {
    renderPaymentsHome();
    if (isStaleOrInvalidated && paymentsHasActiveToken_()) {
      loadPayments(true);
    }
  } else if (paymentsHasActiveToken_()) {
    loadPayments(false);
  }
  window.scrollTo(0, 0);
}

function renderPaymentDetail() {
  const detail = state.paymentDetail;
  if (!detail) return;
  const event = detail.event, summary = detail.summary;
  $('#paymentDetailTitle').textContent = event.name;
  $('#paymentDetailMeta').textContent = [event.description, formatDateShort(event.date), formatTime(event.time), `Cobro ${paymentMoney(event.charge)} por alumno`].filter(Boolean).join(' · ');
  const archiveButton = $('[data-action="archive-current-payment-event"]');
  archiveButton.classList.toggle('hidden-control', !event.active);
  $('#paymentDetailStats').innerHTML = [
    ['Pagaron', summary.paidCount],
    ['Abonaron', summary.partialCount],
    ['Pendientes', summary.pendingCount],
    ['Efectivo disponible', paymentMoney(summary.cashAvailable)]
  ].map(([label, value]) => `<div class="stat"><b>${escapeHtml(value)}</b><span>${escapeHtml(label)}</span></div>`).join('');
  const today = todayCancun();
  $('#paymentCutForm').elements.date.value = today;
  $('#paymentMovementForm').elements.date.value = today;
  renderPaymentStudents();
  renderPaymentLedgers();
  renderPaymentFinancial();
}

function renderPaymentStudents() {
  const detail = state.paymentDetail;
  if (!detail) return;
  const query = $('#paymentStudentSearch').value.trim().toLowerCase();
  const filter = $('#paymentStudentFilter').value;
  const students = detail.students.filter(student => (filter === 'TODOS' || student.status === filter) && student.name.toLowerCase().includes(query));
  $('#paymentStudentList').innerHTML = students.length
    ? students.map((student, index) => `<article class="payment-student-row"><span class="payment-student-number">${index + 1}</span><div><strong>${escapeHtml(student.name)}</strong><p>Pagado: ${paymentMoney(student.paid)} · Falta: ${paymentMoney(student.remaining)}</p></div><span class="payment-status ${student.status.toLowerCase()}">${student.status === 'PAGADO' ? 'Pagado' : student.status === 'ABONO' ? 'Abono' : 'Pendiente'}</span><div class="payment-row-actions">${student.remaining > 0 ? `<button class="btn small" data-action="payment-abono" data-id="${escapeHtml(student.id)}">Abono</button><button class="btn primary small" data-action="payment-total" data-id="${escapeHtml(student.id)}">Pagar total</button>` : '<span class="paid-check">✓ Liquidado</span>'}</div></article>`).join('')
    : '<div class="empty-history"><strong>Sin resultados</strong><p>Cambia el filtro o la búsqueda.</p></div>';
}

function openStudentPayment(studentId, type) {
  const student = state.paymentDetail?.students.find(item => String(item.id) === String(studentId));
  if (!student) return;
  const form = $('#studentPaymentForm');
  form.reset();
  form.elements.studentId.value = student.id;
  form.elements.type.value = type;
  form.elements.date.value = todayCancun();
  $('#paymentDialogTitle').textContent = type === 'TOTAL' ? 'Registrar pago completo' : 'Registrar abono';
  $('#paymentDialogStudent').textContent = student.name;
  $('#paymentDialogBalance').textContent = `Pagado: ${paymentMoney(student.paid)} · Saldo pendiente: ${paymentMoney(student.remaining)}`;
  $('#paymentAmountField').classList.toggle('hidden-control', type === 'TOTAL');
  form.elements.amount.required = type !== 'TOTAL';
  if (type !== 'TOTAL') form.elements.amount.max = student.remaining;
  $('#paymentDialog').showModal();
}

async function saveStudentPayment(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (form.dataset.saving === '1' || !state.paymentDetail) return;
  const reqGen = paymentsCurrentSessionGen_();
  const targetEventId = String(state.paymentDetail.event.id);
  const payload = formData(form);
  payload.eventId = targetEventId;
  payload.requestKey = ensureRequestKey(form, 'PAY');
  setFormSaving(form, true);
  const ok = await runAction(async () => {
    const result = await server('saveStudentPayment', payload);
    if (paymentsCurrentSessionGen_() !== reqGen) return;
    paymentEventCache.set(targetEventId, result.detail);
    window.PortafolioRamCache?.set?.('paymentDetail', targetEventId, result.detail, { ttlMs: 90000 });
    window.PortafolioRamCache?.invalidate?.('paymentsInitial');
    state.paymentsLoadedAt = 0;
    $('#paymentDialog').close();
    if (paymentViewMode === 'detail' && paymentActiveEventId === targetEventId) {
      state.paymentDetail = result.detail;
      renderPaymentDetail();
    }
    toast(result.message);
  });
  setFormSaving(form, false);
  if (ok) resetRequestKey(form);
}

async function savePaymentCut(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (form.dataset.saving === '1' || !state.paymentDetail) return;
  const reqGen = paymentsCurrentSessionGen_();
  const targetEventId = String(state.paymentDetail.event.id);
  const payload = formData(form);
  payload.eventId = targetEventId;
  if (!confirm(`¿Registrar un corte por ${paymentMoney(payload.amount)}?`)) return;
  payload.requestKey = ensureRequestKey(form, 'CUT');
  setFormSaving(form, true);
  const ok = await runAction(async () => {
    const result = await server('savePaymentCut', payload);
    if (paymentsCurrentSessionGen_() !== reqGen) return;
    paymentEventCache.set(targetEventId, result.detail);
    window.PortafolioRamCache?.set?.('paymentDetail', targetEventId, result.detail, { ttlMs: 90000 });
    window.PortafolioRamCache?.invalidate?.('paymentsInitial');
    state.paymentsLoadedAt = 0;
    form.reset();
    if (paymentViewMode === 'detail' && paymentActiveEventId === targetEventId) {
      state.paymentDetail = result.detail;
      renderPaymentDetail();
    }
    toast(result.message);
  });
  setFormSaving(form, false);
  if (ok) resetRequestKey(form);
}

async function savePaymentMovement(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (form.dataset.saving === '1' || !state.paymentDetail) return;
  const reqGen = paymentsCurrentSessionGen_();
  const targetEventId = String(state.paymentDetail.event.id);
  const payload = formData(form);
  payload.eventId = targetEventId;
  if (!confirm(`¿Registrar ${payload.type.toLowerCase()} por ${paymentMoney(payload.amount)}?`)) return;
  payload.requestKey = ensureRequestKey(form, 'MOV');
  setFormSaving(form, true);
  const ok = await runAction(async () => {
    const result = await server('savePaymentMovement', payload);
    if (paymentsCurrentSessionGen_() !== reqGen) return;
    paymentEventCache.set(targetEventId, result.detail);
    window.PortafolioRamCache?.set?.('paymentDetail', targetEventId, result.detail, { ttlMs: 90000 });
    window.PortafolioRamCache?.invalidate?.('paymentsInitial');
    state.paymentsLoadedAt = 0;
    form.reset();
    if (paymentViewMode === 'detail' && paymentActiveEventId === targetEventId) {
      state.paymentDetail = result.detail;
      renderPaymentDetail();
    }
    toast(result.message);
  });
  setFormSaving(form, false);
  if (ok) resetRequestKey(form);
}

function renderPaymentLedgers() {
  const detail = state.paymentDetail;
  const ledger = (rows, kind) => rows.length
    ? rows.slice().reverse().map(item => `<div class="payment-ledger-row"><div><strong>${kind === 'cut' ? 'Corte' : item.type === 'RETIRO' ? 'Retiro' : 'Reposición'}</strong><small>${escapeHtml(formatDateShort(item.date))}${item.description ? ' · ' + escapeHtml(item.description) : ''}</small></div><b>${paymentMoney(item.amount)}</b></div>`).join('')
    : '<p class="muted">Sin movimientos.</p>';
  $('#paymentCutsList').innerHTML = ledger(detail.cuts || [], 'cut');
  $('#paymentMovementsList').innerHTML = ledger(detail.movements || [], 'movement');
  $('#paymentHistoryList').innerHTML = (detail.payments || []).length
    ? detail.payments.slice().reverse().map(item => `<div class="payment-ledger-row"><div><strong>${escapeHtml(item.studentName)}</strong><small>${escapeHtml(item.type)} · ${escapeHtml(formatDateShort(item.date))}${item.note ? ' · ' + escapeHtml(item.note) : ''}</small></div><b>${paymentMoney(item.amount)}</b></div>`).join('')
    : '<p class="muted">Todavía no hay pagos registrados.</p>';
}

function renderPaymentFinancial() {
  const s = state.paymentDetail.summary;
  const rows = [
    ['Total esperado', s.expectedTotal],
    ['Cobrado', s.collected],
    ['Saldo por cobrar', s.outstanding],
    ['Entrega esperada', s.expectedDelivery],
    ['Margen esperado', s.expectedMargin],
    ['Entrega acumulada', s.accruedDelivery],
    ['Margen acumulado', s.accruedMargin],
    ['Cortes entregados', s.cutsTotal],
    ['Deuda por retiros', s.debt],
    ['Efectivo disponible', s.cashAvailable]
  ];
  $('#paymentFinancialSummary').innerHTML = rows.map(([label, value]) => `<div class="payment-money-box"><span>${escapeHtml(label)}</span><b>${paymentMoney(value)}</b></div>`).join('');
}

window.renderPayments = renderPayments;
window.openPayments = openPayments;
window.loadPayments = loadPayments;
window.renderPaymentsHome = renderPaymentsHome;
window.openPaymentEvent = openPaymentEvent;
window.backPaymentEvents = backPaymentEvents;
window.classifyPaymentsError = classifyPaymentsError;
