import * as S from './state.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const NOME_ESTADO = { boa: 'Boa', regular: 'Regular', ruim: 'Ruim', obra: 'Em obra' };
const ICO_ESTADO = { boa: 'i-boa', regular: 'i-regular', ruim: 'i-ruim', obra: 'i-obra' };
const NOME_REC = { aberta: 'Aberta', analise: 'Em análise', resolvida: 'Resolvida' };
const NOME_OBRA = { em_obra: 'Em obra', programada: 'Programada', concluida: 'Concluída' };

const GEO_RUAS = [
  { id: 'r1', d: 'M20 150H380', px: 140, py: 150, short: 'Av. Beira Rio' },
  { id: 'r2', d: 'M100 20V280', px: 100, py: 196, short: 'R. das Flores' },
  { id: 'r3', d: 'M200 20V280', px: 200, py: 42, short: 'R. Comércio' },
  { id: 'r4', d: 'M300 20V280', px: 300, py: 132, short: 'Av. Brasil' },
  { id: 'r5', d: 'M20 60H380', px: 258, py: 60, short: 'R. XV Nov.' },
  { id: 'r6', d: 'M20 240H380', px: 150, py: 240, short: 'Rua da Paz' },
  { id: 'r7', d: 'M150 60V150', px: 150, py: 96, short: 'Tv. Norte' },
  { id: 'r8', d: 'M350 150V240', px: 350, py: 198, short: 'R. do Porto' },
  { id: 'r9', d: 'M100 105H300', px: 242, py: 105, short: 'Rua Alta' },
  { id: 'r10', d: 'M100 195H300', px: 242, py: 195, short: 'Rua Baixa' },
];

const QUARTEIROES = [
  [18, 22, 68, 26], [114, 22, 72, 26], [214, 22, 72, 26], [314, 22, 68, 26],
  [18, 74, 68, 62], [114, 74, 24, 19], [164, 74, 22, 19], [214, 74, 72, 19], [314, 74, 68, 62],
  [114, 118, 24, 18], [164, 118, 22, 18], [214, 118, 72, 18],
  [18, 164, 68, 62], [114, 164, 72, 19], [214, 164, 72, 19], [314, 164, 22, 62], [364, 164, 20, 62],
  [114, 208, 72, 18], [214, 208, 72, 18],
  [18, 254, 68, 26], [114, 254, 72, 26], [214, 254, 72, 26], [314, 254, 68, 26],
];

const getLS = k => { try { return localStorage.getItem(k); } catch { return null; } };
const setLS = (k, v) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };

let estado = S.carregar(localStorage);
let svgGradSeq = 0;

const ui = {
  tela: getLS('viaalerta-tela') || 'landing',
  perfil: getLS('viaalerta-perfil') === 'prefeitura' ? 'prefeitura' : 'motorista',
  authRole: 'motorista',
  authModo: 'login',
  motTab: 'mapa',
  prefTab: 'reclamacoes',
  listaViasAberta: false,
  filtrosMot: { boa: true, regular: true, ruim: true, obra: true },
  busca: '',
  selRua: null,
  zoom: { motorista: 1, prefeitura: 1 },
  pan: { motorista: { x: 0, y: 0 }, prefeitura: { x: 0, y: 0 } },
  lastDragEndedAt: 0,
  // Tela 4 (Reportar)
  repRuaId: null,
  repGravidade: 'ruim',
  repTipo: S.TIPOS_PROBLEMA[0],
  repFotos: [],
  // Tela 5 (Prefeitura Reclamações)
  filtroKpi: null,
  filtroRec: 'todas',
  selRec: estado.reclamacoes[0]?.id || null,
  // Tela 6 (Prefeitura Obras)
  selRuaObra: 'r1',
  statusObraSel: estado.ruas.find(r => r.id === 'r1')?.statusObra || 'programada',
  confirmandoConclusao: false,
};

const VALID_TELAS = new Set(['landing', 'auth', 'motorista', 'reportar', 'prefeitura-reclamacoes', 'prefeitura-obras']);
if (!VALID_TELAS.has(ui.tela)) ui.tela = 'landing';

function tempoRelativo(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'agora mesmo';
  const min = Math.floor(diff / 60);
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  return new Date(ts).toLocaleDateString('pt-BR');
}

function badgeEstado(e) {
  return `<span class="badge" data-estado="${e}"><svg class="ico" aria-hidden="true"><use href="#${ICO_ESTADO[e]}"/></svg>${NOME_ESTADO[e]}</span>`;
}

function badgeRec(s) {
  return `<span class="badge-rec" data-status="${s}">${NOME_REC[s]}</span>`;
}

function fotoSVG(variante = 'pothole') {
  const uid = ++svgGradSeq;
  const mapa = {
    pothole: `<svg viewBox="0 0 240 130" aria-hidden="true">
      <defs>
        <linearGradient id="asf-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
        <radialGradient id="bur-${uid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#090d16"/><stop offset="75%" stop-color="#1e293b"/><stop offset="100%" stop-color="#475569"/></radialGradient>
      </defs>
      <rect width="240" height="130" fill="url(#asf-${uid})"/>
      <rect x="0" y="18" width="240" height="5" fill="#f59e0b" opacity=".85"/>
      <path d="M40 80L78 68L114 64M166 72L204 88M85 104L105 94" stroke="#0f172a" stroke-width="2" fill="none" opacity=".7"/>
      <path d="M68 80C62 60 98 52 134 56C168 60 182 76 164 94C146 110 88 110 72 93Z" fill="#64748b"/>
      <path d="M74 81C70 66 98 58 130 62C160 65 172 78 158 92C144 105 92 104 77 90Z" fill="url(#bur-${uid})"/>
      <ellipse cx="122" cy="82" rx="26" ry="9" fill="#0f172a" opacity=".8"/>
      <circle cx="96" cy="74" r="2.2" fill="#94a3b8"/>
      <circle cx="145" cy="72" r="2.5" fill="#94a3b8"/>
      <circle cx="115" cy="67" r="1.8" fill="#cbd5e1"/>
      <polygon points="198,36 189,64 207,64" fill="#f97316"/>
      <rect x="191" y="49" width="14" height="4" fill="#fff"/>
      <ellipse cx="198" cy="65" rx="11" ry="3" fill="#ea580c"/>
    </svg>`,
    cracks: `<svg viewBox="0 0 240 130" aria-hidden="true">
      <rect width="240" height="130" fill="#334155"/>
      <path d="M0 104H240" stroke="#e2e8f0" stroke-width="4" stroke-dasharray="16 12" opacity=".75"/>
      <path d="M32 32L76 50L116 42L160 62L210 46M76 50L66 84L108 94L134 70L116 42M134 70L170 86L194 66M66 84L42 100" stroke="#0f172a" stroke-width="2.2" fill="none"/>
      <path d="M84 54L128 48L138 80L80 86Z" fill="#1e293b" opacity=".65"/>
      <rect x="164" y="16" width="58" height="20" rx="4" fill="#f97316"/>
      <text x="193" y="29" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">EM OBRA</text>
    </svg>`,
    sinkhole: `<svg viewBox="0 0 240 130" aria-hidden="true">
      <rect width="240" height="130" fill="#293548"/>
      <rect width="240" height="24" fill="#cbd5e1"/>
      <rect y="24" width="240" height="5" fill="#94a3b8"/>
      <ellipse cx="120" cy="76" rx="66" ry="30" fill="#1e293b"/>
      <rect x="92" y="56" width="56" height="34" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="3"/>
      <path d="M104 60V86M120 60V86M136 60V86" stroke="#475569" stroke-width="3"/>
      <path d="M56 74Q88 92 120 93T184 72" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
    </svg>`,
    wear: `<svg viewBox="0 0 240 130" aria-hidden="true">
      <rect width="240" height="130" fill="#3b485e"/>
      <rect x="114" y="0" width="12" height="130" fill="#fbbf24" opacity=".45"/>
      <path d="M48 26Q88 58 64 108M174 22Q152 72 182 114" stroke="#1e293b" stroke-width="2" fill="none" opacity=".6"/>
      <circle cx="92" cy="60" r="14" fill="#1e293b" opacity=".45"/>
      <circle cx="152" cy="88" r="18" fill="#1e293b" opacity=".4"/>
    </svg>`,
    paved: `<svg viewBox="0 0 240 130" aria-hidden="true">
      <rect width="240" height="130" fill="#1e293b"/>
      <rect x="116" y="10" width="8" height="26" rx="2" fill="#f8fafc"/>
      <rect x="116" y="52" width="8" height="26" rx="2" fill="#f8fafc"/>
      <rect x="116" y="94" width="8" height="26" rx="2" fill="#f8fafc"/>
      <rect x="18" y="0" width="4" height="130" fill="#f59e0b"/>
      <rect x="218" y="0" width="4" height="130" fill="#f59e0b"/>
      <circle cx="194" cy="28" r="14" fill="#10b981"/>
      <path d="M188 28l4 4 9-9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`,
  };
  return mapa[variante] || mapa.pothole;
}

