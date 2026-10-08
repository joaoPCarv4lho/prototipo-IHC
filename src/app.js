import * as S from './state.js';

const $ = s => document.querySelector(s);
const NOME_ESTADO = { boa: 'Boa', regular: 'Regular', ruim: 'Ruim', manutencao: 'Em manutenção' };
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };

let ruas = S.carregar(localStorage);
let perfil = get('perfil') === 'prefeitura' ? 'prefeitura' : 'motorista';
let sel = null;

const hora = t => new Date(t).toLocaleString('pt-BR');
const badge = e => `<span class="badge" data-estado="${e}">${NOME_ESTADO[e]}</span>`;

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2500);
}

function acoes(r) {
  const b = (acao, txt) => `<button type="button" data-acao="${acao}">${txt}</button>`;
  if (perfil === 'motorista')
    return r.estado === 'manutencao' ? '<p>Rua em manutenção.</p>'
      : b('reportar-regular', 'Reportar: regular') + b('reportar-ruim', 'Reportar: ruim');
  if (r.estado === 'manutencao') return b('concluir', 'Concluir manutenção');
  return r.estado === 'boa' ? '' : b('iniciar', 'Iniciar manutenção');
}

function render() {
  $('#perfil').value = perfil;
  document.querySelectorAll('[data-perfil]').forEach(el => { el.hidden = el.dataset.perfil !== perfil; });
  document.querySelectorAll('.rua').forEach(el => {
    const r = ruas.find(x => x.id === el.dataset.id);
    el.dataset.estado = r.estado;
    el.classList.toggle('sel', r.id === sel);
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `${r.nome}: ${NOME_ESTADO[r.estado]}`);
  });
  const r = ruas.find(x => x.id === sel);
  $('#detalhe').innerHTML = r
    ? `<h2>${r.nome}</h2><p>${badge(r.estado)}</p><p>Reportes: ${r.reports}</p><p>Atualizado: ${hora(r.atualizadoEm)}</p>${acoes(r)}`
    : '<p>Selecione uma rua no mapa.</p>';
  const item = x => `<li><button type="button" class="item" data-sel="${x.id}">${x.nome} ${badge(x.estado)}${x.reports ? ` · ${x.reports} ${x.reports > 1 ? "reportes" : "reporte"}` : ''}</button></li>`;
  $('#lista').innerHTML = ruas.map(item).join('');
  const res = S.resumo(ruas);
  $('#resumo').innerHTML = S.ESTADOS.map(e => `<span class="stat">${badge(e)} <b>${res[e]}</b></span>`).join('');
  $('#fila').innerHTML = S.fila(ruas).map(item).join('') || '<li>Nenhuma rua pendente.</li>';
}

function aplicar(fn, msg) {
  try { ruas = fn(ruas); S.salvar(ruas, localStorage); toast(msg); } catch (e) { toast(e.message); }
  render();
}

const ACOES = {
  'reportar-regular': () => aplicar(r => S.reportar(r, sel, 'regular'), 'Problema reportado'),
  'reportar-ruim': () => aplicar(r => S.reportar(r, sel, 'ruim'), 'Problema reportado'),
  iniciar: () => aplicar(r => S.iniciarManutencao(r, sel), 'Manutenção iniciada'),
  concluir: () => aplicar(r => S.concluirManutencao(r, sel), 'Manutenção concluída'),
};

document.addEventListener('click', e => {
  const rua = e.target.closest('.rua'), s = e.target.closest('[data-sel]'), a = e.target.closest('[data-acao]');
  if (rua) sel = rua.dataset.id; else if (s) sel = s.dataset.sel;
  if (rua || s) render();
  else if (a) ACOES[a.dataset.acao]();
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('rua')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
$('#perfil').addEventListener('change', e => { perfil = e.target.value; try { localStorage.setItem('perfil', perfil); } catch {} render(); });
$('#reset').addEventListener('click', () => aplicar(() => S.ruasIniciais(), 'Demo resetada'));
window.addEventListener('storage', e => { if (e.key === S.KEY) { ruas = S.carregar(localStorage); render(); } });

render();
