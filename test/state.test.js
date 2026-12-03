import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/state.js';

const rua = (est, id) => est.ruas.find(r => r.id === id);
const mem = () => {
  const m = {};
  return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } };
};

test('estadoInicial: 10 vias cobrindo os 4 estados, reclamações e obras iniciais', () => {
  const est = S.estadoInicial(1000);
  assert.equal(est.ruas.length, 10);
  assert.ok(est.ruas.every(r => S.ESTADOS.includes(r.estado)));
  assert.equal(new Set(est.ruas.map(r => r.estado)).size, 4);
  assert.ok(est.reclamacoes.length >= 3);
  assert.ok(est.obras.length >= 1);
});

test('reportarCondicao: cria protocolo, sobe condição da via e preserva imutabilidade', () => {
  const base = S.estadoInicial(1000);
  const prox = S.reportarCondicao(base, {
    ruaId: 'r5',
    gravidade: 'regular',
    tipoProblema: 'Buraco na pista',
    referencia: 'Em frente ao nº 50',
    descricao: 'Buraco na faixa esquerda',
    fotos: [{ id: 'f1', label: 'foto.jpg', variante: 'pothole', dataUrl: null }],
  }, 5000);

  assert.equal(rua(base, 'r5').estado, 'boa');
  assert.equal(rua(prox, 'r5').estado, 'regular');
  assert.equal(rua(prox, 'r5').reports, 1);
  assert.equal(prox.reclamacoes.length, base.reclamacoes.length + 1);
  assert.equal(prox.reclamacoes[0].status, 'aberta');
  assert.equal(prox.reclamacoes[0].fotos.length, 1);
});

test('reportarCondicao: nunca melhora condição e bloqueia via em obra ou gravidade inválida', () => {
  const base = S.estadoInicial(1000);
  const prox = S.reportarCondicao(base, { ruaId: 'r1', gravidade: 'regular' }, 2000);
  assert.equal(rua(prox, 'r1').estado, 'ruim');

  assert.throws(() => S.reportarCondicao(base, { ruaId: 'r4', gravidade: 'ruim' }));
  assert.throws(() => S.reportarCondicao(base, { ruaId: 'r5', gravidade: 'boa' }));
  assert.throws(() => S.reportarCondicao(base, { ruaId: 'inexistente', gravidade: 'ruim' }));
});

test('atualizarStatusReclamacao: resolver última reclamação restaura via para boa e zera reports', () => {
  const base = S.estadoInicial(1000);
  const prox = S.atualizarStatusReclamacao(base, 'rec-1', 'resolvida', 9000);
  assert.equal(prox.reclamacoes.find(r => r.id === 'rec-1').status, 'resolvida');
  assert.equal(rua(prox, 'r1').estado, 'boa');
  assert.equal(rua(prox, 'r1').reports, 0);
  assert.equal(rua(prox, 'r1').statusObra, 'concluida');

  assert.throws(() => S.atualizarStatusReclamacao(base, 'rec-1', 'invalido'));
  assert.throws(() => S.atualizarStatusReclamacao(base, 'rec-zz', 'analise'));
});

test('atualizarStatusReclamacao: mantém via pendente se houver outra reclamação ativa e decrementa reports', () => {
  let est = S.estadoInicial(1000);
  est = S.reportarCondicao(est, { ruaId: 'r1', gravidade: 'ruim', descricao: 'Outro buraco' }, 2000);
  const novaId = est.reclamacoes[0].id;
  est = S.atualizarStatusReclamacao(est, novaId, 'resolvida', 3000);

  assert.equal(rua(est, 'r1').estado, 'ruim');
  assert.equal(rua(est, 'r1').reports, 3);

  est = S.atualizarStatusReclamacao(est, 'rec-1', 'resolvida', 4000);
  assert.equal(rua(est, 'r1').estado, 'boa');
  assert.equal(rua(est, 'r1').reports, 0);
});

test('atualizarStatusReclamacao: reabrir ou colocar em análise via boa garante reports >= 1', () => {
  let est = S.estadoInicial(1000);
  est = S.atualizarStatusReclamacao(est, 'rec-1', 'resolvida', 2000);
  assert.equal(rua(est, 'r1').estado, 'boa');

  est = S.atualizarStatusReclamacao(est, 'rec-1', 'analise', 3000);
  assert.equal(rua(est, 'r1').estado, 'regular');
  assert.equal(rua(est, 'r1').reports, 1);
});

test('cadastrarObra: valida campos, marca via como Em obra e avança reclamações abertas para Em análise', () => {
  const base = S.estadoInicial(1000);
  const prox = S.cadastrarObra(base, {
    ruaId: 'r1',
    tipo: 'Tapa-buraco emergencial',
    empresa: 'Construtora ViaNorte S/A',
    prazo: '15 dias úteis',
    status: 'em_obra',
  }, 7000);

  assert.equal(rua(prox, 'r1').estado, 'obra');
  assert.equal(prox.reclamacoes.find(r => r.id === 'rec-1').status, 'analise');
  assert.equal(S.obraDaRua(prox, 'r1').empresa, 'Construtora ViaNorte S/A');

  assert.throws(() => S.cadastrarObra(base, { ruaId: 'r1', tipo: '', empresa: 'X', prazo: 'Y' }));
});

test('atualizarStatusObraRua: concluir obra muda via para boa, zera reports e resolve reclamações', () => {
  let est = S.estadoInicial(1000);
  est = S.cadastrarObra(est, {
    ruaId: 'r8',
    tipo: 'Recuperação de drenagem',
    empresa: 'InfraUrb',
    prazo: '10 dias',
    status: 'em_obra',
  }, 2000);
  est = S.atualizarStatusObraRua(est, 'r8', 'concluida', 3000);

  assert.equal(rua(est, 'r8').estado, 'boa');
  assert.equal(rua(est, 'r8').reports, 0);
  assert.equal(est.reclamacoes.find(r => r.id === 'rec-3').status, 'resolvida');
  assert.equal(S.obraDaRua(est, 'r8').status, 'concluida');
});

test('resumo, filaPrioritaria e reclamacoesOrdenadas', () => {
  const est = S.estadoInicial(1000);
  const res = S.resumo(est.ruas);
  assert.equal(res.boa + res.regular + res.ruim + res.obra, 10);

  const fila = S.filaPrioritaria(est.ruas);
  assert.ok(fila.every(r => r.estado === 'ruim' || r.estado === 'regular'));
  assert.equal(fila[0].estado, 'ruim');

  const recs = S.reclamacoesOrdenadas(est.reclamacoes);
  assert.equal(recs[0].status, 'aberta');
});

test('salvar/carregar roundtrip e fallback seguro para JSON corrompido', () => {
  const st = mem();
  assert.equal(S.carregar(st).ruas.length, 10);

  const alterado = S.reportarCondicao(S.estadoInicial(1000), { ruaId: 'r5', gravidade: 'ruim' }, 2000);
  S.salvar(alterado, st);
  assert.deepEqual(S.carregar(st), alterado);

  st.setItem(S.KEY, '{json-invalido');
  assert.equal(S.carregar(st).ruas.length, 10);

  const storageCheio = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError'); },
  };
  assert.equal(S.salvar(alterado, storageCheio), false);
});