function toast(msg, ok = true) {
  const el = $('#toast');
  el.innerHTML = `<span class="t-ico" data-ok="${ok}"><svg class="ico" aria-hidden="true"><use href="#${ok ? 'i-boa' : 'i-alerta'}"/></svg></span><span>${esc(msg)}</span>`;
  el.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('on'), 2800);
}

function irParaTela(novaTela, { focarMain = true } = {}) {
  ui.tela = novaTela;
  if (novaTela === 'motorista' || novaTela === 'reportar') ui.perfil = 'motorista';
  if (novaTela === 'prefeitura-reclamacoes' || novaTela === 'prefeitura-obras') ui.perfil = 'prefeitura';
  if (novaTela === 'prefeitura-obras') {
    ui.statusObraSel = estado.ruas.find(r => r.id === ui.selRuaObra)?.statusObra || 'programada';
  }
  ui.confirmandoConclusao = false;
  setLS('viaalerta-tela', ui.tela);
  setLS('viaalerta-perfil', ui.perfil);
  render();
  if (focarMain) $('#principal')?.focus({ preventScroll: true });
}

function definirErroCampo(inputEl, erroEl, mensagem) {
  if (!inputEl || !erroEl) return;
  if (mensagem) {
    inputEl.setAttribute('aria-invalid', 'true');
    erroEl.textContent = mensagem;
    erroEl.hidden = false;
  } else {
    inputEl.removeAttribute('aria-invalid');
    erroEl.textContent = '';
    erroEl.hidden = true;
  }
}

function limparErrosAuth() {
  definirErroCampo($('#auth-nome'), $('#auth-nome-erro'), '');
  definirErroCampo($('#auth-email'), $('#auth-email-erro'), '');
  definirErroCampo($('#auth-senha'), $('#auth-senha-erro'), '');
}

function validarCampoAuth(id) {
  const el = $(`#${id}`);
  const erroEl = $(`#${id}-erro`);
  if (!el || !erroEl) return true;
  const val = el.value.trim();

  if (id === 'auth-nome' && ui.authModo === 'cadastro') {
    const msg = val.length < 2 ? 'Informe seu nome ou matrícula para o cadastro.' : '';
    definirErroCampo(el, erroEl, msg);
    return !msg;
  }
  if (id === 'auth-email') {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    const msg = !val ? 'Informe seu e-mail.' : !emailOk ? 'Digite um e-mail válido (ex: nome@dominio.com).' : '';
    definirErroCampo(el, erroEl, msg);
    return !msg;
  }
  if (id === 'auth-senha') {
    const msg = el.value.length < 6 ? 'A senha deve ter pelo menos 6 caracteres.' : '';
    definirErroCampo(el, erroEl, msg);
    return !msg;
  }
  return true;
}

function validarCampoObra(id) {
  const el = $(`#${id}`);
  const erroEl = $(`#${id}-erro`);
  if (!el || !erroEl) return true;
  const labels = {
    'obra-tipo': 'Informe o tipo de obra.',
    'obra-empresa': 'Informe a empresa responsável.',
    'obra-prazo': 'Informe o prazo previsto.',
  };
  const msg = !el.value.trim() ? labels[id] : '';
  definirErroCampo(el, erroEl, msg);
  return !msg;
}

function comprimirImagem(file, maxDim = 640, qualidade = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return reject(new Error('Imagem vazia.'));
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maior = Math.max(img.width, img.height);
        if (!maior || maior <= maxDim) {
          resolve(dataUrl);
          return;
        }
        const escala = maxDim / maior;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', qualidade));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function montarEstruturaMapa(svgEl) {
  const qRects = QUARTEIROES.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`).join('');
  const gruposRuas = GEO_RUAS.map(g => `
    <g class="rua" data-id="${g.id}">
      <path class="anel" d="${g.d}"/>
      <path class="pista" d="${g.d}"/>
      <path class="via" d="${g.d}"/>
      <path class="hit" d="${g.d}"/>
    </g>
  `).join('');

  const gruposPinos = GEO_RUAS.map(g => `
    <g class="pino-grupo" data-id="${g.id}" tabindex="0" role="button" transform="translate(${g.px}, ${g.py})">
      <circle class="pino-pulso" cx="0" cy="0" r="17"/>
      <circle class="pino-anel" cx="0" cy="0" r="13.5"/>
      <ellipse class="pino-sombra" cx="0" cy="10.5" rx="6" ry="2.2"/>
      <circle class="pino-circ" cx="0" cy="0" r="9.5"/>
      <g class="pino-ico"></g>
      <g class="pino-tag" transform="translate(0, -17)">
        <rect x="-29" y="-7.5" width="58" height="13" rx="4"/>
        <text x="0" y="-1">${esc(g.short)}</text>
      </g>
    </g>
  `).join('');

  svgEl.innerHTML = `
    <rect class="fundo" width="400" height="300"/>
    <g class="quarteiroes" aria-hidden="true">
      ${qRects}
      <rect class="parque" x="114" y="22" width="72" height="26" rx="8"/>
      <text class="parque-lbl" x="150" y="38">Parque Central</text>
      <rect class="parque" x="214" y="254" width="72" height="26" rx="8"/>
      <text class="parque-lbl" x="250" y="270">Praça Norte</text>
    </g>
    <g aria-hidden="true">
      <path class="rio" d="M 62 0 C 56 90, 74 175, 60 300"/>
      <path class="rio-c" d="M 62 0 C 56 90, 74 175, 60 300"/>
      <text class="rio-lbl" x="63" y="106" text-anchor="middle" transform="rotate(-87 63 106)">RIO CACHOEIRA</text>
    </g>
    <g class="vias-sec" aria-hidden="true">
      <path d="M300 105H380 M20 195H100 M350 60V150"/>
    </g>
    <g class="ruas-camada">${gruposRuas}</g>
    <g class="pinos-camada">${gruposPinos}</g>
  `;
}

function glyphPino(estadoVia) {
  if (estadoVia === 'boa') {
    return '<path d="M-3.5 0.2 L-1 2.7 L3.8 -2.3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  if (estadoVia === 'obra') {
    return '<path d="M-3.2 3.2 L0 -3.6 L3.2 3.2 Z" fill="#fff"/>';
  }
  return '<rect x="-1" y="-4" width="2" height="5" rx="1" fill="#fff"/><circle cx="0" cy="3.2" r="1.2" fill="#fff"/>';
}

function atualizarMapa(svgId, { selecionadaId, filtroEstados }) {
  const svg = $(svgId);
  if (!svg) return 0;
  const camadaRuas = svg.querySelector('.ruas-camada');
  const camadaPinos = svg.querySelector('.pinos-camada');
  const focoAnterior = document.activeElement;
  let visiveis = 0;

  svg.querySelectorAll('.rua').forEach(g => {
    const r = estado.ruas.find(x => x.id === g.dataset.id);
    if (!r) return;
    const visivel = !filtroEstados || filtroEstados[r.estado];
    if (visivel) visiveis++;
    g.dataset.estado = r.estado;
    g.classList.toggle('sel', r.id === selecionadaId);
    g.classList.toggle('dim', !visivel);
    if (r.id === selecionadaId && camadaRuas && g.parentNode === camadaRuas) {
      camadaRuas.appendChild(g);
    }
  });

  svg.querySelectorAll('.pino-grupo').forEach(p => {
    const r = estado.ruas.find(x => x.id === p.dataset.id);
    if (!r) return;
    const visivel = !filtroEstados || filtroEstados[r.estado];
    p.dataset.estado = r.estado;
    p.classList.toggle('sel', r.id === selecionadaId);
    p.classList.toggle('dim', !visivel);
    p.setAttribute('tabindex', visivel ? '0' : '-1');
    p.setAttribute('aria-hidden', String(!visivel));
    p.setAttribute('aria-label', `${r.nome}: ${NOME_ESTADO[r.estado]}${r.reports ? `, ${r.reports} reportes` : ''}`);
    p.setAttribute('aria-pressed', String(r.id === selecionadaId));
    const ico = p.querySelector('.pino-ico');
    if (ico && ico.dataset.estado !== r.estado) {
      ico.dataset.estado = r.estado;
      ico.innerHTML = glyphPino(r.estado);
    }
    if (r.id === selecionadaId && camadaPinos && p.parentNode === camadaPinos) {
      camadaPinos.appendChild(p);
    }
  });

  if (focoAnterior && focoAnterior.classList?.contains('pino-grupo') && document.activeElement !== focoAnterior) {
    focoAnterior.focus({ preventScroll: true });
  }
  return visiveis;
}

function aplicarZoom(alvo) {
  const camada = $(`#camada-mapa-${alvo}`);
  const palco = camada?.parentElement;
  const zoom = ui.zoom[alvo];
  const maxPan = Math.max(0, 90 * (zoom - 1));
  const pan = ui.pan[alvo];
  pan.x = zoom <= 1 ? 0 : Math.max(-maxPan, Math.min(maxPan, pan.x));
  pan.y = zoom <= 1 ? 0 : Math.max(-maxPan, Math.min(maxPan, pan.y));
  if (camada) {
    camada.style.transform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
  }
  if (palco) {
    palco.classList.toggle('pode-arrastar', zoom > 1);
  }
}

