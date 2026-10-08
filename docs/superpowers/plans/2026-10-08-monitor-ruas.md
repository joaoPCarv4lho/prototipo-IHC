# Monitor de Ruas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Protótipo funcional de app para monitorar estado das ruas (perfis Motorista e Prefeitura).

**Architecture:** Site estático vanilla ES modules. `src/state.js` = lógica pura (testável em Node). `src/app.js` = DOM. Persistência/sync em `localStorage` + evento `storage` entre abas.

**Tech Stack:** HTML, CSS, JS (ES modules), `node --test`, `agent-browser` (e2e).

**Spec:** `docs/superpowers/specs/2026-10-08-monitor-ruas-design.md`

## Global Constraints

- Sem dependências npm nem build. Sem CDN.
- UI em pt-BR. Estados: `boa`, `regular`, `ruim`, `manutencao`.
- Estado nunca só por cor: sempre texto/rótulo também.
- `package.json` com `"type": "module"` e script `"test": "node --test test/"`.
- Servir com `npx --yes serve -l 5173 .` (ou `python -m http.server 5173`).

## Contrato compartilhado (Tasks 2 e 3 dependem)

IDs no HTML: `#perfil` (select, values `motorista`|`prefeitura`), `#reset` (button), `#mapa` (svg), `#detalhe` (section), `#lista` (ul, só motorista), `#resumo` (div) e `#fila` (ol) (só prefeitura), `#toast` (div role=status).
Seções por perfil têm `data-perfil="motorista"` ou `data-perfil="prefeitura"`; o JS usa o atributo `hidden`.
Ruas no SVG: `<line class="rua" data-id="r1..r10">`; JS põe `data-estado` em cada uma e `.sel` na selecionada.
Botões de ação criados pelo JS: `<button data-acao="reportar-regular|reportar-ruim|iniciar|concluir">`.
CSS por estado: `[data-estado="boa"]` verde `#2e9e4f`, `regular` amarelo `#e0a800`, `ruim` vermelho `#d93025`, `manutencao` azul `#1a73e8`.

---

### Task 1: Lógica de estado (`src/state.js`)

**Files:**
- Create: `package.json`, `src/state.js`, `test/state.test.js`

**Interfaces:**
- Produces (exports de `src/state.js`):
  - `ESTADOS: string[]`, `KEY = 'ruas-v1'`
  - `ruasIniciais(agora?: number): Rua[]` — 10 ruas `r1..r10`; `Rua = {id, nome, estado, reports, atualizadoEm}`
  - `reportar(ruas, id, estado, agora?): Rua[]` — novo array; `estado` ∈ regular|ruim; throw se rua em manutencao ou estado inválido; reports+1; estado = pior entre atual e reportado
  - `iniciarManutencao(ruas, id, agora?)` — só de regular|ruim → manutencao; senão throw
  - `concluirManutencao(ruas, id, agora?)` — só de manutencao → boa, reports=0; senão throw
  - `resumo(ruas): {boa,regular,ruim,manutencao}`
  - `fila(ruas): Rua[]` — só regular|ruim; ruim antes de regular, depois mais reports primeiro
  - `carregar(storage): Rua[]` (JSON inválido/ausente → `ruasIniciais()`), `salvar(ruas, storage): void`

- [ ] **Step 1: Criar `package.json`**

```json
{ "name": "monitor-ruas", "private": true, "type": "module", "scripts": { "test": "node --test test/" } }
```

- [ ] **Step 2: Escrever teste que falha** — `test/state.test.js`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/state.js';

const get = (ruas, id) => ruas.find(r => r.id === id);
const com = (id, estado) => S.ruasIniciais().map(r => (r.id === id ? { ...r, estado } : r));
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('ruasIniciais: 10 ruas, estados válidos', () => {
  const r = S.ruasIniciais();
  assert.equal(r.length, 10);
  assert.ok(r.every(x => S.ESTADOS.includes(x.estado)));
  assert.ok(new Set(r.map(x => x.estado)).size === 4, 'demo cobre os 4 estados');
});

test('reportar: sobe estado e conta report', () => {
  const r = S.reportar(com('r1', 'boa'), 'r1', 'regular', 5);
  assert.equal(get(r, 'r1').estado, 'regular');
  assert.equal(get(r, 'r1').reports, 1);
  assert.equal(get(r, 'r1').atualizadoEm, 5);
});

test('reportar: nunca melhora estado', () => {
  const r = S.reportar(com('r1', 'ruim'), 'r1', 'regular');
  assert.equal(get(r, 'r1').estado, 'ruim');
});

