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
  { id: 'r1', d: 'M20 150H380', rx: 250, ry: 150, rot: 0, label: 'Av. Beira Rio' },
  { id: 'r2', d: 'M100 20V280', rx: 100, ry: 10, rot: 0, label: 'Rua das Flores' },
  { id: 'r3', d: 'M200 20V280', rx: 200, ry: 10, rot: 0, label: 'Rua do Comércio' },
  { id: 'r4', d: 'M300 20V280', rx: 300, ry: 10, rot: 0, label: 'Av. Brasil' },
  { id: 'r5', d: 'M20 60H380', rx: 250, ry: 60, rot: 0, label: 'Rua XV de Novembro' },
  { id: 'r6', d: 'M20 240H380', rx: 150, ry: 240, rot: 0, label: 'Rua da Paz' },
  { id: 'r7', d: 'M150 60V150', rx: 150, ry: 125, rot: -90, label: 'Tv. Norte' },
  { id: 'r8', d: 'M350 150V240', rx: 350, ry: 195, rot: -90, label: 'Rua do Porto' },
  { id: 'r9', d: 'M100 105H300', rx: 250, ry: 105, rot: 0, label: 'Rua Alta' },
  { id: 'r10', d: 'M100 195H300', rx: 250, ry: 195, rot: 0, label: 'Rua Baixa' },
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

const ui = {
  tela: getLS('viaalerta-tela') || 'landing',
  perfil: getLS('viaalerta-perfil') === 'prefeitura' ? 'prefeitura' : 'motorista',
  authRole: 'motorista',
  authModo: 'login',
  motTab: 'mapa',
  filtrosMot: { boa: true, regular: true, ruim: true, obra: true },
  busca: '',
  selRua: null,
  zoom: { motorista: 1, prefeitura: 1 },
  // Tela 4 (Reportar)
  repGravidade: 'ruim',
  repTipo: S.TIPOS_PROBLEMA[0],
  repFotos: [],
  // Tela 5 (Prefeitura Reclamações)
  filtroKpi: null,
  filtroRec: 'todas',
  selRec: estado.reclamacoes[0]?.id || null,
  // Tela 6 (Prefeitura Obras)
  selRuaObra: 'r1',
  statusObraSel: 'em_obra',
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
  const mapa = {
    pothole: `<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#273447"/><rect x="0" y="18" width="240" height="5" fill="#f5c518" opacity=".85"/><path d="M40 80L78 68L114 64M166 72L204 88" stroke="#0f172a" stroke-width="2" fill="none"/><path d="M68 80C62 60 98 52 134 56C168 60 182 76 164 94C146 110 88 110 72 93Z" fill="#64748b"/><path d="M76 81C72 66 100 58 132 62C160 65 170 78 156 91C142 103 94 103 79 90Z" fill="#0f172a"/><polygon points="200,36 191,64 209,64" fill="#f97316"/><rect x="193" y="49" width="14" height="4" fill="#fff"/></svg>`,
    cracks: `<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#334155"/><path d="M0 104H240" stroke="#e2e8f0" stroke-width="4" stroke-dasharray="16 12" opacity=".75"/><path d="M32 32L76 50L116 42L160 62L210 46M76 50L66 84L108 94L134 70L116 42M134 70L170 86L194 66" stroke="#0f172a" stroke-width="2.2" fill="none"/><rect x="164" y="16" width="58" height="20" rx="4" fill="#1d4ed8"/><text x="193" y="29" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">EM OBRA</text></svg>`,
    sinkhole: `<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#293548"/><rect width="240" height="24" fill="#cbd5e1"/><ellipse cx="120" cy="76" rx="66" ry="30" fill="#1e293b"/><rect x="92" y="56" width="56" height="34" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="3"/><path d="M104 60V86M120 60V86M136 60V86" stroke="#475569" stroke-width="3"/><path d="M56 74Q88 92 120 93T184 72" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3" fill="none"/></svg>`,
    wear: `<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#3b485e"/><rect x="114" y="0" width="12" height="130" fill="#facc15" opacity=".5"/><path d="M48 26Q88 58 64 108M174 22Q152 72 182 114" stroke="#1e293b" stroke-width="2" fill="none"/></svg>`,
    paved: `<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#1e293b"/><rect x="116" y="10" width="8" height="26" rx="2" fill="#f8fafc"/><rect x="116" y="52" width="8" height="26" rx="2" fill="#f8fafc"/><rect x="116" y="94" width="8" height="26" rx="2" fill="#f8fafc"/><circle cx="194" cy="28" r="14" fill="#16a34a"/><path d="M188 28l4 4 9-9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  };
  return mapa[variante] || mapa.pothole;
}

function toast(msg, ok = true) {
  const el = $('#toast');
  el.innerHTML = `<span class="t-ico" data-ok="${ok}"><svg class="ico" aria-hidden="true"><use href="#${ok ? 'i-boa' : 'i-ruim'}"/></svg></span><span>${esc(msg)}</span>`;
  el.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('on'), 2800);
}

function irParaTela(novaTela, { focarMain = false } = {}) {
  ui.tela = novaTela;
  if (novaTela === 'motorista' || novaTela === 'reportar') ui.perfil = 'motorista';
  if (novaTela === 'prefeitura-reclamacoes' || novaTela === 'prefeitura-obras') ui.perfil = 'prefeitura';
  ui.confirmandoConclusao = false;
  setLS('viaalerta-tela', ui.tela);
  setLS('viaalerta-perfil', ui.perfil);
  render();
  if (focarMain) $('#principal')?.focus();
}

function montarEstruturaMapa(svgEl) {
  const qRects = QUARTEIROES.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>`).join('');
  const gruposRuas = GEO_RUAS.map(g =>
    `<g class="rua" data-id="${g.id}" tabindex="0" role="button"><path class="anel" d="${g.d}"/><path class="via" d="${g.d}"/><path class="hit" d="${g.d}"/></g>`,
  ).join('');
  const rotulos = GEO_RUAS.map(g =>
    g.rot
      ? `<text transform="translate(${g.rx} ${g.ry}) rotate(${g.rot})">${esc(g.label)}</text>`
      : `<text x="${g.rx}" y="${g.ry}">${esc(g.label)}</text>`,
  ).join('');

  svgEl.innerHTML = `
    <rect class="fundo" width="400" height="300"/>
    <g class="quarteiroes" aria-hidden="true">
      ${qRects}
      <rect class="parque" x="18" y="22" width="68" height="26" rx="6"/>
      <text class="parque-lbl" x="52" y="38">Parque Central</text>
      <rect class="parque" x="314" y="22" width="68" height="26" rx="6"/>
      <text class="parque-lbl" x="348" y="38">Praça Norte</text>
    </g>
    <g aria-hidden="true">
      <path class="rio" d="M 62 0 C 56 90, 74 175, 60 300"/>
      <path class="rio-c" d="M 62 0 C 56 90, 74 175, 60 300"/>
    </g>
    <g class="ruas-camada">${gruposRuas}</g>
    <g class="rotulos" aria-hidden="true">${rotulos}</g>
  `;
}