function configurarPanMapa(alvo) {
  const camada = $(`#camada-mapa-${alvo}`);
  const palco = camada?.parentElement;
  if (!palco || !camada) return;

  let ativo = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;

  palco.addEventListener('pointerdown', e => {
    if (e.target.closest('.zoom-controles')) return;
    if (ui.zoom[alvo] <= 1 || e.button > 0) return;
    ativo = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    origX = ui.pan[alvo].x;
    origY = ui.pan[alvo].y;
    palco.classList.add('arrastando');
  });

  window.addEventListener('pointermove', e => {
    if (!ativo) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 5) moved = true;
    if (!moved) return;
    const maxPan = Math.max(0, 90 * (ui.zoom[alvo] - 1));
    ui.pan[alvo].x = Math.max(-maxPan, Math.min(maxPan, origX + dx));
    ui.pan[alvo].y = Math.max(-maxPan, Math.min(maxPan, origY + dy));
    camada.style.transform = `translate(${ui.pan[alvo].x}px, ${ui.pan[alvo].y}px) scale(${ui.zoom[alvo]})`;
  });

  const finalizar = () => {
    if (!ativo) return;
    ativo = false;
    palco.classList.remove('arrastando');
    if (moved) ui.lastDragEndedAt = Date.now();
  };

  window.addEventListener('pointerup', finalizar);
  window.addEventListener('pointercancel', finalizar);
}

function sincronizarSelectsVias() {
  const repSelect = $('#rep-rua');
  if (repSelect) {
    const atual = ui.repRuaId || repSelect.value;
    const disponiveis = estado.ruas.filter(r => r.estado !== 'obra');
    repSelect.innerHTML = estado.ruas.map(r => {
      const bloqueada = r.estado === 'obra';
      return `<option value="${r.id}" ${bloqueada ? 'disabled' : ''}>${esc(r.nome)} — ${NOME_ESTADO[r.estado]}${bloqueada ? ' (reportes suspensos)' : ''}</option>`;
    }).join('');
    if (atual && disponiveis.some(r => r.id === atual)) {
      repSelect.value = atual;
    } else if (disponiveis[0]) {
      repSelect.value = disponiveis[0].id;
    } else {
      repSelect.value = '';
    }
    ui.repRuaId = repSelect.value || null;
  }

  const obraSelect = $('#obra-via');
  if (obraSelect) {
    const atual = obraSelect.value;
    obraSelect.innerHTML = estado.ruas
      .map(r => `<option value="${r.id}">${esc(r.nome)} (${NOME_ESTADO[r.estado]})</option>`)
      .join('');
    if (ui.selRuaObra && estado.ruas.some(r => r.id === ui.selRuaObra)) {
      obraSelect.value = ui.selRuaObra;
    } else if (atual && estado.ruas.some(r => r.id === atual)) {
      obraSelect.value = atual;
    }
  }
}

function renderHeader() {
  const emLanding = ui.tela === 'landing';
  const emAuth = ui.tela === 'auth';
  const emRep = ui.tela === 'reportar';
  const emObras = ui.tela === 'prefeitura-obras';
  const emApp = !emLanding && !emAuth;
  const temaPref = ui.tela === 'prefeitura-reclamacoes' || emObras;

  document.body.dataset.telaAtiva = ui.tela;
  const topo = $('.topo');
  if (topo) topo.dataset.temaTopo = temaPref ? 'prefeitura' : 'claro';

  $('#topo-landing').hidden = !emLanding;
  $('#topo-auth').hidden = !emAuth;
  $('#topo-reportar').hidden = !emRep;
  $('#topo-obras').hidden = !emObras;

  const topoApp = $('#topo-app');
  topoApp.hidden = !emApp;
  topoApp.classList.toggle('so-desktop', emRep || emObras);
  $('#topo-reportar').classList.toggle('so-mobile', emRep);
  $('#topo-obras').classList.toggle('so-mobile', emObras);

  $('#btn-perfil-pill').textContent = ui.perfil === 'prefeitura' ? 'Prefeitura • Gestão' : 'Motorista / Cidadão';

  $$('#perfil [role="radio"]').forEach(btn => {
    const ativo = btn.dataset.valor === ui.perfil;
    btn.setAttribute('aria-checked', String(ativo));
    btn.tabIndex = ativo ? 0 : -1;
  });

  const navMobile = $('#nav-mobile');
  const comNavMobile = ui.tela === 'motorista' || ui.tela === 'prefeitura-reclamacoes';
  navMobile.hidden = !comNavMobile;
  document.body.classList.toggle('com-nav-mobile', comNavMobile);

  if (ui.tela === 'motorista') {
    const nAcomp = estado.reclamacoes.filter(r => r.minha).length;
    navMobile.innerHTML = `
      <button type="button" data-mob-acao="mot-mapa" ${ui.motTab === 'mapa' ? 'aria-current="page"' : ''}>
        <svg class="ico" aria-hidden="true"><use href="#i-mapa"/></svg>
        <span>Mapa</span>
      </button>
      <button type="button" data-mob-acao="mot-acomp" ${ui.motTab === 'acompanhamento' ? 'aria-current="page"' : ''}>
        <svg class="ico" aria-hidden="true"><use href="#i-lista"/></svg>
        <span>Acompanhamento</span>
        <span class="nav-badge">${nAcomp}</span>
      </button>
      <button type="button" data-ir-tela="landing">
        <svg class="ico" aria-hidden="true"><use href="#i-sair"/></svg>
        <span>Sair</span>
      </button>
    `;
  } else if (ui.tela === 'prefeitura-reclamacoes') {
    navMobile.innerHTML = `
      <button type="button" data-pref-tab="mapa" ${ui.prefTab === 'mapa' ? 'aria-current="page"' : ''}>
        <svg class="ico" aria-hidden="true"><use href="#i-mapa"/></svg>
        <span>Mapa</span>
      </button>
      <button type="button" data-pref-tab="reclamacoes" ${ui.prefTab === 'reclamacoes' ? 'aria-current="page"' : ''}>
        <svg class="ico" aria-hidden="true"><use href="#i-lista"/></svg>
        <span>Reclamações</span>
      </button>
      <button type="button" data-ir-tela="prefeitura-obras">
        <svg class="ico" aria-hidden="true"><use href="#i-obra"/></svg>
        <span>Obras</span>
      </button>
      <button type="button" data-ir-tela="landing">
        <svg class="ico" aria-hidden="true"><use href="#i-sair"/></svg>
        <span>Sair</span>
      </button>
    `;
  }
}

function renderLanding() {
  const res = S.resumo(estado.ruas);
  const abertas = estado.reclamacoes.filter(r => r.status !== 'resolvida').length;
  $('#landing-vias-count').textContent = `${estado.ruas.length} vias monitoradas`;
  $('#landing-stats').innerHTML = `
    <div class="hero-stat"><strong>${estado.ruas.length}</strong><span>Vias monitoradas</span></div>
    <div class="hero-stat"><strong>${abertas}</strong><span>Protocolos ativos</span></div>
    <div class="hero-stat"><strong>${res.obra}</strong><span>Em obra pública</span></div>
    <div class="hero-stat"><strong>${res.boa}</strong><span>Vias em boa condição</span></div>
  `;
}

function renderAuth() {
  const isMot = ui.authRole === 'motorista';
  const isReg = ui.authModo === 'cadastro';

  $$('#auth-perfil [role="radio"]').forEach(btn => {
    const ativo = btn.dataset.authRole === ui.authRole;
    btn.setAttribute('aria-checked', String(ativo));
    btn.tabIndex = ativo ? 0 : -1;
  });

  $('#auth-subtitulo').textContent = isReg
    ? 'Preencha os dados para criar sua conta institucional.'
    : 'Selecione seu perfil de acesso para entrar no sistema.';
  $('#auth-campo-nome').hidden = !isReg;
  $('#auth-label-nome').innerHTML = `${isMot ? 'Nome completo' : 'Nome / Matrícula funcional'} <span aria-hidden="true">*</span>`;
  $('#auth-nome').placeholder = isMot ? 'Ex: João Pedro Oliveira' : 'Ex: Eng. Ana Paula • Mat. 40912';
  $('#auth-senha').setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
  $('#auth-dica-demo').hidden = isReg;

  const submitBtn = $('#auth-submit');
  submitBtn.textContent = isReg ? 'Finalizar e Entrar' : 'Entrar';
  submitBtn.dataset.role = ui.authRole;

  $('#auth-toggle-modo').textContent = isReg ? 'Já tenho conta • Voltar ao Login' : 'Criar conta';

  const nota = $('#auth-nota');
  nota.dataset.role = ui.authRole;
  nota.innerHTML = isMot
    ? '<strong>Perfil Motorista / Cidadão:</strong> abre o mapa interativo, filtros por status, envio de reportes com fotos e acompanhamento de protocolos.'
    : '<strong>Perfil Prefeitura:</strong> abre a sessão de reclamações, triagem de status, cadastro de obras públicas e atualização de vias.';
  limparErrosAuth();
}

