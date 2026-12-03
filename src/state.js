export const ESTADOS = ['boa', 'regular', 'ruim', 'obra'];
export const STATUS_RECLAMACAO = ['aberta', 'analise', 'resolvida'];
export const STATUS_OBRA = ['programada', 'em_obra', 'concluida'];
export const TIPOS_PROBLEMA = [
  'Buraco na pista',
  'Degradação asfáltica',
  'Afundamento',
  'Bueiro danificado',
];
export const KEY = 'viaalerta-v2';

const PESO_ESTADO = { boa: 0, regular: 1, ruim: 2 };
const PESO_RECLAMACAO = { aberta: 2, analise: 1, resolvida: 0 };

const BASE_RUAS = [
  { id: 'r1', nome: 'Av. Beira Rio', estado: 'ruim', statusObra: 'programada', reports: 3, obraId: null, fotoPadrao: 'pothole', descricao: 'Buraco profundo na faixa da direita próximo à ponte, exigindo desvios bruscos.' },
  { id: 'r2', nome: 'Rua das Flores', estado: 'boa', statusObra: 'concluida', reports: 0, obraId: 'obra-2', fotoPadrao: 'paved', descricao: 'Pavimento renovado com fresagem e nova sinalização horizontal.' },
  { id: 'r3', nome: 'Rua do Comércio', estado: 'regular', statusObra: 'programada', reports: 1, obraId: null, fotoPadrao: 'wear', descricao: 'Desgaste superficial e microfissuras no corredor comercial.' },
  { id: 'r4', nome: 'Av. Brasil', estado: 'obra', statusObra: 'em_obra', reports: 0, obraId: 'obra-1', fotoPadrao: 'cracks', descricao: 'Frente de recapeamento asfáltico em execução com desvio sinalizado.' },
  { id: 'r5', nome: 'Rua XV de Novembro', estado: 'boa', statusObra: 'concluida', reports: 0, obraId: null, fotoPadrao: 'paved', descricao: 'Via em boas condições de tráfego.' },
  { id: 'r6', nome: 'Rua da Paz', estado: 'regular', statusObra: 'programada', reports: 1, obraId: null, fotoPadrao: 'wear', descricao: 'Remendos irregulares próximos ao cruzamento.' },
  { id: 'r7', nome: 'Tv. Norte', estado: 'boa', statusObra: 'concluida', reports: 0, obraId: null, fotoPadrao: 'paved', descricao: 'Pavimento estável e drenagem funcionando.' },
  { id: 'r8', nome: 'Rua do Porto', estado: 'ruim', statusObra: 'programada', reports: 3, obraId: null, fotoPadrao: 'sinkhole', descricao: 'Afundamento ao redor da boca de lobo no sentido bairro.' },
  { id: 'r9', nome: 'Rua Alta', estado: 'boa', statusObra: 'concluida', reports: 0, obraId: null, fotoPadrao: 'paved', descricao: 'Sem ocorrências abertas.' },
  { id: 'r10', nome: 'Rua Baixa', estado: 'regular', statusObra: 'programada', reports: 1, obraId: null, fotoPadrao: 'cracks', descricao: 'Trincas longitudinais em acompanhamento.' },
];