test('reportar: não muta entrada; rejeita manutencao e estado inválido', () => {
  const base = com('r1', 'boa');
  S.reportar(base, 'r1', 'ruim');
  assert.equal(get(base, 'r1').estado, 'boa');
  assert.throws(() => S.reportar(com('r1', 'manutencao'), 'r1', 'ruim'));
  assert.throws(() => S.reportar(base, 'r1', 'boa'));
  assert.throws(() => S.reportar(base, 'zz', 'ruim'));
});

test('ciclo de manutenção', () => {
  let r = S.reportar(com('r2', 'boa'), 'r2', 'ruim');
  r = S.iniciarManutencao(r, 'r2');
  assert.equal(get(r, 'r2').estado, 'manutencao');
  r = S.concluirManutencao(r, 'r2', 9);
  assert.equal(get(r, 'r2').estado, 'boa');
  assert.equal(get(r, 'r2').reports, 0);
  assert.equal(get(r, 'r2').atualizadoEm, 9);
});

test('transições inválidas lançam', () => {
  assert.throws(() => S.iniciarManutencao(com('r3', 'boa'), 'r3'));
  assert.throws(() => S.iniciarManutencao(com('r3', 'manutencao'), 'r3'));
  assert.throws(() => S.concluirManutencao(com('r3', 'ruim'), 'r3'));
});

test('resumo soma 10', () => {
  const s = S.resumo(S.ruasIniciais());
  assert.equal(s.boa + s.regular + s.ruim + s.manutencao, 10);
});

test('fila: ruim primeiro, depois reports desc, sem boa/manutencao', () => {
  const r = [
    { id: 'a', nome: 'A', estado: 'regular', reports: 9, atualizadoEm: 0 },
    { id: 'b', nome: 'B', estado: 'ruim', reports: 1, atualizadoEm: 0 },
    { id: 'c', nome: 'C', estado: 'ruim', reports: 4, atualizadoEm: 0 },
    { id: 'd', nome: 'D', estado: 'boa', reports: 0, atualizadoEm: 0 },
    { id: 'e', nome: 'E', estado: 'manutencao', reports: 2, atualizadoEm: 0 },
  ];
  assert.deepEqual(S.fila(r).map(x => x.id), ['c', 'b', 'a']);
});

test('salvar/carregar roundtrip e fallback', () => {
  const st = mem();
  assert.equal(S.carregar(st).length, 10);
  const r = S.reportar(S.ruasIniciais(), 'r1', 'ruim', 1);
  S.salvar(r, st);
  assert.deepEqual(S.carregar(st), r);
  st.setItem(S.KEY, '{lixo');
  assert.equal(S.carregar(st).length, 10);
});
```

- [ ] **Step 3:** Rodar `npm test` → FAIL (módulo não existe).

- [ ] **Step 4: Implementar `src/state.js`**

```js
export const ESTADOS = ['boa', 'regular', 'ruim', 'manutencao'];
export const KEY = 'ruas-v1';
const PESO = { boa: 0, regular: 1, ruim: 2 };

const NOMES = ['Av. Central', 'Rua das Flores', 'Rua do Comércio', 'Av. Brasil', 'Rua XV de Novembro',
  'Rua da Paz', 'Travessa Norte', 'Rua do Porto', 'Rua Alta', 'Rua Baixa'];
const INICIAL = ['ruim', 'boa', 'regular', 'manutencao', 'boa', 'regular', 'boa', 'ruim', 'boa', 'regular'];

export function ruasIniciais(agora = Date.now()) {
  return NOMES.map((nome, i) => ({
    id: `r${i + 1}`, nome, estado: INICIAL[i],
    reports: INICIAL[i] === 'ruim' ? 3 : INICIAL[i] === 'regular' ? 1 : 0,
    atualizadoEm: agora,
  }));
}

function mudar(ruas, id, fn) {
  const rua = ruas.find(r => r.id === id);
  if (!rua) throw new Error(`Rua inexistente: ${id}`);
  return ruas.map(r => (r.id === id ? fn(r) : r));
}

export function reportar(ruas, id, estado, agora = Date.now()) {
  if (estado !== 'regular' && estado !== 'ruim') throw new Error('Reporte só aceita regular ou ruim');
  return mudar(ruas, id, r => {
    if (r.estado === 'manutencao') throw new Error('Rua já está em manutenção');
    return { ...r, estado: PESO[estado] > PESO[r.estado] ? estado : r.estado, reports: r.reports + 1, atualizadoEm: agora };
  });
}

export function iniciarManutencao(ruas, id, agora = Date.now()) {
  return mudar(ruas, id, r => {
    if (r.estado !== 'regular' && r.estado !== 'ruim') throw new Error('Só ruas regular/ruim entram em manutenção');
    return { ...r, estado: 'manutencao', atualizadoEm: agora };
  });
}