function renderMotorista() {
  const res = S.resumo(estado.ruas);
  $('#tela-motorista').dataset.abaAtiva = ui.motTab;

  const visiveisMapa = atualizarMapa('#mapa-motorista', {
    selecionadaId: ui.selRua,
    filtroEstados: ui.filtrosMot,
  });
  aplicarZoom('motorista');
  $('#mot-mapa-contagem').textContent = `${visiveisMapa} ${visiveisMapa === 1 ? 'marcador visível' : 'marcadores visíveis'}`;

  const filtrosEl = $('#filtros-motorista');
  if (!filtrosEl.children.length) {
    filtrosEl.innerHTML = S.ESTADOS.map(e => `
      <label class="filtro-check-card">
        <input type="checkbox" class="filtro-check" data-filtro-mot="${e}" ${ui.filtrosMot[e] ? 'checked' : ''}>
        <span class="ponto-cor" data-estado="${e}" aria-hidden="true"></span>
        <span class="filtro-nome">${NOME_ESTADO[e]}</span>
        <span class="filtro-qtd" data-qtd="${e}">${res[e]}</span>
      </label>
    `).join('');
  } else {
    S.ESTADOS.forEach(e => {
      const chk = filtrosEl.querySelector(`input[data-filtro-mot="${e}"]`);
      const qtd = filtrosEl.querySelector(`[data-qtd="${e}"]`);
      if (chk) chk.checked = Boolean(ui.filtrosMot[e]);
      if (qtd) qtd.textContent = String(res[e]);
    });
  }

  const meus = estado.reclamacoes.filter(r => r.minha);
  $('#acomp-badge').textContent = String(meus.length);
  $('#acomp-contagem-inline').textContent = `(${meus.length})`;
  $('#tab-mot-mapa').setAttribute('aria-selected', String(ui.motTab === 'mapa'));
  $('#tab-mot-acomp').setAttribute('aria-selected', String(ui.motTab === 'acompanhamento'));
  $('#painel-mot-mapa').hidden = ui.motTab !== 'mapa';
  $('#painel-mot-acomp').hidden = ui.motTab !== 'acompanhamento';

  // Painel colapsável de vias no mobile
  const painelMapa = $('#painel-mot-mapa');
  painelMapa.dataset.aberto = String(ui.listaViasAberta);
  const toggleBtn = $('#btn-toggle-lista-vias');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', String(ui.listaViasAberta));
    toggleBtn.querySelector('span').textContent = ui.listaViasAberta ? 'Ocultar' : 'Ver lista';
  }

  // Detalhe da rua selecionada (card no desktop, floating bottom sheet no mobile)
  const rua = estado.ruas.find(r => r.id === ui.selRua);
  const detalhe = $('#detalhe');
  detalhe.classList.toggle('vazio', !rua);
  document.body.classList.toggle('com-sel', ui.tela === 'motorista' && Boolean(rua));

  if (!rua) {
    detalhe.innerHTML = `
      <div class="d-vazio">
        <svg class="ico" aria-hidden="true"><use href="#i-toque"/></svg>
        <b>Nenhuma via selecionada</b>
        <p>Toque em um pino no mapa ou em uma via da lista para ver fotos, obras e reportar.</p>
      </div>
    `;
  } else {
    const obra = S.obraDaRua(estado, rua.id);
    const recRecente = estado.reclamacoes.find(rc => rc.ruaId === rua.id);
    const fotos = recRecente?.fotos?.length
      ? recRecente.fotos
      : [{ label: `Foto ilustrativa de ${rua.nome}`, variante: rua.fotoPadrao, dataUrl: null }];
    const regTexto = tempoRelativo(recRecente?.criadoEm || rua.atualizadoEm);

    const evidenciaHtml = fotos.length > 1
      ? `<div class="evidencia-galeria">${fotos.map(f => `<div class="evidencia-caixa">${f.dataUrl ? `<img src="${esc(f.dataUrl)}" alt="${esc(f.label)}">` : fotoSVG(f.variante)}</div>`).join('')}</div>`
      : `<div class="evidencia-caixa">${fotos[0].dataUrl ? `<img src="${esc(fotos[0].dataUrl)}" alt="${esc(fotos[0].label)}">` : fotoSVG(fotos[0].variante)}<span class="evidencia-selo">Registro: ${esc(regTexto)}</span></div>`;

    detalhe.innerHTML = `
      <div class="d-topo">
        <div>
          <div class="badges-linha">
            ${badgeEstado(rua.estado)}
            ${recRecente ? badgeRec(recRecente.status) : ''}
          </div>
          <h2>${esc(rua.nome)}</h2>
          ${recRecente ? `<p class="suave">${esc(recRecente.tipoProblema)}</p>` : ''}
        </div>
        <button type="button" class="fechar" data-fechar-detalhe aria-label="Fechar detalhe da via">
          <svg class="ico" aria-hidden="true"><use href="#i-fechar"/></svg>
        </button>
      </div>

      ${evidenciaHtml}
      <p class="d-desc">${esc(rua.descricao)}</p>

      <div class="d-meta-inline">
        <span><strong>${rua.reports}</strong> ${rua.reports === 1 ? 'reporte' : 'reportes'}</span>
        <span>• ${tempoRelativo(rua.atualizadoEm)}</span>
        <span>• ${NOME_OBRA[rua.statusObra]}</span>
      </div>

      ${obra ? `
        <div class="obra-box">
          <strong>Obra pública vinculada: ${esc(obra.tipo)}</strong>
          <span>Empresa: <b>${esc(obra.empresa)}</b> • Prazo: <b>${esc(obra.prazo)}</b></span>
        </div>
      ` : ''}

      ${rua.estado === 'obra'
        ? '<p class="aviso">Esta via está em obra. Novos reportes ficam indisponíveis até a conclusão.</p>'
        : `<div class="acoes">
            <button type="button" class="primario" data-abrir-reportar-rua="${rua.id}">Reportar com foto</button>
            <button type="button" class="ghost" data-reporte-rapido="ruim" data-rua="${rua.id}">Rápido: ruim</button>
            <button type="button" class="ghost" data-reporte-rapido="regular" data-rua="${rua.id}">Rápido: regular</button>
          </div>`
      }
    `;
  }

  // Lista filtrada de vias
  const termo = norm(ui.busca);
  const filtradas = estado.ruas.filter(r => ui.filtrosMot[r.estado] && (!termo || norm(r.nome).includes(termo)));
  $('#contagem').textContent = `(${filtradas.length})`;
  $('#lista').innerHTML = filtradas.length
    ? filtradas.map(r => `
        <li>
          <button type="button" class="item" data-sel-rua="${r.id}" ${r.id === ui.selRua ? 'aria-current="true"' : ''}>
            <span class="item-nome">${esc(r.nome)}</span>
            ${badgeEstado(r.estado)}
            <span class="item-meta">
              ${r.reports ? `<span>${r.reports} ${r.reports === 1 ? 'reporte' : 'reportes'}</span>` : '<span>Sem pendências</span>'}
              <span>• ${tempoRelativo(r.atualizadoEm)}</span>
            </span>
          </button>
        </li>
      `).join('')
    : `<li class="vazio-lista">
        <span>Nenhuma via encontrada para os filtros ativos.</span>
        <button type="button" class="ghost" data-limpar-filtros-mot>Mostrar todas as vias</button>
      </li>`;

  // Aba Acompanhamento
  $('#lista-acomp').innerHTML = meus.length
    ? meus.map(rec => {
        const viaAtual = estado.ruas.find(r => r.id === rec.ruaId);
        return `
          <li class="card-acomp">
            <div class="card-acomp-topo">
              <div>
                <span class="card-acomp-prot">Protocolo #${rec.numero} • ${tempoRelativo(rec.criadoEm)}</span>
                <h3>${esc(rec.ruaNome)}</h3>
              </div>
              ${badgeRec(rec.status)}
            </div>
            <p class="suave">${esc(rec.tipoProblema)}${rec.referencia ? ` — ${esc(rec.referencia)}` : ''}</p>
            <p class="d-desc">${esc(rec.descricao)}</p>
            <div class="card-acomp-rodape">
              ${viaAtual ? `<span class="via-dot-lbl"><span class="ponto-cor" data-estado="${viaAtual.estado}" aria-hidden="true"></span>Via: ${NOME_ESTADO[viaAtual.estado]}</span>` : '<span></span>'}
              <button type="button" class="link-btn" data-ver-no-mapa="${rec.ruaId}">Localizar no mapa →</button>
            </div>
          </li>
        `;
      }).join('')
    : '<li class="vazio-lista">Você ainda não enviou reportes nesta sessão.</li>';
}