export function estadoInicial(agora = Date.now()) {
  const min = 60 * 1000;
  const ruas = BASE_RUAS.map((r, i) => ({
    ...r,
    atualizadoEm: agora - i * 4 * min,
  }));

  const obras = [
    {
      id: 'obra-1',
      ruaId: 'r4',
      via: 'Av. Brasil',
      tipo: 'Recapeamento asfáltico',
      empresa: 'PavimentaSul Engenharia Ltda',
      prazo: '25/11/2026',
      status: 'em_obra',
      criadoEm: agora - 180 * min,
      atualizadoEm: agora - 45 * min,
    },
    {
      id: 'obra-2',
      ruaId: 'r2',
      via: 'Rua das Flores',
      tipo: 'Fresagem e sinalização viária',
      empresa: 'InfraUrb Obras Públicas',
      prazo: 'Concluída em 08/11/2026',
      status: 'concluida',
      criadoEm: agora - 2400 * min,
      atualizadoEm: agora - 1200 * min,
    },
  ];

  const reclamacoes = [
    {
      id: 'rec-1',
      numero: 1,
      ruaId: 'r1',
      ruaNome: 'Av. Beira Rio',
      referencia: 'Próximo à ponte central',
      tipoProblema: 'Buraco na pista',
      gravidade: 'ruim',
      descricao: 'Buraco profundo na faixa da direita próximo à ponte, causando desvios bruscos.',
      status: 'aberta',
      autor: 'Carlos Mendes (Cidadão)',
      minha: true,
      fotos: [{ id: 'f-init-1', label: 'Buraco_01.jpg', variante: 'pothole', dataUrl: null }],
      criadoEm: agora - 42 * min,
      atualizadoEm: agora - 42 * min,
    },
    {
      id: 'rec-2',
      numero: 2,
      ruaId: 'r4',
      ruaNome: 'Av. Brasil',
      referencia: 'Corredor de ônibus, alt. nº 820',
      tipoProblema: 'Degradação asfáltica',
      gravidade: 'ruim',
      descricao: 'Trincas severas e desgaste no corredor de transporte coletivo.',
      status: 'analise',
      autor: 'Mariana Silva (Cidadã)',
      minha: true,
      fotos: [{ id: 'f-init-2', label: 'Asfalto_02.jpg', variante: 'cracks', dataUrl: null }],
      criadoEm: agora - 190 * min,
      atualizadoEm: agora - 60 * min,
    },
    {
      id: 'rec-3',
      numero: 3,
      ruaId: 'r8',
      ruaNome: 'Rua do Porto',
      referencia: 'Esquina com Rua da Paz',
      tipoProblema: 'Afundamento',
      gravidade: 'ruim',
      descricao: 'Afundamento de pista ao redor da boca de lobo no cruzamento.',
      status: 'aberta',
      autor: 'Roberto Alves (Motorista)',
      minha: false,
      fotos: [{ id: 'f-init-3', label: 'Bueiro_03.jpg', variante: 'sinkhole', dataUrl: null }],
      criadoEm: agora - 260 * min,
      atualizadoEm: agora - 260 * min,
    },
    {
      id: 'rec-4',
      numero: 4,
      ruaId: 'r3',
      ruaNome: 'Rua do Comércio',
      referencia: 'Em frente à praça',
      tipoProblema: 'Degradação asfáltica',
      gravidade: 'regular',
      descricao: 'Desgaste superficial gerando trepidação em veículos leves.',
      status: 'analise',
      autor: 'Patrícia Lima (Cidadã)',
      minha: false,
      fotos: [{ id: 'f-init-4', label: 'Desgaste_04.jpg', variante: 'wear', dataUrl: null }],
      criadoEm: agora - 400 * min,
      atualizadoEm: agora - 120 * min,
    },
  ];

  return { ruas, reclamacoes, obras };
}

function obterRua(ruas, id) {
  const rua = ruas.find(r => r.id === id);
  if (!rua) throw new Error(`Via inexistente: ${id}`);
  return rua;
}

export function reportarCondicao(estado, dados, agora = Date.now()) {
  const {
    ruaId,
    gravidade = 'ruim',
    tipoProblema = TIPOS_PROBLEMA[0],
    referencia = '',
    descricao = '',
    fotos = [],
    autor = 'Você (Cidadão)',
  } = dados || {};

  if (gravidade !== 'regular' && gravidade !== 'ruim') {
    throw new Error('Condição reportada deve ser regular ou ruim.');
  }

  const alvo = obterRua(estado.ruas, ruaId);
  if (alvo.estado === 'obra') {
    throw new Error('Esta via já está em obra e não aceita novos reportes.');
  }

  const novoEstadoVia = PESO_ESTADO[gravidade] > PESO_ESTADO[alvo.estado] ? gravidade : alvo.estado;
  const descLimpa = descricao.trim() || `${tipoProblema} reportado pelo motorista.`;
  const fotosLimpas = Array.isArray(fotos) ? fotos.slice(0, 3).map(f => ({ ...f })) : [];
  const proximoNumero = estado.reclamacoes.reduce((max, r) => Math.max(max, r.numero), 0) + 1;

  const novaReclamacao = {
    id: `rec-${agora}-${proximoNumero}`,
    numero: proximoNumero,
    ruaId: alvo.id,
    ruaNome: alvo.nome,
    referencia: referencia.trim(),
    tipoProblema,
    gravidade,
    descricao: descLimpa,
    status: 'aberta',
    autor,
    minha: true,
    fotos: fotosLimpas,
    criadoEm: agora,
    atualizadoEm: agora,
  };

  const ruas = estado.ruas.map(r => (
    r.id === alvo.id
      ? {
          ...r,
          estado: novoEstadoVia,
          statusObra: r.statusObra === 'concluida' ? 'programada' : r.statusObra,
          reports: r.reports + 1,
          descricao: descLimpa,
          fotoPadrao: fotosLimpas[0]?.variante || r.fotoPadrao,
          atualizadoEm: agora,
        }
      : r
  ));

  return {
    ruas,
    reclamacoes: [novaReclamacao, ...estado.reclamacoes],
    obras: estado.obras,
  };
}

