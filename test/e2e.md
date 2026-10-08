# E2E (Vercel agent-browser) - 2026-10-08 (UI v2)

Servidor: `python -m http.server 5173`; driver: `npx --no-install agent-browser`. Evidências em `test/screenshots/`.
Dica: `Av. Central` tem o centro coberto por `Rua do Comércio` até ser selecionada (ao selecionar, vem para frente); clique fora do cruzamento ou use a lista.

| # | Cenário | Resultado | Evidência |
|---|---------|-----------|-----------|
| 1 | Desktop 1280x800, Motorista: mapa com quarteirões e rótulos, estado vazio no painel, lista com chips/busca, console sem erros | PASS | 1-desktop-motorista.png |
| 2 | Clicar em Av. Central (mapa) e "Reportar como ruim": toast com ícone "Problema reportado: Av. Central (ruim)", reportes 4, "agora mesmo" | PASS | 2-desktop-reportar.png |
| 3 | Prefeitura (radio `#perfil [data-valor=prefeitura]`): KPIs com contagem e %, fila priorizada com prioridade alta/média e botão "Iniciar manutenção" por linha | PASS | 3-desktop-prefeitura.png, 4-desktop-prefeitura-fila.png |
| 4 | Iniciar (linha da fila) -> Em manutenção; "Concluir manutenção" mostra "Concluir manutenção? Confirmar/Cancelar" inline (sem window.confirm); Confirmar -> Boa, sai da seção | PASS | 4-desktop-confirmar.png |
| 5 | Legenda/KPI filtram o mapa (demais ruas esmaecidas), busca sem acento ("acao") e chips filtram lista; "Nenhuma rua encontrada" quando vazio | PASS | 9-desktop-filtro.png |
| 6 | Teclado: foco em rua + Enter seleciona (rua vai para frente, foco mantido); Esc fecha; setas alternam o radiogroup de perfil e persistem em localStorage | PASS | - |
| 7 | Sync entre 2 abas (t1/t2): iniciar manutenção na aba 2 refletiu na aba 1 sem reload | PASS | 10-sync-aba-A.png |
| 8 | Mobile 375x667: scrollWidth = clientWidth = 375; bottom sheet aparece ao selecionar, fecha com X/Esc; alvos >= 44px (0 abaixo) | PASS | 5-mobile-motorista.png, 6-mobile-sheet.png, 7-mobile-prefeitura.png |
| 9 | `prefers-color-scheme: dark` (`set media dark`) legível | PASS | 8-desktop-dark.png |
| 10 | Resetar demo restaura estado inicial, toast "Demo resetada" | PASS | - |

Contraste (texto/fundo): boa #fff/#166534 7.1; regular #1c1500/#facc15 ~12; ruim #fff/#b91c1c 6.5; manutenção #fff/#1d4ed8 6.7 (todos >= 4.5:1). Estado sempre com ícone + texto, além da cor.
Console/erros de página: nenhum em todos os cenários.