function renderReportar() {
  sincronizarSelectsVias();

  $('#rep-gravidade').innerHTML = [
    { v: 'ruim', titulo: 'Ruim • Urgente', desc: 'Buraco fundo ou risco' },
    { v: 'regular', titulo: 'Regular • Atenção', desc: 'Trincas ou desgaste' },
  ].map(op => `
    <button type="button" class="opcao-card" role="radio" aria-checked="${ui.repGravidade === op.v}" tabindex="${ui.repGravidade === op.v ? 0 : -1}" data-rep-grav="${op.v}">
      <span class="opcao-topo">
        <span class="ponto-cor" data-estado="${op.v}" aria-hidden="true"></span>
        <strong>${op.titulo}</strong>
      </span>
      <span class="opcao-desc">${op.desc}</span>
    </button>
  `).join('');

  $('#rep-tipos').innerHTML = S.TIPOS_PROBLEMA.map(t => `
    <button type="button" class="chip" role="radio" aria-checked="${ui.repTipo === t}" tabindex="${ui.repTipo === t ? 0 : -1}" data-rep-tipo="${esc(t)}">${esc(t)}</button>
  `).join('');

  $('#rep-fotos-contagem').textContent = `${ui.repFotos.length}/3 fotos`;
  $('#rep-fotos').innerHTML = [0, 1, 2].map(i => {
    const f = ui.repFotos[i];
    if (f) {
      return `
        <div class="foto-item">
          ${f.dataUrl ? `<img src="${esc(f.dataUrl)}" alt="${esc(f.label)}">` : fotoSVG(f.variante)}
          <span class="foto-rotulo">${esc(f.label)}</span>
          <button type="button" class="foto-rem" data-rem-foto="${i}" aria-label="Remover foto ${i + 1}">
            <svg class="ico" aria-hidden="true"><use href="#i-fechar"/></svg>
          </button>
        </div>
      `;
    }
    return `
      <button type="button" class="foto-slot" data-add-foto-slot>
        <svg class="ico" aria-hidden="true"><use href="#i-camera"/></svg>
        <span>Slot ${i + 1}</span>
      </button>
    `;
  }).join('');
}

function renderPrefeituraReclamacoes() {
  $('#tela-prefeitura-reclamacoes').dataset.abaAtiva = ui.prefTab;

  const res = S.resumo(estado.ruas);
  const ordenadas = S.reclamacoesOrdenadas(estado.reclamacoes);
  const ativas = ordenadas.filter(r => r.status !== 'resolvida').length;
  $('#rec-badge').textContent = String(ativas);
  $('#rec-ativas-pill').textContent = `${ativas} ${ativas === 1 ? 'ativa' : 'ativas'}`;

  $('#resumo').innerHTML = S.ESTADOS.map(e => {
    const pct = Math.round((res[e] / estado.ruas.length) * 100);
    return `
      <button type="button" class="kpi" data-estado="${e}" data-kpi="${e}" aria-pressed="${ui.filtroKpi === e}">
        <span class="kpi-topo"><svg class="ico" aria-hidden="true"><use href="#${ICO_ESTADO[e]}"/></svg>${NOME_ESTADO[e]}</span>
        <span class="kpi-n">${res[e]}</span>
        <span class="kpi-p">${pct}% das vias</span>
      </button>
    `;
  }).join('');

  const ordenadasPorKpi = ui.filtroKpi
    ? ordenadas.filter(r => estado.ruas.find(x => x.id === r.ruaId)?.estado === ui.filtroKpi)
    : ordenadas;

  const listaFiltrada = ordenadasPorKpi.filter(
    r => ui.filtroRec === 'todas' || r.status === ui.filtroRec,
  );

  const recSel = ui.selRec
    ? (listaFiltrada.find(r => r.id === ui.selRec) || listaFiltrada[0] || null)
    : null;
  if (recSel) ui.selRec = recSel.id;

  const filtroMapa = ui.filtroKpi
    ? Object.fromEntries(S.ESTADOS.map(e => [e, e === ui.filtroKpi]))
    : null;
  const visiveisPref = atualizarMapa('#mapa-prefeitura', {
    selecionadaId: recSel?.ruaId || null,
    filtroEstados: filtroMapa,
  });
  aplicarZoom('prefeitura');
  $('#pref-mapa-contagem').textContent = `${visiveisPref} ${visiveisPref === 1 ? 'via visível' : 'vias visíveis'}`;

  $('#pref-mapa-foco').textContent = recSel
    ? `Foco: #${recSel.numero} — ${recSel.ruaNome}`
    : 'Foco: Todas';

  // Painel de triagem ("Atualizar status" em destaque no topo + evidência compacta)
  const triagem = $('#triagem');
  if (!recSel) {
    triagem.innerHTML = listaFiltrada.length
      ? `
        <div class="d-vazio">
          <svg class="ico" aria-hidden="true"><use href="#i-toque"/></svg>
          <b>Nenhuma reclamação selecionada</b>
          <p>Toque em uma via no mapa ou selecione um protocolo na lista para atualizar o status.</p>
        </div>
      `
      : `
        <div class="vazio-lista">
          <span>Nenhuma reclamação neste filtro.</span>
          ${(ui.filtroRec !== 'todas' || ui.filtroKpi) ? '<button type="button" class="ghost" data-limpar-filtros-pref>Mostrar todos os protocolos</button>' : ''}
        </div>
      `;
  } else {
    const ruaAlvo = estado.ruas.find(r => r.id === recSel.ruaId);
    const fotos = recSel.fotos?.length
      ? recSel.fotos
      : [{ label: 'Sem foto anexada', variante: ruaAlvo?.fotoPadrao || 'pothole', dataUrl: null }];
    const capa = fotos[0];

    triagem.innerHTML = `
      <div class="triagem-topo">
        <h2>Atualizar status</h2>
        <span class="triagem-sub">Reclamação ${recSel.numero} (${esc(recSel.ruaNome)})</span>
      </div>

      <div class="status-opcoes" role="group" aria-label="Status da reclamação">
        ${S.STATUS_RECLAMACAO.map(st => `
          <button type="button" data-upd-rec="${recSel.id}" data-status="${st}" aria-pressed="${recSel.status === st}">
            ${NOME_REC[st]}
          </button>
        `).join('')}
      </div>

      <div class="triagem-evidencia-row">
        <div class="evidencia-caixa">
          ${capa.dataUrl ? `<img src="${esc(capa.dataUrl)}" alt="${esc(capa.label)}">` : fotoSVG(capa.variante)}
        </div>
        <div class="triagem-evidencia-info">
          <div class="badges-linha">
            ${ruaAlvo ? badgeEstado(ruaAlvo.estado) : ''}
            ${badgeRec(recSel.status)}
          </div>
          <strong>${esc(recSel.tipoProblema)}${recSel.referencia ? ` • ${esc(recSel.referencia)}` : ''}</strong>
          <p class="d-desc">${esc(recSel.descricao)}</p>
          <span class="suave">Por ${esc(recSel.autor)} • ${tempoRelativo(recSel.criadoEm)}</span>
        </div>
      </div>

      <button type="button" class="ghost" data-abrir-obra-rua="${recSel.ruaId}">
        <svg class="ico" aria-hidden="true"><use href="#i-obra"/></svg>
        Cadastrar obra para ${esc(recSel.ruaNome)}
      </button>
    `;
  }

  // Filtros e lista de protocolos
  const contRec = {
    todas: ordenadasPorKpi.length,
    aberta: ordenadasPorKpi.filter(r => r.status === 'aberta').length,
    analise: ordenadasPorKpi.filter(r => r.status === 'analise').length,
    resolvida: ordenadasPorKpi.filter(r => r.status === 'resolvida').length,
  };
  $('#filtros-rec').innerHTML = [
    ['todas', 'Todas'],
    ['aberta', 'Abertas'],
    ['analise', 'Em análise'],
    ['resolvida', 'Resolvidas'],
  ].map(([k, lbl]) => `
    <button type="button" class="chip" data-filtro-rec="${k}" aria-pressed="${ui.filtroRec === k}">
      ${lbl} (${contRec[k]})
    </button>
  `).join('');

  $('#n-rec').textContent = `(${listaFiltrada.length})`;
  $('#lista-reclamacoes').innerHTML = listaFiltrada.length
    ? listaFiltrada.map(rec => `
        <li>
          <button type="button" class="item" data-sel-rec="${rec.id}" ${rec.id === ui.selRec ? 'aria-current="true"' : ''}>
            <span class="item-nome">Reclamação ${rec.numero}. ${esc(rec.ruaNome)}</span>
            ${badgeRec(rec.status)}
            <span class="item-meta">
              <span>${esc(rec.tipoProblema)}</span>
              <span>• ${tempoRelativo(rec.criadoEm)}</span>
            </span>
          </button>
        </li>
      `).join('')
    : `<li class="vazio-lista">
        <span>Nenhum protocolo neste filtro.</span>
        ${(ui.filtroRec !== 'todas' || ui.filtroKpi) ? '<button type="button" class="ghost" data-limpar-filtros-pref>Mostrar todos os protocolos</button>' : ''}
      </li>`;
}

