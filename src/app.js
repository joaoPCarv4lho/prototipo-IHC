import * as S from './state.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NOME_ESTADO = { boa: 'Boa', regular: 'Regular', ruim: 'Ruim', manutencao: 'Em manutenção' };
const ICONE = { boa: 'i-boa', regular: 'i-regular', ruim: 'i-ruim', manutencao: 'i-manut' };
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const ico = id => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
const norm = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let ruas = S.carregar(localStorage);
let perfil = get('perfil') === 'prefeitura' ? 'prefeitura' : 'motorista';
let sel = null, filtro = null, busca = '', confirmando = null;

const badge = e => `<span class="badge" data-estado="${e}">${ico(ICONE[e])}${NOME_ESTADO[e]}</span>`;
const tempo = r => `<time data-ts="${r.atualizadoEm}" datetime="${new Date(r.atualizadoEm).toISOString()}" title="${new Date(r.atualizadoEm).toLocaleString('pt-BR')}">${S.tempoRelativo(r.atualizadoEm)}</time>`;
const reportes = r => plural(r.reports, 'reporte', 'reportes');

function toast(msg, ok = true) {
  const t = $('#toast');
  t.innerHTML = `<span class="t-ico" data-ok="${ok}">${ico(ok ? 'i-boa' : 'i-ruim')}</span><span>${msg}</span>`;
  t.classList.add('on');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3000);
}

const btn = (acao, id, txt, cls = '') =>
  `<button type="button" class="${cls}" data-acao="${acao}" data-id="${id}" data-foco="${acao}:${id}">${txt}</button>`;

function blocoConcluir(id, cls) {
  return confirmando === id
    ? `<span class="confirma"><span class="confirma-txt">Concluir manutenção?</span>${btn('confirmar', id, 'Confirmar', 'primario ' + cls)}${btn('cancelar', id, 'Cancelar', 'ghost ' + cls)}</span>`
    : btn('concluir', id, 'Concluir manutenção', 'primario ' + cls);
}

function acoes(r) {
  if (perfil === 'motorista')
    return r.estado === 'manutencao'
      ? '<p class="aviso">Esta rua está em manutenção. Reportes ficam indisponíveis até a conclusão.</p>'
      : `<div class="acoes">${btn('reportar-ruim', r.id, 'Reportar como ruim', 'primario')}${btn('reportar-regular', r.id, 'Reportar como regular', 'ghost')}</div>`;
  if (r.estado === 'manutencao') return `<div class="acoes">${blocoConcluir(r.id, '')}</div>`;
  return r.estado === 'boa'
    ? '<p class="aviso">Rua em boas condições. Nada a fazer por aqui.</p>'
    : `<div class="acoes">${btn('iniciar', r.id, 'Iniciar manutenção', 'primario')}</div>`;
}

const PRIO = { ruim: ['alta', 3], regular: ['média', 2] };
const prio = e => `<span class="prio" data-nivel="${PRIO[e][0]}"><span class="barras" aria-hidden="true"><i></i><i></i><i></i></span>Prioridade ${PRIO[e][0]}</span>`;

const item = x => `<li><button type="button" class="item" data-sel="${x.id}" data-foco="sel:${x.id}"${x.id === sel ? ' aria-current="true"' : ''}>
  <span class="item-nome">${x.nome}</span>${badge(x.estado)}<span class="item-meta">${x.reports ? reportes(x) : ''}</span></button></li>`;

function renderDetalhe() {
  const r = ruas.find(x => x.id === sel), d = $('#detalhe');
  d.classList.toggle('vazio', !r);
  d.innerHTML = r
    ? `<div class="d-topo"><h2>${r.nome}</h2><button type="button" class="fechar" data-acao="fechar" data-foco="fechar" aria-label="Fechar detalhe">${ico('i-ruim')}</button></div>
       <p class="d-estado">${badge(r.estado)}</p>
       <dl class="d-dados"><div><dt>Reportes</dt><dd>${reportes(r)}</dd></div><div><dt>Atualizado</dt><dd>${tempo(r)}</dd></div></dl>
       ${acoes(r)}`
    : `<div class="d-vazio">${ico('i-toque')}<p><b>Nenhuma rua selecionada</b></p><p>Toque em uma rua no mapa ou na lista para ver o estado e agir.</p></div>`;
}

