/**
 * ============================================================================
 * TÍTULO: Constructor y Validador Preventivo de Artefacto Web (GitHub Pages)
 * NOMBRE TÉCNICO: .github/scripts/verify-and-build-pages.cjs
 * MÓDULO: Seguridad de publicación web por lista blanca (Etapa I §3)
 * FECHA DE CREACIÓN: 01/01/2027
 * FECHA DE ÚLTIMA MODIFICACIÓN: 01/01/2027
 * QUÉ HACE:
 *   1. Audita el repositorio origen para bloquear cualquier despliegue si detecta
 *      archivos prohibidos (.gs, .gs.txt, archivos retirados, scratch/, ZIP, .env,
 *      diagnósticos sensibles) o contenido sensible (credenciales, secretos, PII).
 *   2. Copia exclusivamente los archivos de web-whitelist.json hacia --out <_site>.
 *   3. Verifica integridad del artefacto _site: 0 archivos fuera de lista blanca,
 *      100 % de recursos STATIC_ASSETS de sw.js presentes, sintaxis válida en todos
 *      los .js, JSON válido en manifest.json y config.js seguro para navegador.
 * PARA QUÉ SIRVE: Garantizar en GitHub Actions que GitHub Pages publique
 *                 EXCLUSIVAMENTE recursos autorizados del frontend y aborte
 *                 automáticamente ante cualquier archivo o dato indebido.
 * DEPENDENCIAS: Node.js (>= 18) únicamente. Cero dependencias externas.
 * ============================================================================
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const srcIdx = args.indexOf('--src');
const runSelfTest = args.includes('--self-test');

const SCRIPT_DIR = __dirname;
const SRC_DIR = srcIdx >= 0 ? path.resolve(args[srcIdx + 1]) : path.resolve(SCRIPT_DIR, '..', '..');
const OUT_DIR = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : path.join(SRC_DIR, '_site');
const WHITELIST_PATH = path.join(SCRIPT_DIR, 'web-whitelist.json');

const FORBIDDEN_PATH_RULES = [
  { cat: 'APPS_SCRIPT', name: 'Archivo de Apps Script o manifiesto clasp', re: /(?:^|\/)(?:appsscript\.json|\.clasp\.json)$|\.gs(\.txt)?$/i },
  { cat: 'PRIVATE_CONFIG', name: 'Configuración privada o certificado', re: /(?:^|\/)(?:\.env(?:\.[^/]+)?|\.clasprc\.json|credentials[^/]*\.json|service[-_]?account[^/]*\.json|client_secret[^/]*\.json)$|\.(?:pem|key|crt|pfx|p12)$/i },
  { cat: 'DIAGNOSTICS', name: 'Archivo de diagnóstico o log', re: /\.(?:log|har)$|(?:^|\/)(?:perf|diag|debug|trace|dump|audit)[-_a-z0-9]*\.json$/i },
  { cat: 'BACKUPS_TEMPS', name: 'Respaldo, ZIP, scratch o temporal', re: /^(?:scratch|tmp|temp)\/|\.(?:zip|rar|7z|tar|gz|bak|tmp|old)$|(?:^|\/)(?:respaldo|backup|credencial|secret|token)[^/]*\.(?:json|txt|csv|xlsx)$/i }
];

const SENSITIVE_CONTENT_RULES = [
  { cat: 'CREDENTIALS', name: 'Credencial escrita en código (DEFAULT_PASSWORD/ADMIN_PASSWORD)', re: /\b(?:DEFAULT_PASSWORD|ADMIN_PASSWORD|TEACHER_PASSWORD|DOCENTE_PASSWORD)\s*=\s*['"][^'"]{2,}['"]/i },
  { cat: 'CREDENTIALS', name: 'Usuario inicial escrito en código productivo (DEFAULT_USERNAME)', re: /\bDEFAULT_USERNAME\s*=\s*['"][^'"]{2,}['"]/i },
  { cat: 'CREDENTIALS', name: 'Secreto literal escrito en código', re: /\b(?:AUTH_SECRET|AUTH_SALT|SESSION_SECRET|SIGNING_KEY|PRIVATE_KEY|API_SECRET)\s*=\s*['"][^'"]{6,}['"]/i },
  { cat: 'CREDENTIALS', name: 'Token o clave API literal', re: /(?:AIzaSy[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|ya29\.[A-Za-z0-9._-]{20,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----)/ },
  { cat: 'PRIVATE_CONFIG', name: 'URL /exec de Apps Script fuera de config.js', re: /script\.google\.com\/macros\/s\/AKfy/, excludePath: /^config\.js$/i },
  { cat: 'PRIVATE_CONFIG', name: 'ID literal de Google Sheets/Drive', re: /(?:openById|getFolderById)\s*\(\s*['"][A-Za-z0-9_-]{20,}['"]\s*\)/ },
  { cat: 'PII', name: 'Posible CURP mexicana (18 caracteres)', re: /\b[A-Z]{4}\d{6}[HM][A-Z]{5}[0-9A-Z]\d\b/ },
  { cat: 'PII', name: 'Posible correo electrónico real embebido', re: /(?<!placeholder=")(?<!placeholder=')[A-Za-z0-9._%+-]+@(?!example\.com\b|ejemplo\.test\b|ejemplo\.com\b|demo\.local\b|tu-correo\.com\b|correo\.com\b|correo\.mx\b|revisor\.local\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, excludePath: /^js\/demo\//i },
  { cat: 'PII', name: 'Posible teléfono personal de 10 dígitos en bloque de datos', re: /(?:telefono|celular|whatsapp)\s*[:=]\s*['"](?:\+?52)?\d{10}['"]/i, excludePath: /^js\/demo\//i }
];

function walkFiles(baseDir, relPrefix = '') {
  const results = [];
  if (!fs.existsSync(baseDir)) return results;
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === '_site' || entry.name === 'node_modules') continue;
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    const full = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      // Do not recurse into ignored scratch in local dev, but flag if tracked in CI!
      if (rel === 'scratch' && process.env.GITHUB_ACTIONS !== 'true') continue;
      results.push(...walkFiles(full, rel));
    } else if (entry.isFile()) {
      results.push(rel);
    }
  }
  return results;
}

function checkFileSafety(relPath, text, retiredSet) {
  const issues = [];
  if (retiredSet.has(relPath)) {
    issues.push({ file: relPath, cat: 'RETIRED_GS', reason: 'Archivo histórico .gs.txt retirado (prohibido republicar)' });
  }
  for (const r of FORBIDDEN_PATH_RULES) {
    if (r.re.test(relPath)) issues.push({ file: relPath, cat: r.cat, reason: r.name });
  }
  if (typeof text === 'string' && /\.(?:html|js|mjs|cjs|css|json|txt|md|yml|yaml)$/i.test(relPath)) {
    for (const s of SENSITIVE_CONTENT_RULES) {
      if (s.excludePath && s.excludePath.test(relPath)) continue;
      if (s.re.test(text)) {
        // NUNCA imprimir el valor literal detectado
        issues.push({ file: relPath, cat: s.cat, reason: `Contenido sensible bloqueado (${s.name})` });
      }
    }
  }
  return issues;
}

function runSelfTests() {
  const wl = JSON.parse(fs.readFileSync(WHITELIST_PATH, 'utf8'));
  const retiredSet = new Set(wl.retiredForbidden || []);
  const tests = [
    { name: 'Bloquea .gs.txt histórico retirado', file: 'AttendanceLegacy.gs.txt', text: '', expectFail: true },
    { name: 'Bloquea credencial escrita en código', file: 'js/x.js', text: "const DEFAULT_PASSWORD = 'demo123';", expectFail: true },
    { name: 'Bloquea configuración privada .env', file: '.env.production', text: 'A=1', expectFail: true },
    { name: 'Bloquea diagnóstico JSON sensible', file: 'diag-report.json', text: '{}', expectFail: true },
    { name: 'Bloquea respaldo ZIP', file: 'respaldo.zip', text: '', expectFail: true },
    { name: 'Bloquea CURP en archivo web', file: 'js/x.js', text: "const c = 'ABCD010203HMNRST01';", expectFail: true },
    { name: 'Permite archivo web limpio', file: 'js/core/utils.js', text: 'function ok(){ return true; }', expectFail: false }
  ];
  let okCount = 0;
  console.log('=== AUTO-PRUEBA PIPELINE LISTA BLANCA (ETAPA I §3) ===');
  for (const t of tests) {
    const issues = checkFileSafety(t.file, t.text, retiredSet);
    const pass = t.expectFail ? issues.length > 0 : issues.length === 0;
    if (pass) okCount++;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${t.name}`);
  }
  console.log(`RESUMEN AUTO-PRUEBA CI: ${okCount}/${tests.length} PASS`);
  if (okCount !== tests.length) process.exit(1);
}

function main() {
  if (runSelfTest) {
    runSelfTests();
    return;
  }

  const wl = JSON.parse(fs.readFileSync(WHITELIST_PATH, 'utf8'));
  const allowedFiles = Array.isArray(wl.allowedFiles) ? wl.allowedFiles : [];
  const allowedSet = new Set(allowedFiles);
  const retiredSet = new Set(wl.retiredForbidden || []);
  const blockers = [];

  // 1. Auditar TODO el árbol del repositorio:
  //    - En GitHub Actions (checkout limpio): recorre todos los archivos físicos del repositorio.
  //    - En ejecución local con .git: audita todos los archivos rastreados/preparados (git ls-files)
  //      para no mezclar archivos privados locales ignorados por .gitignore.
  let repoFiles = [];
  if (process.env.GITHUB_ACTIONS === 'true' || !fs.existsSync(path.join(SRC_DIR, '.git'))) {
    repoFiles = walkFiles(SRC_DIR);
  } else {
    const out = execFileSync('git', ['ls-files'], { cwd: SRC_DIR, encoding: 'utf8' }).trim();
    repoFiles = out ? out.split(/\r?\n/).filter(Boolean) : [];
  }
  for (const rel of repoFiles) {
    if (rel.startsWith('.github/')) continue;
    const full = path.join(SRC_DIR, rel);
    if (!fs.existsSync(full)) continue;
    let text = null;
    if (/\.(?:html|js|mjs|cjs|css|json|txt|md)$/i.test(rel)) {
      text = fs.readFileSync(full, 'utf8');
    }
    blockers.push(...checkFileSafety(rel, text, retiredSet));
  }

  // 2. Comprobar que existen TODOS los archivos de la lista blanca
  const missingWhitelist = allowedFiles.filter(rel => !fs.existsSync(path.join(SRC_DIR, rel)));
  for (const m of missingWhitelist) {
    blockers.push({ file: m, cat: 'MISSING_ASSET', reason: 'Recurso obligatorio de la lista blanca ausente en el repositorio' });
  }

  // 3. Validar config.js apto para navegador (sin secretos ni PII)
  const cfgPath = path.join(SRC_DIR, 'config.js');
  if (fs.existsSync(cfgPath)) {
    const cfgTxt = fs.readFileSync(cfgPath, 'utf8');
    if (/(?:password|secret|salt|token|apiKey|private_key)/i.test(cfgTxt)) {
      blockers.push({ file: 'config.js', cat: 'PRIVATE_CONFIG', reason: 'config.js contiene posibles secretos no aptos para navegador' });
    }
  }

  // 4. Validar manifest.json
  const manPath = path.join(SRC_DIR, 'manifest.json');
  if (fs.existsSync(manPath)) {
    try {
      const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
      if (!man.name || !man.start_url) {
        blockers.push({ file: 'manifest.json', cat: 'INVALID_MANIFEST', reason: 'manifest.json incompleto (falta name o start_url)' });
      }
      for (const ic of (man.icons || [])) {
        const iconRel = String(ic.src || '').replace(/^\.\//, '');
        if (iconRel && !allowedSet.has(iconRel)) {
          blockers.push({ file: iconRel, cat: 'MISSING_ASSET', reason: 'Icono referenciado en manifest.json no está en la lista blanca' });
        }
      }
    } catch (e) {
      blockers.push({ file: 'manifest.json', cat: 'INVALID_MANIFEST', reason: 'manifest.json inválido: ' + e.message });
    }
  }

  // 5. Validar que TODOS los recursos STATIC_ASSETS de sw.js están en la lista blanca
  const swPath = path.join(SRC_DIR, 'sw.js');
  let swAssetCount = 0;
  if (fs.existsSync(swPath)) {
    const swTxt = fs.readFileSync(swPath, 'utf8');
    const m = swTxt.match(/STATIC_ASSETS\s*=\s*\[([\s\S]*?)\];/);
    if (!m) {
      blockers.push({ file: 'sw.js', cat: 'INVALID_SW', reason: 'No se encontró STATIC_ASSETS en sw.js' });
    } else {
      const swAssets = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1].replace(/^\.\//, '')).filter(Boolean);
      swAssetCount = swAssets.length;
      for (const a of swAssets) {
        if (!allowedSet.has(a)) {
          blockers.push({ file: a, cat: 'SW_MISMATCH', reason: 'Recurso de sw.js ausente de web-whitelist.json' });
        }
      }
    }
  }

  if (blockers.length > 0) {
    console.error(JSON.stringify({ ok: false, stage: 'pre-build', blockersCount: blockers.length, blockers }, null, 2));
    process.exit(1);
  }

  // 6. Construir artefacto limpio _site copiando EXCLUSIVAMENTE la lista blanca
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const rel of allowedFiles) {
    const src = path.join(SRC_DIR, rel);
    const dst = path.join(OUT_DIR, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }

  // 7. Auditoría posterior sobre _site: 0 archivos extra, sintaxis JS válida en todos los .js
  const stagedFiles = walkFiles(OUT_DIR);
  const unexpected = stagedFiles.filter(f => !allowedSet.has(f));
  if (unexpected.length > 0) {
    console.error(JSON.stringify({ ok: false, stage: 'post-build', unexpected }, null, 2));
    process.exit(1);
  }

  let jsChecked = 0;
  for (const rel of stagedFiles) {
    if (rel.endsWith('.js')) {
      execFileSync(process.execPath, ['--check', path.join(OUT_DIR, rel)], { stdio: 'pipe' });
      jsChecked++;
    }
  }

  const excludedFromRepo = repoFiles.filter(f => !allowedSet.has(f));
  console.log(JSON.stringify({
    ok: true,
    outDir: OUT_DIR,
    whitelistedPublishedCount: stagedFiles.length,
    swAssetsVerifiedCount: swAssetCount,
    jsSyntaxVerifiedCount: jsChecked,
    excludedFromArtifactCount: excludedFromRepo.length,
    excludedFromArtifact: excludedFromRepo,
    blockersCount: 0
  }, null, 2));
}

main();