function renderPrefeituraObras() {
  sincronizarSelectsVias();
  $('#n-obras').textContent = `${estado.obras.length} ${estado.obras.length === 1 ? 'cadastrada' : 'cadastradas'}`;

  $('#lista-obras').innerHTML = estado.obras.length
    ? estado.obras.map(o => `
        <li class="obra-box">
          <div class="d-topo">
            <strong>${esc(o.via)} — ${esc(o.tipo)}</strong>
            <span class="suave">${NOME_OBRA[o.status]}</span>
          </div>
          <span>Empresa: <b>${esc(o.empresa)}</b></span>
          <div class="card-acomp-rodape">
            <span>Prazo previsto: <b>${esc(o.prazo)}</b></span>
            <button type="button" class="link-btn" data-sel-rua-obra="${o.ruaId}">Gerenciar status →</button>
          </div>
        </li>
      `).join('')
    : '<li class="vazio-lista">Nenhuma obra cadastrada ainda.</li>';

  const ruaAlvo = estado.ruas.find(r => r.id === ui.selRuaObra) || estado.ruas[0];
  if (ruaAlvo) ui.selRuaObra = ruaAlvo.id;

  $('#lista-status-ruas').innerHTML = estado.ruas.map(r => `
    <li>
      <button type="button" class="item" data-sel-rua-obra="${r.id}" ${r.id === ui.selRuaObra ? 'aria-current="true"' : ''}>
        <span class="item-esq">
          <span class="ponto-cor" data-estado="${r.estado}" aria-hidden="true"></span>
          <span class="item-nome">${esc(r.nome)}</span>
        </span>
        <span class="item-pill">${NOME_OBRA[r.statusObra]}</span>
      </button>
    </li>
  `).join('');

  $('#status-rua-alvo').textContent = ruaAlvo
    ? `Novo status para ${ruaAlvo.nome}:`
    : 'Selecione uma via';

  const stAtivo = ui.confirmandoConclusao ? 'concluida' : ruaAlvo?.statusObra;
  $('#seletor-status-obra').innerHTML = S.STATUS_OBRA.map(st => `
    <button type="button" data-status-obra-opt="${st}" aria-pressed="${stAtivo === st}">
      ${NOME_OBRA[st]}
    </button>
  `).join('');

  const areaSalvar = $('#area-salvar-status');
  if (ui.confirmandoConclusao && ruaAlvo) {
    areaSalvar.hidden = false;
    areaSalvar.innerHTML = `
      <div class="confirma" role="alert">
        <span class="confirma-txt">Concluir obra em ${esc(ruaAlvo.nome)}? A via voltará para "Boa" e os protocolos abertos serão resolvidos.</span>
        <button type="button" class="ghost" data-cancelar-status>Cancelar</button>
        <button type="button" class="primario" data-confirmar-status>Confirmar conclusão</button>
      </div>
    `;
  } else {
    areaSalvar.innerHTML = '';
    areaSalvar.hidden = true;
  }
}

function render() {
  $$('[data-tela]').forEach(sec => { sec.hidden = sec.dataset.tela !== ui.tela; });
  renderHeader();

  if (ui.tela !== 'motorista') document.body.classList.remove('com-sel');

  switch (ui.tela) {
    case 'landing': renderLanding(); break;
    case 'auth': renderAuth(); break;
    case 'motorista': renderMotorista(); break;
    case 'reportar': renderReportar(); break;
    case 'prefeitura-reclamacoes': renderPrefeituraReclamacoes(); break;
    case 'prefeitura-obras': renderPrefeituraObras(); break;
  }
}

function aplicar(fn, msgSucesso) {
  try {
    estado = fn(estado);
    const salvou = S.salvar(estado, localStorage);
    if (msgSucesso) {
      toast(salvou ? msgSucesso : `${msgSucesso} (armazenamento local cheio)`, salvou);
    }
    render();
    return true;
  } catch (err) {
    toast(err.message || 'Não foi possível concluir a ação.', false);
    return false;
  }
}

function alternarPerfil(novoPerfil) {
  ui.perfil = novoPerfil;
  setLS('viaalerta-perfil', ui.perfil);
  irParaTela(novoPerfil === 'prefeitura' ? 'prefeitura-reclamacoes' : 'motorista');
}

function abrirModalSobre(abrir) {
  const modal = $('#modal-sobre');
  if (!modal) return;
  if (abrir && !modal.open) {
    modal.showModal();
  } else if (!abrir && modal.open) {
    modal.close();
  }
}

function adicionarFotoExemplo() {
  if (ui.repFotos.length >= 3) {
    toast('Limite máximo de 3 fotos atingido.', false);
    return;
  }
  const presets = [
    { label: 'Buraco_01.jpg', variante: 'pothole' },
    { label: 'Asfalto_02.jpg', variante: 'cracks' },
    { label: 'Bueiro_03.jpg', variante: 'sinkhole' },
  ];
  const p = presets[ui.repFotos.length];
  ui.repFotos.push({ id: `f-${Date.now()}-${ui.repFotos.length}`, ...p, dataUrl: null });
  renderReportar();
}

// ==================== INICIALIZAÇÃO E EVENTOS ====================
montarEstruturaMapa($('#mapa-motorista'));
montarEstruturaMapa($('#mapa-prefeitura'));
configurarPanMapa('motorista');
configurarPanMapa('prefeitura');

const modalSobre = $('#modal-sobre');
if (modalSobre && !('closedBy' in HTMLDialogElement.prototype)) {
  const foraDoDialogo = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressionouFora = false;
  modalSobre.addEventListener('pointerdown', e => {
    pressionouFora = e.target === modalSobre && foraDoDialogo(e, modalSobre);
  });
  modalSobre.addEventListener('pointerup', e => {
    if (pressionouFora && e.target === modalSobre && foraDoDialogo(e, modalSobre)) {
      modalSobre.close();
    }
    pressionouFora = false;
  });
}

$('#btn-marca').addEventListener('click', () => irParaTela('landing'));
$('#btn-sobre').addEventListener('click', () => abrirModalSobre(true));
$('#btn-sobre-rodape').addEventListener('click', () => abrirModalSobre(true));
$('#btn-fechar-sobre').addEventListener('click', () => abrirModalSobre(false));
$('#btn-sobre-entrar').addEventListener('click', () => { abrirModalSobre(false); irParaTela('auth'); });

$('#btn-ir-auth').addEventListener('click', () => irParaTela('auth'));
$('#btn-hero-auth').addEventListener('click', () => irParaTela('auth'));
$('#btn-hero-explorar').addEventListener('click', () => irParaTela('motorista'));
$('#btn-auth-voltar').addEventListener('click', () => irParaTela('landing'));
$('#btn-sair').addEventListener('click', () => irParaTela('landing'));
$('#btn-abrir-reportar').addEventListener('click', () => irParaTela('reportar'));
$('#btn-rep-voltar').addEventListener('click', () => irParaTela('motorista'));
$('#btn-obras-voltar').addEventListener('click', () => irParaTela('prefeitura-reclamacoes'));
$('#btn-perfil-pill').addEventListener('click', () => alternarPerfil(ui.perfil === 'motorista' ? 'prefeitura' : 'motorista'));
$('#btn-toggle-lista-vias').addEventListener('click', () => {
  ui.listaViasAberta = !ui.listaViasAberta;
  renderMotorista();
});

$('#reset').addEventListener('click', () => {
  ui.selRua = null;
  ui.filtroKpi = null;
  ui.filtroRec = 'todas';
  ui.filtrosMot = { boa: true, regular: true, ruim: true, obra: true };
  ui.busca = '';
  ui.repRuaId = null;
  ui.repFotos = [];
  ui.selRuaObra = 'r1';
  ui.statusObraSel = 'em_obra';
  ui.confirmandoConclusao = false;
  ui.motTab = 'mapa';
  ui.prefTab = 'reclamacoes';
  ui.listaViasAberta = false;
  ui.zoom = { motorista: 1, prefeitura: 1 };
  ui.pan = { motorista: { x: 0, y: 0 }, prefeitura: { x: 0, y: 0 } };
  if ($('#busca')) $('#busca').value = '';
  $('#form-reportar')?.reset();
  $('#form-obra')?.reset();
  definirErroCampo($('#rep-rua'), $('#rep-rua-erro'), '');
  ['obra-tipo', 'obra-empresa', 'obra-prazo'].forEach(id => definirErroCampo($(`#${id}`), $(`#${id}-erro`), ''));
  aplicar(() => S.estadoInicial(), 'Demo resetada para o estado inicial.');
  ui.selRec = estado.reclamacoes[0]?.id || null;
  ui.statusObraSel = estado.ruas.find(r => r.id === ui.selRuaObra)?.statusObra || 'programada';
  render();
});

// Tela 2: Auth
$('#auth-toggle-modo').addEventListener('click', () => {
  ui.authModo = ui.authModo === 'login' ? 'cadastro' : 'login';
  renderAuth();
});

$('#btn-toggle-senha').addEventListener('click', () => {
  const input = $('#auth-senha');
  const btn = $('#btn-toggle-senha');
  const visivel = input.type === 'text';
  input.type = visivel ? 'password' : 'text';
  btn.setAttribute('aria-pressed', String(!visivel));
  btn.setAttribute('aria-label', visivel ? 'Mostrar senha' : 'Ocultar senha');
  btn.querySelector('use')?.setAttribute('href', visivel ? '#i-olho' : '#i-olho-off');
});

