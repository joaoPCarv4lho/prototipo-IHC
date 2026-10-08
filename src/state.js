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

export function tempoRelativo(ts, agora = Date.now()) {
  const m = Math.floor(Math.max(0, agora - ts) / 60000);
  if (m < 1) return 'agora mesmo';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'há 1 dia' : `há ${d} dias`;
}
