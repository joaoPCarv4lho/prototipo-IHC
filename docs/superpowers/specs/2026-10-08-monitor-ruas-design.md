# Monitor de Ruas — Design

## Objetivo
Protótipo funcional (frontend only) para monitorar estado das ruas. Dois perfis: **Motorista** (consulta, reporta problema) e **Prefeitura** (acompanha, inicia/conclui manutenção).

## Decisões (dúvidas resolvidas)
- Stack: HTML + CSS + JS vanilla (ES modules), sem build, sem dependências. Abre via servidor estático (`npx serve` / `python -m http.server`).
- Mapa: SVG desenhado à mão com 10 ruas fictícias (offline, determinístico, testável). Sem Leaflet/tiles.
- "Tempo real": estado em `localStorage`; evento `storage` sincroniza abas (uma aba Motorista, outra Prefeitura). Sem backend.
- Estados da rua: `boa` (verde), `regular` (amarelo), `ruim` (vermelho), `manutencao` (azul).
- Perfil: seletor no topo (sem login). Persistido em localStorage.
- Idioma: pt-BR. Mobile-first, funciona em desktop.

## Arquivos
- `index.html` — shell, mapa SVG, painéis.
- `style.css` — layout responsivo, cores de estado (+ ícone/texto além da cor: acessibilidade).
- `src/state.js` — lógica pura: `ruasIniciais`, `reportar(ruas,id,estado)`, `iniciarManutencao`, `concluirManutencao`, `resumo`, `carregar/salvar`. Sem DOM.
- `src/app.js` — render DOM + eventos + sync `storage`.
- `test/state.test.js` — `node --test`.
- `test/e2e.md` — roteiro agent-browser.

## Regras de negócio
- Motorista: pode reportar `regular` ou `ruim` (só se rua não está em `manutencao`); incrementa `reports`; não pode marcar `boa`.
- Prefeitura: `iniciarManutencao` (rua `regular|ruim` → `manutencao`); `concluirManutencao` (`manutencao` → `boa`, zera `reports`, registra `atualizadoEm`).
- Transições inválidas lançam erro; UI esconde botões inválidos.
- Cada rua: `{id, nome, estado, reports, atualizadoEm}` + geometria fixa no SVG.

## UI
- Barra topo: título, seletor de perfil, botão "Resetar demo".
- Mapa + legenda; clique na rua seleciona.
- Painel detalhe: nome, estado (texto+cor), reports, última atualização, ações do perfil.
- Prefeitura: resumo (contagem por estado) + fila ordenada (ruim > regular, mais reports primeiro).
- Motorista: lista simples de ruas com estado.

## Testes
- Unit (`node --test`) sobre state.js.
- E2E com agent-browser: troca de perfil, reporte, ciclo manutenção, sync entre duas abas, mobile viewport.