export function concluirManutencao(ruas, id, agora = Date.now()) {
  return mudar(ruas, id, r => {
    if (r.estado !== 'manutencao') throw new Error('Rua não está em manutenção');
    return { ...r, estado: 'boa', reports: 0, atualizadoEm: agora };
  });
}

export const resumo = ruas =>
  ruas.reduce((a, r) => ({ ...a, [r.estado]: a[r.estado] + 1 }), { boa: 0, regular: 0, ruim: 0, manutencao: 0 });

export const fila = ruas =>
  ruas.filter(r => r.estado === 'regular' || r.estado === 'ruim')
    .sort((a, b) => PESO[b.estado] - PESO[a.estado] || b.reports - a.reports);

export function carregar(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEY));
    if (Array.isArray(v) && v.length === 10) return v;
  } catch { /* cai no padrão */ }
  return ruasIniciais();
}

export const salvar = (ruas, storage) => storage.setItem(KEY, JSON.stringify(ruas));
```

- [ ] **Step 5:** `npm test` → todos PASS.
- [ ] **Step 6:** `git add -A && git commit -m "feat: lógica de estado das ruas"`

---

### Task 2: Shell HTML + CSS (`index.html`, `style.css`) — paralelo à Task 1

**Files:**
- Create: `index.html`, `style.css`

**Interfaces:**
- Produces: DOM/IDs do "Contrato compartilhado". Carrega `<script type="module" src="src/app.js">`.

- [ ] **Step 1: `index.html`** — escrever exatamente:

```html
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Monitor de Ruas</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>Monitor de Ruas</h1>
    <label>Perfil
      <select id="perfil">
        <option value="motorista">Motorista</option>
        <option value="prefeitura">Prefeitura</option>
      </select>
    </label>
    <button id="reset" type="button">Resetar demo</button>
  </header>
  <main>
    <section class="mapa-wrap" aria-label="Mapa de ruas">
      <svg id="mapa" viewBox="0 0 400 300" role="img" aria-label="Mapa esquemático da cidade">
        <line class="rua" data-id="r1" x1="20" y1="150" x2="380" y2="150"><title>Av. Central</title></line>
        <line class="rua" data-id="r2" x1="100" y1="20" x2="100" y2="280"><title>Rua das Flores</title></line>
        <line class="rua" data-id="r3" x1="200" y1="20" x2="200" y2="280"><title>Rua do Comércio</title></line>
        <line class="rua" data-id="r4" x1="300" y1="20" x2="300" y2="280"><title>Av. Brasil</title></line>
        <line class="rua" data-id="r5" x1="20" y1="60" x2="380" y2="60"><title>Rua XV de Novembro</title></line>
        <line class="rua" data-id="r6" x1="20" y1="240" x2="380" y2="240"><title>Rua da Paz</title></line>
        <line class="rua" data-id="r7" x1="150" y1="60" x2="150" y2="150"><title>Travessa Norte</title></line>
        <line class="rua" data-id="r8" x1="350" y1="150" x2="350" y2="240"><title>Rua do Porto</title></line>
        <line class="rua" data-id="r9" x1="100" y1="105" x2="300" y2="105"><title>Rua Alta</title></line>
        <line class="rua" data-id="r10" x1="100" y1="195" x2="300" y2="195"><title>Rua Baixa</title></line>
      </svg>
      <ul class="legenda" aria-label="Legenda">
        <li data-estado="boa">Boa</li><li data-estado="regular">Regular</li>
        <li data-estado="ruim">Ruim</li><li data-estado="manutencao">Em manutenção</li>
      </ul>
    </section>
    <aside>
      <section id="detalhe" aria-live="polite"><p>Selecione uma rua no mapa.</p></section>
      <section data-perfil="prefeitura" hidden>
        <h2>Resumo</h2><div id="resumo"></div>
        <h2>Fila de manutenção</h2><ol id="fila"></ol>
      </section>
      <section data-perfil="motorista">
        <h2>Ruas</h2><ul id="lista"></ul>
      </section>
    </aside>
  </main>
  <div id="toast" role="status"></div>
  <script type="module" src="src/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: `style.css`** — requisitos: mobile-first (coluna única; `main` em 2 colunas `1fr 340px` a partir de 800px); `.rua` com `stroke-width:14; stroke-linecap:round; cursor:pointer; fill:none` e `stroke` por `[data-estado]` (cores do contrato; manutenção com `stroke-dasharray:10 6`); `.rua.sel` com `filter: drop-shadow(0 0 3px #000)` e `stroke-width:18`; `.rua:focus-visible` outline visível; legenda `li` com `::before` bloco colorido + texto; botões ≥44px de altura; `#toast` fixo no rodapé, `opacity:0` salvo classe `.on`; `[hidden]{display:none!important}`; fundo do SVG `#eef1f4`; foco visível em botões/selects. Badge de estado: classe `.badge[data-estado]` fundo da cor + texto branco (amarelo com texto preto).