function atualizarMapa(svgId, { selecionadaId, filtroEstados }) {
  const svg = $(svgId);
  if (!svg) return;
  const camada = svg.querySelector('.ruas-camada');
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
    g.setAttribute('aria-label', `${r.nome}: ${NOME_ESTADO[r.estado]}${r.reports ? `, ${r.reports} reportes` : ''}`);
    g.setAttribute('aria-pressed', String(r.id === selecionadaId));
    if (r.id === selecionadaId && camada && g.parentNode === camada) {
      camada.appendChild(g);
    }
  });

  if (focoAnterior && focoAnterior.classList?.contains('rua') && document.activeElement !== focoAnterior) {
    focoAnterior.focus({ preventScroll: true });
  }
  return visiveis;
}

function aplicarZoom(alvo) {
  const camada = $(`#camada-mapa-${alvo}`);
  if (camada) camada.style.transform = `scale(${ui.zoom[alvo]})`;
}

function sincronizarSelectsVias() {
  const repSelect = $('#rep-rua');
  if (repSelect) {
    const atual = repSelect.value;
    repSelect.innerHTML = estado.ruas.map(r => {
      const bloqueada = r.estado === 'obra';
      return `<option value="${r.id}" ${bloqueada ? 'disabled' : ''}>${esc(r.nome)} — ${NOME_ESTADO[r.estado]}${bloqueada ? ' (reportes suspensos)' : ''}</option>`;
    }).join('');
    if (atual && estado.ruas.some(r => r.id === atual && r.estado !== 'obra')) {
      repSelect.value = atual;
    } else {
      const primeiraDisponivel = estado.ruas.find(r => r.estado !== 'obra');
      if (primeiraDisponivel) repSelect.value = primeiraDisponivel.id;
    }
  }

  const obraSelect = $('#obra-via');
  if (obraSelect) {
    const atual = obraSelect.value;
    obraSelect.innerHTML = estado.ruas
      .map(r => `<option value="${r.id}">${esc(r.nome)} (${NOME_ESTADO[r.estado]})</option>`)
      .join('');
    if (atual && estado.ruas.some(r => r.id === atual)) {
      obraSelect.value = atual;
    } else if (ui.selRuaObra) {
      obraSelect.value = ui.selRuaObra;
    }
  }
}