['auth-nome', 'auth-email', 'auth-senha'].forEach(id => {
  const el = $(`#${id}`);
  el.addEventListener('blur', () => validarCampoAuth(id));
  el.addEventListener('input', () => {
    if (el.getAttribute('aria-invalid') === 'true') validarCampoAuth(id);
  });
});

$('#auth-form').addEventListener('submit', e => {
  e.preventDefault();
  const checks = [
    ui.authModo === 'cadastro' ? ['auth-nome', validarCampoAuth('auth-nome')] : ['auth-nome', true],
    ['auth-email', validarCampoAuth('auth-email')],
    ['auth-senha', validarCampoAuth('auth-senha')],
  ];
  const primeiroInvalido = checks.find(([, ok]) => !ok);
  if (primeiroInvalido) {
    $(`#${primeiroInvalido[0]}`)?.focus();
    toast('Verifique os campos destacados antes de continuar.', false);
    return;
  }
  const destino = ui.authRole === 'prefeitura' ? 'prefeitura-reclamacoes' : 'motorista';
  const rotulo = ui.authRole === 'prefeitura' ? 'Prefeitura' : 'Motorista / Cidadão';
  irParaTela(destino, { focarMain: true });
  toast(`Acesso ativo como ${rotulo}.`);
});

// Tela 3: Busca e checkboxes de filtro
$('#busca').addEventListener('input', e => {
  ui.busca = e.target.value;
  renderMotorista();
});

$('#filtros-motorista').addEventListener('change', e => {
  const chk = e.target.closest('input[data-filtro-mot]');
  if (!chk) return;
  const k = chk.dataset.filtroMot;
  ui.filtrosMot[k] = chk.checked;
  if (ui.selRua) {
    const r = estado.ruas.find(x => x.id === ui.selRua);
    if (r && !ui.filtrosMot[r.estado]) ui.selRua = null;
  }
  renderMotorista();
});

// Tela 4: Reportar
$('#rep-rua').addEventListener('change', e => {
  ui.repRuaId = e.target.value;
  definirErroCampo($('#rep-rua'), $('#rep-rua-erro'), '');
});

$('#btn-gps').addEventListener('click', () => {
  const disponiveis = estado.ruas.filter(r => r.estado !== 'obra');
  if (!disponiveis.length) {
    toast('Todas as vias estão em obra no momento.', false);
    return;
  }
  const escolhida = disponiveis[estado.reclamacoes.length % disponiveis.length];
  ui.repRuaId = escolhida.id;
  $('#rep-rua').value = escolhida.id;
  $('#rep-ref').value = 'Localização obtida via GPS (alt. nº 410)';
  definirErroCampo($('#rep-rua'), $('#rep-rua-erro'), '');
  toast(`GPS detectou: ${escolhida.nome}`);
});

$('#btn-add-foto').addEventListener('click', adicionarFotoExemplo);
$('#btn-upload-foto').addEventListener('click', () => $('#rep-file-input').click());
$('#rep-file-input').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (ui.repFotos.length >= 3) {
    toast('Limite máximo de 3 fotos atingido.', false);
    return;
  }
  try {
    const dataUrl = await comprimirImagem(file);
    ui.repFotos.push({
      id: `up-${Date.now()}`,
      label: file.name.slice(0, 18),
      variante: 'pothole',
      dataUrl,
    });
    renderReportar();
    toast('Foto anexada ao reporte.');
  } catch (err) {
    toast(err.message || 'Não foi possível carregar a imagem.', false);
  }
});

$('#form-reportar').addEventListener('submit', e => {
  e.preventDefault();
  const ruaId = $('#rep-rua').value;
  if (!ruaId) {
    definirErroCampo($('#rep-rua'), $('#rep-rua-erro'), 'Todas as vias estão em obra no momento.');
    $('#rep-rua').focus();
    toast('Nenhuma via disponível para novo reporte no momento.', false);
    return;
  }
  definirErroCampo($('#rep-rua'), $('#rep-rua-erro'), '');
  const referencia = $('#rep-ref').value;
  const descricao = $('#rep-desc').value;

  const ok = aplicar(
    est => S.reportarCondicao(est, {
      ruaId,
      gravidade: ui.repGravidade,
      tipoProblema: ui.repTipo,
      referencia,
      descricao,
      fotos: ui.repFotos,
    }),
    'Reporte enviado e sincronizado com a Prefeitura!',
  );

  if (ok) {
    const nova = estado.reclamacoes[0];
    const viaAtualizada = estado.ruas.find(r => r.id === ruaId);
    ui.selRua = ruaId;
    ui.selRec = nova?.id || ui.selRec;
    if (viaAtualizada) ui.filtrosMot[viaAtualizada.estado] = true;
    ui.motTab = 'mapa';
    ui.repFotos = [];
    ui.repRuaId = null;
    $('#form-reportar')?.reset();
    irParaTela('motorista');
  }
});

// Tela 6: Cadastrar obra
['obra-tipo', 'obra-empresa', 'obra-prazo'].forEach(id => {
  const el = $(`#${id}`);
  el.addEventListener('blur', () => validarCampoObra(id));
  el.addEventListener('input', () => {
    if (el.getAttribute('aria-invalid') === 'true') validarCampoObra(id);
  });
});

$('#form-obra').addEventListener('submit', e => {
  e.preventDefault();
  const checks = ['obra-tipo', 'obra-empresa', 'obra-prazo'].map(id => [id, validarCampoObra(id)]);
  const primeiroInvalido = checks.find(([, ok]) => !ok);
  if (primeiroInvalido) {
    $(`#${primeiroInvalido[0]}`)?.focus();
    toast('Preencha os campos obrigatórios da obra.', false);
    return;
  }

  const ruaId = $('#obra-via').value;
  const tipo = $('#obra-tipo').value;
  const empresa = $('#obra-empresa').value;
  const prazo = $('#obra-prazo').value;

  const ok = aplicar(
    est => S.cadastrarObra(est, { ruaId, tipo, empresa, prazo, status: 'em_obra' }),
    'Obra cadastrada e publicada no mapa!',
  );
  if (ok) {
    ui.selRuaObra = ruaId;
    ui.statusObraSel = 'em_obra';
    $('#form-obra')?.reset();
    ['obra-tipo', 'obra-empresa', 'obra-prazo'].forEach(id => definirErroCampo($(`#${id}`), $(`#${id}-erro`), ''));
    renderPrefeituraObras();
  }
});