- [ ] **Step 3:** Abrir `python -m http.server 5173` e checar que HTML carrega sem erro de sintaxe (app.js ainda inexistente → 404 esperado até Task 3).
- [ ] **Step 4:** `git add index.html style.css && git commit -m "feat: shell html/css"`

---

### Task 3: Controlador (`src/app.js`) — depende das Tasks 1 e 2

**Files:**
- Create: `src/app.js`

**Interfaces:**
- Consumes: exports de `src/state.js` (Task 1), IDs/atributos do contrato (Task 2).

- [ ] **Step 1: Implementar `src/app.js`**

```js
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
  const item = x => `<li><button type="button" class="item" data-sel="${x.id}">${x.nome} ${badge(x.estado)}${x.reports ? ` · ${x.reports} reportes` : ''}</button></li>`;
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
  if (rua || s) { sel = (rua || s.dataset).dataset ? rua.dataset.id : s.dataset.sel; render(); }
  else if (a) ACOES[a.dataset.acao]();
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('rua')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
$('#perfil').addEventListener('change', e => { perfil = e.target.value; try { localStorage.setItem('perfil', perfil); } catch {} render(); });
$('#reset').addEventListener('click', () => aplicar(() => S.ruasIniciais(), 'Demo resetada'));
window.addEventListener('storage', e => { if (e.key === S.KEY) { ruas = S.carregar(localStorage); render(); } });

render();
```

> Nota ao implementador: a linha do handler de clique com `(rua || s.dataset).dataset ? ...` é confusa — substitua por `if (rua) sel = rua.dataset.id; else if (s) sel = s.dataset.sel; if (rua || s) render();` antes de rodar.

- [ ] **Step 2:** Servir (`python -m http.server 5173`), abrir no agent-browser, conferir sem erros de console, mapa colorido, clique seleciona.
- [ ] **Step 3:** `git add src/app.js && git commit -m "feat: controlador da interface"`

---

### Task 4: E2E com agent-browser + README

**Files:**
- Create: `test/e2e.md` (roteiro + resultado), `README.md` (como rodar)

- [ ] **Step 1:** Subir servidor em background (`python -m http.server 5173`). Rodar `npx --no-install agent-browser --help` para ver comandos (open, snapshot, click, fill/select, eval, screenshot, console, set viewport — conferir nomes reais).
- [ ] **Step 2:** Verificar, com evidência (snapshot/eval/screenshot em `test/screenshots/`):
  1. Motorista: carrega, 10 ruas na lista, `#resumo` oculto, sem erros de console.
  2. Motorista seleciona "Rua das Flores" (boa) → "Reportar: ruim" → estado ruim, reportes 1, toast.
  3. Motorista seleciona "Av. Brasil" (manutenção) → sem botões de reporte.
  4. Troca p/ Prefeitura: resumo visível, fila com ruim primeiro; seleciona Rua das Flores → "Iniciar manutenção" → manutenção → "Concluir manutenção" → boa e sai da fila.
  5. Sync: duas abas na mesma origem; ação na aba A reflete na aba B sem reload (se agent-browser não suportar 2 abas, simular via `eval` disparando `localStorage.setItem` em outra aba/contexto e documentar a limitação).
  6. Mobile 375x667: sem scroll horizontal, mapa e painel visíveis.
  7. Reset demo restaura estado inicial.
- [ ] **Step 3:** Corrigir qualquer falha encontrada (systematic-debugging), re-testar. Registrar resultados em `test/e2e.md`.
- [ ] **Step 4:** `README.md` curto: rodar (`npx serve`), testes (`npm test`), perfis, limitações (sem backend; sync só entre abas do mesmo navegador).
- [ ] **Step 5:** Rodar `npm test` final; `git add -A && git commit -m "test: e2e + readme"`.

---

## Paralelismo

Tasks 1 e 2 são independentes (arquivos disjuntos) → despachar em paralelo. Task 3 após ambas. Task 4 após 3.

## Self-review

Cobertura da spec: perfis, mapa SVG, estados, regras motorista/prefeitura, fila, resumo, sync, reset, mobile, a11y (texto+cor, aria, teclado) → Tasks 1-4. Nomes consistentes (`reportar/iniciarManutencao/concluirManutencao/resumo/fila/carregar/salvar/KEY`). Sem placeholders, exceto o CSS descrito por requisitos.