function renderHeader() {
  const emLanding = ui.tela === 'landing';
  const emAuth = ui.tela === 'auth';
  const emApp = !emLanding && !emAuth;

  $('#topo-landing').hidden = !emLanding;
  $('#topo-auth').hidden = !emAuth;
  $('#topo-app').hidden = !emApp;

  $$('#perfil [role="radio"]').forEach(btn => {
    const ativo = btn.dataset.valor === ui.perfil;
    btn.setAttribute('aria-checked', String(ativo));
    btn.tabIndex = ativo ? 0 : -1;
  });

  const navMobile = $('#nav-mobile');
  navMobile.hidden = !emApp;
  document.body.classList.toggle('com-nav-mobile', emApp);

  if (emApp) {
    if (ui.perfil === 'motorista') {
      const nAcomp = estado.reclamacoes.filter(r => r.minha).length;
      navMobile.innerHTML = `
        <button type="button" data-mob-acao="mot-mapa" ${ui.tela === 'motorista' && ui.motTab === 'mapa' ? 'aria-current="page"' : ''}>
          <svg class="ico" aria-hidden="true"><use href="#i-mapa"/></svg>Mapa
        </button>
        <button type="button" data-mob-acao="mot-acomp" ${ui.tela === 'motorista' && ui.motTab === 'acompanhamento' ? 'aria-current="page"' : ''}>
          <svg class="ico" aria-hidden="true"><use href="#i-lista"/></svg>Reportes (${nAcomp})
        </button>
        <button type="button" data-ir-tela="reportar" ${ui.tela === 'reportar' ? 'aria-current="page"' : ''}>
          <svg class="ico" aria-hidden="true"><use href="#i-mais"/></svg>Reportar
        </button>
        <button type="button" data-ir-tela="landing">
          <svg class="ico" aria-hidden="true"><use href="#i-sair"/></svg>Sair
        </button>
      `;
    } else {
      navMobile.innerHTML = `
        <button type="button" data-ir-tela="prefeitura-reclamacoes" ${ui.tela === 'prefeitura-reclamacoes' ? 'aria-current="page"' : ''}>
          <svg class="ico" aria-hidden="true"><use href="#i-lista"/></svg>Reclamações
        </button>
        <button type="button" data-ir-tela="prefeitura-obras" ${ui.tela === 'prefeitura-obras' ? 'aria-current="page"' : ''}>
          <svg class="ico" aria-hidden="true"><use href="#i-obra"/></svg>Obras e Status
        </button>
        <button type="button" data-ir-tela="landing">
          <svg class="ico" aria-hidden="true"><use href="#i-sair"/></svg>Sair
        </button>
      `;
    }
  }
}

function renderLanding() {
  const res = S.resumo(estado.ruas);
  const abertas = estado.reclamacoes.filter(r => r.status !== 'resolvida').length;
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
    ? 'Preencha os dados para criar sua conta de acesso demonstrativo.'
    : 'Selecione seu perfil de acesso para entrar no sistema.';
  $('#auth-campo-nome').hidden = !isReg;
  $('#auth-label-nome').textContent = isMot ? 'Nome completo' : 'Nome / Matrícula funcional';
  $('#auth-nome').placeholder = isMot ? 'Ex: João Pedro Oliveira' : 'Ex: Eng. Ana Paula • Mat. 40912';
  $('#auth-submit').textContent = isReg ? 'Finalizar e Entrar' : 'Entrar';
  $('#auth-toggle-modo').textContent = isReg ? 'Já tenho conta — voltar ao Login' : 'Criar conta';
  $('#auth-nota').innerHTML = isMot
    ? '<strong>Perfil Motorista / Cidadão:</strong> abre o mapa interativo, filtros por status, envio de reportes com fotos e acompanhamento de protocolos.'
    : '<strong>Perfil Prefeitura:</strong> abre a sessão de reclamações, triagem de status, cadastro de obras públicas e atualização de vias.';
}