// Delegação global de cliques
document.addEventListener('click', e => {
  const ir = e.target.closest('[data-ir-tela]');
  if (ir) {
    irParaTela(ir.dataset.irTela, { focarMain: true });
    return;
  }

  const perfilBtn = e.target.closest('#perfil [data-valor]');
  if (perfilBtn) {
    alternarPerfil(perfilBtn.dataset.valor);
    return;
  }

  const authRoleBtn = e.target.closest('[data-auth-role]');
  if (authRoleBtn) {
    ui.authRole = authRoleBtn.dataset.authRole;
    $('#auth-email').value = ui.authRole === 'prefeitura' ? 'obras@prefeitura.gov.br' : 'motorista@viaalerta.com.br';
    renderAuth();
    return;
  }

  const mobAcao = e.target.closest('[data-mob-acao]');
  if (mobAcao) {
    ui.motTab = mobAcao.dataset.mobAcao === 'mot-acomp' ? 'acompanhamento' : 'mapa';
    ui.selRua = null;
    irParaTela('motorista');
    return;
  }

  const prefTabBtn = e.target.closest('button[data-pref-tab]');
  if (prefTabBtn) {
    ui.prefTab = prefTabBtn.dataset.prefTab;
    renderHeader();
    renderPrefeituraReclamacoes();
    return;
  }

  const motTab = e.target.closest('button[data-mot-tab]');
  if (motTab) {
    ui.motTab = motTab.dataset.motTab;
    render();
    return;
  }

  const zoomBtn = e.target.closest('[data-zoom]');
  if (zoomBtn) {
    const alvo = zoomBtn.dataset.alvo;
    const ac = zoomBtn.dataset.zoom;
    ui.zoom[alvo] = ac === 'reset' ? 1 : Math.min(1.6, Math.max(0.85, +(ui.zoom[alvo] + (ac === 'in' ? 0.15 : -0.15)).toFixed(2)));
    if (ac === 'reset') ui.pan[alvo] = { x: 0, y: 0 };
    aplicarZoom(alvo);
    return;
  }

  if (e.target.closest('[data-limpar-filtros-mot]')) {
    ui.filtrosMot = { boa: true, regular: true, ruim: true, obra: true };
    ui.busca = '';
    if ($('#busca')) $('#busca').value = '';
    renderMotorista();
    return;
  }

  if (e.target.closest('[data-limpar-filtros-pref]')) {
    ui.filtroRec = 'todas';
    ui.filtroKpi = null;
    renderPrefeituraReclamacoes();
    return;
  }

  const ruaSvg = e.target.closest('.pino-grupo, .rua');
  if (ruaSvg) {
    if (ruaSvg.classList.contains('dim')) return;
    if (Date.now() - ui.lastDragEndedAt < 120) return;
    const id = ruaSvg.dataset.id;
    if (ui.tela === 'motorista') {
      ui.selRua = ui.selRua === id ? null : id;
      renderMotorista();
    } else if (ui.tela === 'prefeitura-reclamacoes') {
      const recDaRua = S.reclamacoesOrdenadas(estado.reclamacoes).find(r => r.ruaId === id);
      if (recDaRua) {
        ui.selRec = ui.selRec === recDaRua.id ? null : recDaRua.id;
        if (ui.selRec && ui.filtroRec !== 'todas' && recDaRua.status !== ui.filtroRec) {
          ui.filtroRec = 'todas';
        }
        renderPrefeituraReclamacoes();
      } else {
        toast('Sem reclamações registradas para esta via. Use "Obras" para gerenciá-la.');
      }
    }
    return;
  }

  const selRuaBtn = e.target.closest('[data-sel-rua]');
  if (selRuaBtn) {
    ui.selRua = selRuaBtn.dataset.selRua;
    renderMotorista();
    return;
  }

  if (e.target.closest('[data-fechar-detalhe]')) {
    ui.selRua = null;
    renderMotorista();
    return;
  }

  const verMapa = e.target.closest('[data-ver-no-mapa]');
  if (verMapa) {
    const id = verMapa.dataset.verNoMapa;
    const rua = estado.ruas.find(r => r.id === id);
    if (rua) ui.filtrosMot[rua.estado] = true;
    ui.motTab = 'mapa';
    ui.selRua = id;
    render();
    return;
  }

  const abrirRepRua = e.target.closest('[data-abrir-reportar-rua]');
  if (abrirRepRua) {
    ui.repRuaId = abrirRepRua.dataset.abrirReportarRua;
    irParaTela('reportar');
    return;
  }

  const repRapido = e.target.closest('[data-reporte-rapido]');
  if (repRapido) {
    const grav = repRapido.dataset.reporteRapido;
    const ruaId = repRapido.dataset.rua;
    const rua = estado.ruas.find(r => r.id === ruaId);
    aplicar(
      est => S.reportarCondicao(est, { ruaId, gravidade: grav, tipoProblema: 'Buraco na pista' }),
      `Problema reportado: ${rua?.nome || ''} (${NOME_ESTADO[grav]})`,
    );
    return;
  }

  const repGrav = e.target.closest('[data-rep-grav]');
  if (repGrav) { ui.repGravidade = repGrav.dataset.repGrav; renderReportar(); return; }

  const repTipo = e.target.closest('[data-rep-tipo]');
  if (repTipo) { ui.repTipo = repTipo.dataset.repTipo; renderReportar(); return; }

  if (e.target.closest('[data-add-foto-slot]')) { adicionarFotoExemplo(); return; }

  const remFoto = e.target.closest('[data-rem-foto]');
  if (remFoto) { ui.repFotos.splice(Number(remFoto.dataset.remFoto), 1); renderReportar(); return; }

  const kpi = e.target.closest('[data-kpi]');
  if (kpi) {
    const k = kpi.dataset.kpi;
    ui.filtroKpi = ui.filtroKpi === k ? null : k;
    if (ui.filtroKpi) {
      const comp = S.reclamacoesOrdenadas(estado.reclamacoes).find(
        r => estado.ruas.find(x => x.id === r.ruaId)?.estado === ui.filtroKpi,
      );
      if (comp) ui.selRec = comp.id;
    }
    renderPrefeituraReclamacoes();
    return;
  }

  const filtroRec = e.target.closest('[data-filtro-rec]');
  if (filtroRec) { ui.filtroRec = filtroRec.dataset.filtroRec; renderPrefeituraReclamacoes(); return; }

  const selRec = e.target.closest('[data-sel-rec]');
  if (selRec) { ui.selRec = selRec.dataset.selRec; renderPrefeituraReclamacoes(); return; }

  const updRec = e.target.closest('[data-upd-rec]');
  if (updRec) {
    const id = updRec.dataset.updRec;
    const st = updRec.dataset.status;
    ui.selRec = id;
    if (ui.filtroRec !== 'todas' && ui.filtroRec !== st) {
      ui.filtroRec = 'todas';
    }
    const ok = aplicar(
      est => S.atualizarStatusReclamacao(est, id, st),
      `Reclamação atualizada para "${NOME_REC[st]}".`,
    );
    if (ok && ui.filtroKpi) {
      const recAtual = estado.reclamacoes.find(r => r.id === id);
      const ruaAtual = recAtual ? estado.ruas.find(r => r.id === recAtual.ruaId) : null;
      if (ruaAtual && ruaAtual.estado !== ui.filtroKpi) {
        ui.filtroKpi = null;
        ui.selRec = id;
        renderPrefeituraReclamacoes();
      }
    }
    return;
  }

  const abrirObra = e.target.closest('[data-abrir-obra-rua]');
  if (abrirObra) {
    ui.selRuaObra = abrirObra.dataset.abrirObraRua;
    const r = estado.ruas.find(x => x.id === ui.selRuaObra);
    if (r) ui.statusObraSel = r.statusObra;
    irParaTela('prefeitura-obras', { focarMain: true });
    return;
  }

  const selRuaObra = e.target.closest('[data-sel-rua-obra]');
  if (selRuaObra) {
    ui.selRuaObra = selRuaObra.dataset.selRuaObra;
    const r = estado.ruas.find(x => x.id === ui.selRuaObra);
    if (r) ui.statusObraSel = r.statusObra;
    ui.confirmandoConclusao = false;
    renderPrefeituraObras();
    if (selRuaObra.classList.contains('link-btn')) {
      $('#card-status-ruas')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    return;
  }

  const stObraOpt = e.target.closest('[data-status-obra-opt]');
  if (stObraOpt) {
    const st = stObraOpt.dataset.statusObraOpt;
    const ruaAtual = estado.ruas.find(x => x.id === ui.selRuaObra);
    ui.statusObraSel = st;
    if (st === 'concluida') {
      if (ruaAtual?.statusObra === 'concluida') {
        ui.confirmandoConclusao = false;
        toast('Esta via já está com status "Concluída".');
        renderPrefeituraObras();
        return;
      }
      ui.confirmandoConclusao = true;
      renderPrefeituraObras();
      $('[data-cancelar-status]')?.focus();
      return;
    }
    ui.confirmandoConclusao = false;
    aplicar(
      est => S.atualizarStatusObraRua(est, ui.selRuaObra, st),
      `Status atualizado para "${NOME_OBRA[st]}".`,
    );
    return;
  }

  if (e.target.closest('[data-confirmar-status]')) {
    ui.confirmandoConclusao = false;
    aplicar(
      est => S.atualizarStatusObraRua(est, ui.selRuaObra, 'concluida'),
      'Intervenção concluída! Via marcada como Boa.',
    );
    return;
  }

  if (e.target.closest('[data-cancelar-status]')) {
    ui.confirmandoConclusao = false;
    ui.statusObraSel = estado.ruas.find(r => r.id === ui.selRuaObra)?.statusObra || 'programada';
    renderPrefeituraObras();
    return;
  }

  // Clicar fora do mapa (ou em áreas vazias do próprio mapa) desmarca a rua/reclamação selecionada
  if (Date.now() - ui.lastDragEndedAt < 120) return;
  if (e.target.closest('button, a, input, select, textarea, label, dialog, .topo, #nav-mobile, .zoom-controles')) return;

  if (ui.tela === 'motorista' && ui.selRua && !e.target.closest('#detalhe, #painel-mot-mapa, #card-filtros-mot')) {
    ui.selRua = null;
    renderMotorista();
    return;
  }

  if (ui.tela === 'prefeitura-reclamacoes' && ui.selRec && !e.target.closest('#triagem, #card-protocolos, .kpis')) {
    ui.selRec = null;
    renderPrefeituraReclamacoes();
  }
});

// Acessibilidade por teclado (ruas, Esc, setas nos radiogroups)
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('pino-grupo')) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return;
  }

  if (e.key === 'Escape') {
    if (ui.confirmandoConclusao) {
      ui.confirmandoConclusao = false;
      ui.statusObraSel = estado.ruas.find(r => r.id === ui.selRuaObra)?.statusObra || 'programada';
      renderPrefeituraObras();
      return;
    }
    if (ui.selRua && ui.tela === 'motorista') { ui.selRua = null; renderMotorista(); return; }
    if (ui.selRec && ui.tela === 'prefeitura-reclamacoes') { ui.selRec = null; renderPrefeituraReclamacoes(); return; }
  }

  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.getAttribute?.('role') === 'radio') {
    const grupo = e.target.closest('[role="radiogroup"]');
    if (!grupo) return;
    const itens = [...grupo.querySelectorAll('[role="radio"]')];
    const idx = itens.indexOf(e.target);
    if (idx < 0) return;
    e.preventDefault();
    const proximo = itens[(idx + (e.key === 'ArrowRight' ? 1 : -1) + itens.length) % itens.length];
    proximo.focus();
    proximo.click();
  }
});

// Sincronização em tempo real entre abas
window.addEventListener('storage', e => {
  if (e.key === S.KEY) {
    estado = S.carregar(localStorage);
    render();
    toast('Dados sincronizados de outra aba.');
  }
});

render();