export function atualizarStatusReclamacao(estado, reclamacaoId, novoStatus, agora = Date.now()) {
  if (!STATUS_RECLAMACAO.includes(novoStatus)) {
    throw new Error(`Status de reclamação inválido: ${novoStatus}`);
  }
  const alvo = estado.reclamacoes.find(r => r.id === reclamacaoId);
  if (!alvo) throw new Error(`Reclamação inexistente: ${reclamacaoId}`);

  const reclamacoes = estado.reclamacoes.map(r => (
    r.id === reclamacaoId ? { ...r, status: novoStatus, atualizadoEm: agora } : r
  ));

  const pendentes = reclamacoes.filter(
    r => r.ruaId === alvo.ruaId && r.status !== 'resolvida',
  );
  const outrasPendentes = pendentes.some(r => r.id !== reclamacaoId);

  let obras = estado.obras;
  const ruas = estado.ruas.map(r => {
    if (r.id !== alvo.ruaId) return r;
    if (novoStatus === 'resolvida' && !outrasPendentes) {
      obras = obras.map(o => (
        o.id === r.obraId || (o.ruaId === r.id && o.status !== 'concluida')
          ? { ...o, status: 'concluida', atualizadoEm: agora }
          : o
      ));
      return { ...r, estado: 'boa', statusObra: 'concluida', reports: 0, atualizadoEm: agora };
    }
    if (novoStatus === 'resolvida' && outrasPendentes) {
      return { ...r, reports: Math.max(pendentes.length, r.reports - 1), atualizadoEm: agora };
    }
    if (novoStatus === 'analise' && r.estado === 'boa') {
      return {
        ...r,
        estado: 'regular',
        statusObra: 'programada',
        reports: Math.max(1, r.reports),
        atualizadoEm: agora,
      };
    }
    if (novoStatus === 'aberta' && r.estado === 'boa') {
      return {
        ...r,
        estado: alvo.gravidade === 'regular' ? 'regular' : 'ruim',
        statusObra: 'programada',
        reports: Math.max(1, r.reports),
        atualizadoEm: agora,
      };
    }
    return { ...r, atualizadoEm: agora };
  });

  return { ruas, reclamacoes, obras };
}

export function cadastrarObra(estado, dados, agora = Date.now()) {
  const { ruaId, tipo = '', empresa = '', prazo = '', status = 'em_obra' } = dados || {};
  const alvo = obterRua(estado.ruas, ruaId);
  if (!STATUS_OBRA.includes(status)) throw new Error(`Status de obra inválido: ${status}`);

  const tipoLimpo = tipo.trim();
  const empresaLimpa = empresa.trim();
  const prazoLimpo = prazo.trim();
  if (!tipoLimpo || !empresaLimpa || !prazoLimpo) {
    throw new Error('Preencha tipo de obra, empresa responsável e prazo previsto.');
  }

  const novaObra = {
    id: `obra-${agora}-${estado.obras.length + 1}`,
    ruaId: alvo.id,
    via: alvo.nome,
    tipo: tipoLimpo,
    empresa: empresaLimpa,
    prazo: prazoLimpo,
    status,
    criadoEm: agora,
    atualizadoEm: agora,
  };

  const ruas = estado.ruas.map(r => {
    if (r.id !== alvo.id) return r;
    if (status === 'em_obra') {
      return { ...r, estado: 'obra', statusObra: 'em_obra', obraId: novaObra.id, atualizadoEm: agora };
    }
    if (status === 'concluida') {
      return { ...r, estado: 'boa', statusObra: 'concluida', reports: 0, obraId: novaObra.id, atualizadoEm: agora };
    }
    return {
      ...r,
      estado: r.estado === 'boa' ? 'regular' : r.estado,
      statusObra: 'programada',
      obraId: novaObra.id,
      atualizadoEm: agora,
    };
  });

  const reclamacoes = estado.reclamacoes.map(rec => {
    if (rec.ruaId !== alvo.id) return rec;
    if (status === 'em_obra' && rec.status === 'aberta') {
      return { ...rec, status: 'analise', atualizadoEm: agora };
    }
    if (status === 'concluida' && rec.status !== 'resolvida') {
      return { ...rec, status: 'resolvida', atualizadoEm: agora };
    }
    return rec;
  });

  return {
    ruas,
    reclamacoes,
    obras: [novaObra, ...estado.obras],
  };
}