function renderMotorista() {
  const res = S.resumo(estado.ruas);
  const visiveisMapa = atualizarMapa('#mapa-motorista', {
    selecionadaId: ui.selRua,
    filtroEstados: ui.filtrosMot,
  });
  aplicarZoom('motorista');
  $('#mot-mapa-contagem').textContent = `${visiveisMapa} ${visiveisMapa === 1 ? 'via visível' : 'vias visíveis'} • toque em uma via no mapa`;

  $('#filtros-motorista').innerHTML = S.ESTADOS.map(e => `
    <button type="button" data-filtro-mot="${e}" aria-pressed="${ui.filtrosMot[e]}">
      <i class="amostra" data-estado="${e}" aria-hidden="true"></i>
      <svg class="ico" aria-hidden="true"><use href="#${ICO_ESTADO[e]}"/></svg>
      ${NOME_ESTADO[e]} (${res[e]})
    </button>
  `).join('');

  const meus = estado.reclamacoes.filter(r => r.minha);
  $('#acomp-badge').textContent = String(meus.length);
  $('#tab-mot-mapa').setAttribute('aria-selected', String(ui.motTab === 'mapa'));
  $('#tab-mot-acomp').setAttribute('aria-selected', String(ui.motTab === 'acompanhamento'));
  $('#painel-mot-mapa').hidden = ui.motTab !== 'mapa';
  $('#painel-mot-acomp').hidden = ui.motTab !== 'acompanhamento';

  // Detalhe da rua selecionada (card no desktop, bottom sheet no mobile)
  const rua = estado.ruas.find(r => r.id === ui.selRua);
  const detalhe = $('#detalhe');
  detalhe.classList.toggle('vazio', !rua);
  document.body.classList.toggle('com-sel', ui.tela === 'motorista' && Boolean(rua));

  if (!rua) {
    detalhe.innerHTML = `
      <div class="d-vazio">
        <svg class="ico" aria-hidden="true"><use href="#i-toque"/></svg>
        <b>Nenhuma via selecionada</b>
        <p>Toque em uma via no mapa ou na lista para ver fotos, obras vinculadas e reportar.</p>
      </div>
    `;
  } else {
    const obra = S.obraDaRua(estado, rua.id);
    const recRecente = estado.reclamacoes.find(rc => rc.ruaId === rua.id);
    const foto = recRecente?.fotos?.[0];
    const fotoHtml = foto?.dataUrl
      ? `<img src="${esc(foto.dataUrl)}" alt="Foto registrada em ${esc(rua.nome)}">`
      : fotoSVG(foto?.variante || rua.fotoPadrao);

    detalhe.innerHTML = `
      <div class="d-topo">
        <div>
          <h2>${esc(rua.nome)}</h2>
          <div class="badges-linha">
            ${badgeEstado(rua.estado)}
            ${recRecente ? badgeRec(recRecente.status) : ''}
          </div>
        </div>
        <button type="button" class="fechar" data-fechar-detalhe aria-label="Fechar detalhe da via">
          <svg class="ico" aria-hidden="true"><use href="#i-fechar"/></svg>
        </button>
      </div>

      <div class="evidencia-caixa">${fotoHtml}</div>
      <p>${esc(rua.descricao)}</p>

      <dl class="d-dados">
        <div><dt>Reportes ativos</dt><dd>${rua.reports} ${rua.reports === 1 ? 'reporte' : 'reportes'}</dd></div>
        <div><dt>Atualizado</dt><dd>${tempoRelativo(rua.atualizadoEm)}</dd></div>
        <div><dt>Intervenção</dt><dd>${NOME_OBRA[rua.statusObra]}</dd></div>
      </dl>

      ${obra ? `
        <div class="obra-box">
          <strong>Obra pública vinculada: ${esc(obra.tipo)}</strong>
          <span>Empresa: <b>${esc(obra.empresa)}</b></span>
          <span>Prazo: <b>${esc(obra.prazo)}</b> • Status: <b>${NOME_OBRA[obra.status]}</b></span>
        </div>
      ` : ''}

      ${rua.estado === 'obra'
        ? '<p class="aviso">Esta via está em obra. Novos reportes ficam indisponíveis até a conclusão.</p>'
        : `<div class="acoes">
            <button type="button" class="primario" data-abrir-reportar-rua="${rua.id}">Reportar com foto e detalhes</button>
            <button type="button" class="ghost" data-reporte-rapido="ruim" data-rua="${rua.id}">Reporte rápido: ruim</button>
            <button type="button" class="ghost" data-reporte-rapido="regular" data-rua="${rua.id}">Reporte rápido: regular</button>
          </div>`
      }
    `;
  }

  // Lista filtrada de vias
  const termo = norm(ui.busca);
  const filtradas = estado.ruas.filter(r => ui.filtrosMot[r.estado] && (!termo || norm(r.nome).includes(termo)));
  $('#contagem').textContent = `(${filtradas.length} de ${estado.ruas.length})`;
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
    : '<li class="vazio-lista">Nenhuma via encontrada para os filtros ativos.</li>';

  // Aba Acompanhamento
  $('#lista-acomp').innerHTML = meus.length
    ? meus.map(rec => {
        const viaAtual = estado.ruas.find(r => r.id === rec.ruaId);
        return `
          <li class="card-acomp">
            <div class="card-acomp-topo">
              <div>
                <span class="suave">Protocolo #${rec.numero} • ${tempoRelativo(rec.criadoEm)}</span>
                <h3>${esc(rec.ruaNome)}</h3>
              </div>
              ${badgeRec(rec.status)}
            </div>
            <p class="suave">${esc(rec.tipoProblema)}${rec.referencia ? ` — ${esc(rec.referencia)}` : ''}</p>
            <p>${esc(rec.descricao)}</p>
            <div class="card-acomp-rodape">
              ${viaAtual ? badgeEstado(viaAtual.estado) : ''}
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
    { v: 'ruim', titulo: 'Ruim (urgente)', desc: 'Buraco fundo, afundamento ou alto risco' },
    { v: 'regular', titulo: 'Regular (atenção)', desc: 'Trincas, remendos ou desgaste moderado' },
  ].map(op => `
    <button type="button" class="opcao-card" role="radio" aria-checked="${ui.repGravidade === op.v}" data-rep-grav="${op.v}">
      ${badgeEstado(op.v)}
      <strong>${op.titulo}</strong>
      <span>${op.desc}</span>
    </button>
  `).join('');

  $('#rep-tipos').innerHTML = S.TIPOS_PROBLEMA.map(t => `
    <button type="button" class="chip" role="radio" aria-checked="${ui.repTipo === t}" data-rep-tipo="${esc(t)}">${esc(t)}</button>
  `).join('');

  $('#rep-fotos-contagem').textContent = `${ui.repFotos.length}/3 fotos`;
  $('#rep-fotos').innerHTML = [0, 1, 2].map(i => {
    const f = ui.repFotos[i];
    if (f) {
      return `
        <div class="foto-item">
          ${f.dataUrl ? `<img src="${esc(f.dataUrl)}" alt="${esc(f.label)}">` : fotoSVG(f.variante)}
          <span class="foto-rotulo">${esc(f.label)}</span>
          <button type="button" class="foto-rem" data-rem-foto="${i}" aria-label="Remover foto ${i + 1}">×</button>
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
  const res = S.resumo(estado.ruas);
  const ordenadas = S.reclamacoesOrdenadas(estado.reclamacoes);
  const ativas = ordenadas.filter(r => r.status !== 'resolvida').length;
  $('#rec-badge').textContent = String(ativas);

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

  const recSel = ordenadas.find(r => r.id === ui.selRec) || ordenadas[0] || null;
  if (recSel) ui.selRec = recSel.id;

  const filtroMapa = ui.filtroKpi
    ? Object.fromEntries(S.ESTADOS.map(e => [e, e === ui.filtroKpi]))
    : null;
  atualizarMapa('#mapa-prefeitura', {
    selecionadaId: recSel?.ruaId || null,
    filtroEstados: filtroMapa,
  });
  aplicarZoom('prefeitura');

  $('#pref-mapa-foco').textContent = recSel
    ? `Foco: Reclamação #${recSel.numero} — ${recSel.ruaNome}`
    : 'Selecione uma reclamação ou via no mapa';

  // Painel de triagem da reclamação selecionada
  const triagem = $('#triagem');
  if (!recSel) {
    triagem.innerHTML = '<p class="vazio-lista">Nenhuma reclamação cadastrada.</p>';
  } else {
    const ruaAlvo = estado.ruas.find(r => r.id === recSel.ruaId);
    const fotos = recSel.fotos?.length
      ? recSel.fotos
      : [{ label: 'Sem foto anexada', variante: ruaAlvo?.fotoPadrao || 'pothole', dataUrl: null }];

    triagem.innerHTML = `
      <div class="d-topo">
        <div>
          <span class="suave">Reclamação #${recSel.numero} • ${tempoRelativo(recSel.criadoEm)}</span>
          <h2>${esc(recSel.ruaNome)}</h2>
        </div>
        ${badgeRec(recSel.status)}
      </div>

      <div class="badges-linha">
        ${ruaAlvo ? badgeEstado(ruaAlvo.estado) : ''}
        <span class="suave">${esc(recSel.tipoProblema)}${recSel.referencia ? ` • ${esc(recSel.referencia)}` : ''}</span>
      </div>

      <div class="evidencia-galeria">
        ${fotos.map(f => `
          <div class="evidencia-caixa">
            ${f.dataUrl ? `<img src="${esc(f.dataUrl)}" alt="${esc(f.label)}">` : fotoSVG(f.variante)}
          </div>
        `).join('')}
      </div>

      <p>${esc(recSel.descricao)}</p>
      <p class="suave">Enviado por: <strong>${esc(recSel.autor)}</strong></p>

      <div class="campo">
        <span class="rotulo-grupo">Atualizar status da reclamação</span>
        <div class="status-opcoes" role="group" aria-label="Status da reclamação">
          ${S.STATUS_RECLAMACAO.map(st => `
            <button type="button" data-upd-rec="${recSel.id}" data-status="${st}" aria-pressed="${recSel.status === st}">
              ${NOME_REC[st]}
            </button>
          `).join('')}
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
    todas: ordenadas.length,
    aberta: ordenadas.filter(r => r.status === 'aberta').length,
    analise: ordenadas.filter(r => r.status === 'analise').length,
    resolvida: ordenadas.filter(r => r.status === 'resolvida').length,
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

  const listaFiltrada = ordenadas.filter(r =>
    (ui.filtroRec === 'todas' || r.status === ui.filtroRec) &&
    (!ui.filtroKpi || estado.ruas.find(x => x.id === r.ruaId)?.estado === ui.filtroKpi),
  );
  $('#n-rec').textContent = `(${listaFiltrada.length})`;
  $('#lista-reclamacoes').innerHTML = listaFiltrada.length
    ? listaFiltrada.map(rec => `
        <li>
          <button type="button" class="item" data-sel-rec="${rec.id}" ${rec.id === ui.selRec ? 'aria-current="true"' : ''}>
            <span class="item-nome">Reclamação #${rec.numero} — ${esc(rec.ruaNome)}</span>
            ${badgeRec(rec.status)}
            <span class="item-meta">
              <span>${esc(rec.tipoProblema)}</span>
              <span>• ${tempoRelativo(rec.criadoEm)}</span>
            </span>
          </button>
        </li>
      `).join('')
    : '<li class="vazio-lista">Nenhum protocolo neste filtro.</li>';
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
          <span>Prazo previsto: <b>${esc(o.prazo)}</b></span>
        </li>
      `).join('')
    : '<li class="vazio-lista">Nenhuma obra cadastrada ainda.</li>';

  const ruaAlvo = estado.ruas.find(r => r.id === ui.selRuaObra) || estado.ruas[0];
  if (ruaAlvo) ui.selRuaObra = ruaAlvo.id;

  $('#lista-status-ruas').innerHTML = estado.ruas.map(r => `
    <li>
      <button type="button" class="item" data-sel-rua-obra="${r.id}" ${r.id === ui.selRuaObra ? 'aria-current="true"' : ''}>
        <span class="item-nome">${esc(r.nome)}</span>
        ${badgeEstado(r.estado)}
        <span class="item-meta">
          <span>Intervenção: ${NOME_OBRA[r.statusObra]}</span>
          ${r.reports ? `<span>• ${r.reports} ${r.reports === 1 ? 'reporte' : 'reportes'}</span>` : ''}
        </span>
      </button>
    </li>
  `).join('');

  $('#status-rua-alvo').textContent = ruaAlvo
    ? `Novo status para ${ruaAlvo.nome}:`
    : 'Selecione uma via';

  $('#seletor-status-obra').innerHTML = ['em_obra', 'programada', 'concluida'].map(st => `
    <button type="button" role="radio" aria-checked="${ui.statusObraSel === st}" data-status-obra-opt="${st}">
      ${NOME_OBRA[st]}
    </button>
  `).join('');

  const areaSalvar = $('#area-salvar-status');
  if (ui.confirmandoConclusao) {
    areaSalvar.innerHTML = `
      <div class="confirma" role="alert">
        <span class="confirma-txt">Concluir obra em ${esc(ruaAlvo.nome)}? A via voltará para "Boa" e os protocolos abertos serão resolvidos.</span>
        <button type="button" class="primario" data-confirmar-status>Confirmar conclusão</button>
        <button type="button" class="ghost" data-cancelar-status>Cancelar</button>
      </div>
    `;
  } else {
    areaSalvar.innerHTML = `<button type="button" class="primario" data-salvar-status style="width:100%">Salvar status</button>`;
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
    S.salvar(estado, localStorage);
    if (msgSucesso) toast(msgSucesso, true);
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
  modal.hidden = !abrir;
  if (abrir) $('#btn-fechar-sobre')?.focus();
  else $('#btn-sobre')?.focus();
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

$('#btn-marca').addEventListener('click', () => irParaTela('landing'));
$('#btn-sobre').addEventListener('click', () => abrirModalSobre(true));
$('#btn-fechar-sobre').addEventListener('click', () => abrirModalSobre(false));
$('#btn-sobre-entrar').addEventListener('click', () => { abrirModalSobre(false); irParaTela('auth'); });
$('#modal-sobre').addEventListener('click', e => { if (e.target.id === 'modal-sobre') abrirModalSobre(false); });

$('#btn-ir-auth').addEventListener('click', () => irParaTela('auth'));
$('#btn-hero-auth').addEventListener('click', () => irParaTela('auth'));
$('#btn-hero-explorar').addEventListener('click', () => irParaTela('motorista'));
$('#btn-auth-voltar').addEventListener('click', () => irParaTela('landing'));
$('#btn-sair').addEventListener('click', () => irParaTela('landing'));
$('#btn-abrir-reportar').addEventListener('click', () => irParaTela('reportar'));
$('#btn-rep-voltar').addEventListener('click', () => irParaTela('motorista'));
$('#btn-obras-voltar').addEventListener('click', () => irParaTela('prefeitura-reclamacoes'));

$('#reset').addEventListener('click', () => {
  ui.selRua = null;
  ui.filtroKpi = null;
  ui.filtroRec = 'todas';
  ui.filtrosMot = { boa: true, regular: true, ruim: true, obra: true };
  ui.busca = '';
  if ($('#busca')) $('#busca').value = '';
  aplicar(() => S.estadoInicial(), 'Demo resetada para o estado inicial.');
  ui.selRec = estado.reclamacoes[0]?.id || null;
  render();
});

// Tela 2: Auth
$('#auth-toggle-modo').addEventListener('click', () => {
  ui.authModo = ui.authModo === 'login' ? 'cadastro' : 'login';
  renderAuth();
});

$('#auth-form').addEventListener('submit', e => {
  e.preventDefault();
  const destino = ui.authRole === 'prefeitura' ? 'prefeitura-reclamacoes' : 'motorista';
  const rotulo = ui.authRole === 'prefeitura' ? 'Prefeitura' : 'Motorista / Cidadão';
  irParaTela(destino, { focarMain: true });
  toast(`Acesso ativo como ${rotulo}.`);
});

// Tela 3: Busca
$('#busca').addEventListener('input', e => {
  ui.busca = e.target.value;
  renderMotorista();
});

// Tela 4: Reportar
$('#btn-gps').addEventListener('click', () => {
  const disponiveis = estado.ruas.filter(r => r.estado !== 'obra');
  if (!disponiveis.length) {
    toast('Todas as vias estão em obra no momento.', false);
    return;
  }
  const escolhida = disponiveis[estado.reclamacoes.length % disponiveis.length];
  $('#rep-rua').value = escolhida.id;
  $('#rep-ref').value = 'Localização obtida via GPS (alt. nº 410)';
  toast(`GPS detectou: ${escolhida.nome}`);
});

$('#btn-add-foto').addEventListener('click', adicionarFotoExemplo);
$('#btn-upload-foto').addEventListener('click', () => $('#rep-file-input').click());
$('#rep-file-input').addEventListener('change', e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (ui.repFotos.length >= 3) {
    toast('Limite máximo de 3 fotos atingido.', false);
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    ui.repFotos.push({
      id: `up-${Date.now()}`,
      label: file.name.slice(0, 18),
      variante: 'pothole',
      dataUrl: typeof reader.result === 'string' ? reader.result : null,
    });
    renderReportar();
    toast('Foto anexada ao reporte.');
  };
  reader.readAsDataURL(file);
});

$('#form-reportar').addEventListener('submit', e => {
  e.preventDefault();
  const ruaId = $('#rep-rua').value;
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
    ui.selRua = ruaId;
    ui.selRec = nova?.id || ui.selRec;
    ui.filtrosMot[ui.repGravidade] = true;
    ui.motTab = 'mapa';
    ui.repFotos = [];
    $('#rep-ref').value = '';
    $('#rep-desc').value = '';
    irParaTela('motorista');
  }
});

// Tela 6: Cadastrar obra
$('#form-obra').addEventListener('submit', e => {
  e.preventDefault();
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
    $('#obra-tipo').value = '';
    $('#obra-empresa').value = '';
    $('#obra-prazo').value = '';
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

  const motTab = e.target.closest('[data-mot-tab]');
  if (motTab) {
    ui.motTab = motTab.dataset.motTab;
    renderMotorista();
    return;
  }

  const zoomBtn = e.target.closest('[data-zoom]');
  if (zoomBtn) {
    const alvo = zoomBtn.dataset.alvo;
    const ac = zoomBtn.dataset.zoom;
    ui.zoom[alvo] = ac === 'reset' ? 1 : Math.min(1.6, Math.max(0.85, +(ui.zoom[alvo] + (ac === 'in' ? 0.15 : -0.15)).toFixed(2)));
    aplicarZoom(alvo);
    return;
  }

  const filtroMot = e.target.closest('[data-filtro-mot]');
  if (filtroMot) {
    const k = filtroMot.dataset.filtroMot;
    ui.filtrosMot[k] = !ui.filtrosMot[k];
    if (ui.selRua) {
      const r = estado.ruas.find(x => x.id === ui.selRua);
      if (r && !ui.filtrosMot[r.estado]) ui.selRua = null;
    }
    renderMotorista();
    return;
  }

  const ruaSvg = e.target.closest('.rua');
  if (ruaSvg) {
    const id = ruaSvg.dataset.id;
    if (ui.tela === 'motorista') {
      ui.selRua = ui.selRua === id ? null : id;
      renderMotorista();
    } else if (ui.tela === 'prefeitura-reclamacoes') {
      const recDaRua = estado.reclamacoes.find(r => r.ruaId === id);
      if (recDaRua) {
        ui.selRec = recDaRua.id;
        renderPrefeituraReclamacoes();
      } else {
        toast('Sem reclamações abertas para esta via. Use "Obras e Status" para gerenciá-la.');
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
    renderMotorista();
    return;
  }

  const abrirRepRua = e.target.closest('[data-abrir-reportar-rua]');
  if (abrirRepRua) {
    irParaTela('reportar');
    $('#rep-rua').value = abrirRepRua.dataset.abrirReportarRua;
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
    aplicar(
      est => S.atualizarStatusReclamacao(est, id, st),
      `Reclamação atualizada para "${NOME_REC[st]}".`,
    );
    return;
  }

  const abrirObra = e.target.closest('[data-abrir-obra-rua]');
  if (abrirObra) {
    ui.selRuaObra = abrirObra.dataset.abrirObraRua;
    irParaTela('prefeitura-obras', { focarMain: true });
    $('#obra-via').value = ui.selRuaObra;
    return;
  }

  const selRuaObra = e.target.closest('[data-sel-rua-obra]');
  if (selRuaObra) {
    ui.selRuaObra = selRuaObra.dataset.selRuaObra;
    const r = estado.ruas.find(x => x.id === ui.selRuaObra);
    if (r) ui.statusObraSel = r.statusObra;
    ui.confirmandoConclusao = false;
    renderPrefeituraObras();
    return;
  }

  const stObraOpt = e.target.closest('[data-status-obra-opt]');
  if (stObraOpt) {
    ui.statusObraSel = stObraOpt.dataset.statusObraOpt;
    ui.confirmandoConclusao = false;
    renderPrefeituraObras();
    return;
  }

  if (e.target.closest('[data-salvar-status]')) {
    if (ui.statusObraSel === 'concluida') {
      ui.confirmandoConclusao = true;
      renderPrefeituraObras();
      return;
    }
    aplicar(
      est => S.atualizarStatusObraRua(est, ui.selRuaObra, ui.statusObraSel),
      `Status atualizado para "${NOME_OBRA[ui.statusObraSel]}".`,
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
    renderPrefeituraObras();
  }
});

// Acessibilidade por teclado (ruas, Esc, setas nos radiogroups)
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('rua')) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return;
  }

  if (e.key === 'Escape') {
    if (!$('#modal-sobre').hidden) { abrirModalSobre(false); return; }
    if (ui.confirmandoConclusao) { ui.confirmandoConclusao = false; renderPrefeituraObras(); return; }
    if (ui.selRua && ui.tela === 'motorista') { ui.selRua = null; renderMotorista(); return; }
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