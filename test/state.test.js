import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/state.js';

const get = (ruas, id) => ruas.find(r => r.id === id);
const com = (id, estado) => S.ruasIniciais().map(r => (r.id === id ? { ...r, estado, reports: 0 } : r));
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

test('tempoRelativo: faixas e plural', () => {
  const T = 1e9, min = 60000;
  assert.equal(S.tempoRelativo(T, T + 30000), 'agora mesmo');
  assert.equal(S.tempoRelativo(T, T - 5), 'agora mesmo');
  assert.equal(S.tempoRelativo(T, T + 5 * min), 'há 5 min');
  assert.equal(S.tempoRelativo(T, T + 120 * min), 'há 2 h');
  assert.equal(S.tempoRelativo(T, T + 24 * 60 * min), 'há 1 dia');
  assert.equal(S.tempoRelativo(T, T + 3 * 24 * 60 * min), 'há 3 dias');
});