function renderMotorista() {
  const q = norm(busca.trim());
  const n = e => ruas.filter(r => !e || r.estado === e).length;
  $('#chips').innerHTML = [null, ...S.ESTADOS].map(e =>
    `<button type="button" class="chip" data-filtro="${e ?? ''}" data-foco="chip:${e}" aria-pressed="${filtro === e}">${e ? ico(ICONE[e]) : ''}${e ? NOME_ESTADO[e] : 'Todas'} <b>${n(e)}</b></button>`).join('');
  const l = ruas.filter(r => (!filtro || r.estado === filtro) && norm(r.nome).includes(q));
  $('#contagem').textContent = `(${plural(l.length, 'rua', 'ruas')})`;
  $('#lista').innerHTML = l.map(item).join('') || '<li class="vazio-lista">Nenhuma rua encontrada. Ajuste a busca ou o filtro.</li>';
}

function renderPrefeitura() {
  const res = S.resumo(ruas), tot = ruas.length;
  $('#resumo').innerHTML = S.ESTADOS.map(e =>
    `<button type="button" class="kpi" data-estado="${e}" data-filtro="${e}" data-foco="kpi:${e}" aria-pressed="${filtro === e}">
      <span class="kpi-topo">${ico(ICONE[e])}${NOME_ESTADO[e]}</span>
      <span class="kpi-n">${res[e]}</span><span class="kpi-p">${Math.round(res[e] / tot * 100)}% das ruas</span></button>`).join('');
  const f = S.fila(ruas);
  $('#n-fila').textContent = `(${f.length})`;
  $('#fila').innerHTML = f.map((x, i) => `<li class="linha" data-prio="${PRIO[x.estado][0]}">
      <span class="pos" aria-hidden="true">${i + 1}</span>
      <button type="button" class="item" data-sel="${x.id}" data-foco="sel:${x.id}"${x.id === sel ? ' aria-current="true"' : ''}>
        <span class="item-nome">${x.nome}</span>${badge(x.estado)}
        <span class="item-meta">${prio(x.estado)}<span>${reportes(x)}</span></span></button>
      ${btn('iniciar', x.id, 'Iniciar manutenção', 'primario peq')}</li>`).join('')
    || '<li class="vazio-lista">Nenhuma rua pendente. Tudo em dia.</li>';
  const m = ruas.filter(x => x.estado === 'manutencao');
  $('#n-manut').textContent = `(${m.length})`;
  $('#manutencao').innerHTML = m.map(x => `<li class="linha sem-pos">
      <button type="button" class="item" data-sel="${x.id}" data-foco="sel:${x.id}"${x.id === sel ? ' aria-current="true"' : ''}>
        <span class="item-nome">${x.nome}</span>${badge(x.estado)}<span class="item-meta">Atualizado ${tempo(x)}</span></button>
      ${blocoConcluir(x.id, 'peq')}</li>`).join('') || '<li class="vazio-lista">Nenhuma rua em manutenção.</li>';
}