export function atualizarStatusObraRua(estado, ruaId, novoStatusObra, agora = Date.now()) {
  if (!STATUS_OBRA.includes(novoStatusObra)) {
    throw new Error(`Status de intervenção inválido: ${novoStatusObra}`);
  }
  const alvo = obterRua(estado.ruas, ruaId);

  const ruas = estado.ruas.map(r => {
    if (r.id !== alvo.id) return r;
    if (novoStatusObra === 'em_obra') {
      return { ...r, estado: 'obra', statusObra: 'em_obra', atualizadoEm: agora };
    }
    if (novoStatusObra === 'concluida') {
      return { ...r, estado: 'boa', statusObra: 'concluida', reports: 0, atualizadoEm: agora };
    }
    return {
      ...r,
      estado: r.estado === 'obra' || r.estado === 'boa' ? 'regular' : r.estado,
      statusObra: 'programada',
      atualizadoEm: agora,
    };
  });

  const obras = estado.obras.map(o => (
    o.id === alvo.obraId || (o.ruaId === alvo.id && o.status !== 'concluida')
      ? { ...o, status: novoStatusObra, atualizadoEm: agora }
      : o
  ));

  const reclamacoes = estado.reclamacoes.map(rec => {
    if (rec.ruaId !== alvo.id) return rec;
    if (novoStatusObra === 'em_obra' && rec.status === 'aberta') {
      return { ...rec, status: 'analise', atualizadoEm: agora };
    }
    if (novoStatusObra === 'concluida' && rec.status !== 'resolvida') {
      return { ...rec, status: 'resolvida', atualizadoEm: agora };
    }
    return rec;
  });

  return { ruas, reclamacoes, obras };
}

export const resumo = ruas =>
  ruas.reduce((acc, r) => ({ ...acc, [r.estado]: acc[r.estado] + 1 }), { boa: 0, regular: 0, ruim: 0, obra: 0 });

export const filaPrioritaria = ruas =>
  ruas
    .filter(r => r.estado === 'regular' || r.estado === 'ruim')
    .sort((a, b) => PESO_ESTADO[b.estado] - PESO_ESTADO[a.estado] || b.reports - a.reports);

export const reclamacoesOrdenadas = reclamacoes =>
  [...reclamacoes].sort((a, b) => PESO_RECLAMACAO[b.status] - PESO_RECLAMACAO[a.status] || b.criadoEm - a.criadoEm);

export const obraDaRua = (estado, ruaId) => {
  const rua = estado.ruas.find(r => r.id === ruaId);
  if (!rua) return null;
  if (rua.obraId) {
    const direta = estado.obras.find(o => o.id === rua.obraId);
    if (direta) return direta;
  }
  return estado.obras.find(o => o.ruaId === ruaId) || null;
};

export function carregar(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEY));
    if (
      v &&
      Array.isArray(v.ruas) && v.ruas.length === 10 &&
      v.ruas.every(r => r && typeof r.id === 'string' && ESTADOS.includes(r.estado)) &&
      Array.isArray(v.reclamacoes) &&
      Array.isArray(v.obras)
    ) {
      return v;
    }
  } catch { /* fallback para estado inicial */ }
  return estadoInicial();
}

export const salvar = (estado, storage) => {
  try {
    storage.setItem(KEY, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
};