function render(foco) {
  const k = foco ?? document.activeElement?.dataset?.foco;
  $$('#perfil [role=radio]').forEach(b => {
    const on = b.dataset.valor === perfil;
    b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1;
  });
  $$('[data-perfil]').forEach(el => { el.hidden = el.dataset.perfil !== perfil; });
  $$('.rua').forEach(el => {
    const r = ruas.find(x => x.id === el.dataset.id);
    el.dataset.estado = r.estado;
    el.classList.toggle('sel', r.id === sel);
    el.classList.toggle('dim', !!filtro && r.estado !== filtro);
    el.setAttribute('aria-label', `${r.nome}: ${NOME_ESTADO[r.estado]}`);
    el.setAttribute('aria-pressed', r.id === sel);
  });
  $$('.legenda [data-filtro]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === filtro));
  document.body.classList.toggle('com-sel', !!sel);
  renderDetalhe(); renderMotorista(); renderPrefeitura();
  if (k) $(`[data-foco="${k}"]`)?.focus({ preventScroll: true });
}

function selecionar(id, foco) {
  sel = id; confirmando = null;
  const g = $(`.rua[data-id="${id}"]`);
  if (g) { const tinha = document.activeElement === g; $('#ruas').appendChild(g); if (tinha) g.focus({ preventScroll: true }); }
  render(foco);
}

function aplicar(fn, msg, foco) {
  try { ruas = fn(ruas); S.salvar(ruas, localStorage); confirmando = null; toast(msg); } catch (e) { toast(e.message, false); }
  render(foco);
}
const nome = id => ruas.find(r => r.id === id).nome;

const ACOES = {
  'reportar-regular': id => aplicar(r => S.reportar(r, id, 'regular'), `Problema reportado: ${nome(id)} (regular)`),
  'reportar-ruim': id => aplicar(r => S.reportar(r, id, 'ruim'), `Problema reportado: ${nome(id)} (ruim)`),
  iniciar: id => aplicar(r => S.iniciarManutencao(r, id), `Manutenção iniciada: ${nome(id)}`, ''),
  concluir: id => { confirmando = id; render(`confirmar:${id}`); },
  cancelar: id => { confirmando = null; render(`concluir:${id}`); },
  confirmar: id => aplicar(r => S.concluirManutencao(r, id), `Manutenção concluída: ${nome(id)}`, ''),
  fechar: () => { const id = sel; sel = null; confirmando = null; render(''); $(`.rua[data-id="${id}"]`)?.focus({ preventScroll: true }); },
};

function setFiltro(v) { filtro = filtro === v || !v ? null : v; render(); }

document.addEventListener('click', e => {
  const rua = e.target.closest('.rua'), s = e.target.closest('[data-sel]'), a = e.target.closest('[data-acao]'), f = e.target.closest('[data-filtro]');
  if (rua) selecionar(rua.dataset.id);
  else if (s) selecionar(s.dataset.sel);
  else if (a) ACOES[a.dataset.acao](a.dataset.id);
  else if (f) setFiltro(f.dataset.filtro);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('rua')) { e.preventDefault(); selecionar(e.target.dataset.id); }
  else if (e.key === 'Escape' && sel) ACOES.fechar();
});

function setPerfil(v, foco) {
  perfil = v; confirmando = null;
  try { localStorage.setItem('perfil', perfil); } catch { /* sem persistência */ }
  render('');
  if (foco) $(`#perfil [data-valor="${v}"]`).focus();
}
$('#perfil').addEventListener('click', e => { const b = e.target.closest('[role=radio]'); if (b) setPerfil(b.dataset.valor); });
$('#perfil').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const v = $$('#perfil [role=radio]').map(b => b.dataset.valor);
  setPerfil(v[(v.indexOf(perfil) + d + v.length) % v.length], true);
});
$('#busca').addEventListener('input', e => { busca = e.target.value; render(); });
$('#reset').addEventListener('click', () => { sel = null; aplicar(() => S.ruasIniciais(), 'Demo resetada', ''); });
window.addEventListener('storage', e => { if (e.key === S.KEY) { ruas = S.carregar(localStorage); confirmando = null; render(); } });

// Estrutura do mapa: quarteirões e as 3 camadas de cada rua (contorno, traço, área de clique larga)
const X = [[8, 89], [111, 189], [211, 289], [311, 392]], Y = [[16, 49], [71, 139], [161, 229], [251, 294]];
$('#quarteiroes').innerHTML = Y.flatMap(([y1, y2]) => X.map(([x1, x2]) =>
  `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="5"/>`)).join('');
$$('.rua').forEach(g => {
  const d = g.dataset.d;
  g.setAttribute('role', 'button'); g.tabIndex = 0;
  g.innerHTML = `<path class="anel" d="${d}"/><path class="via" d="${d}"/><path class="hit" d="${d}"/>`;
});

render();
setInterval(() => $$('time[data-ts]').forEach(t => { t.textContent = S.tempoRelativo(+t.dataset.ts); }), 30000);
