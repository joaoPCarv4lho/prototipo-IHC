# E2E (Vercel agent-browser) - 2026-10-08

Servidor: `python -m http.server 5173`; driver: `npx --no-install agent-browser`. Evidências em `test/screenshots/`.

| # | Cenário | Resultado | Evidência |
|---|---------|-----------|-----------|
| 1 | Motorista: 10 ruas na lista, `#resumo` oculto, console sem erros | PASS | 1-motorista-inicial.png |
| 2 | Reportar "ruim" em Rua das Flores: estado Ruim, reportes 1, toast "Problema reportado" | PASS | 2-reportar-ruim.png |
| 3 | Av. Brasil (manutenção): sem botões, texto "Rua em manutenção." | PASS | 3-manutencao-sem-botoes.png |
| 4 | Prefeitura: resumo visível, fila com ruins primeiro; Iniciar -> Em manutenção; Concluir -> Boa (reportes 0) e sai da fila | PASS | 4a/4b/4c-*.png |
| 5 | Sync entre 2 abas (t1/t2, mesma origem): ação na aba B refletiu na A sem reload (Ruim 2->1, Manutenção 1->2, fila atualizada) | PASS | 5-sync-aba-A.png |
| 6 | Mobile 375x667: scrollWidth = clientWidth = 375, mapa (317px) e painel visíveis | PASS | 6-mobile.png |
| 7 | Resetar demo restaura o estado inicial (toast "Demo resetada", lista original) | PASS | 7-reset.png |

Contraste do badge "manutenção" (branco sobre #1a73e8): 4.51:1, atende 4.5:1; mantido.

Notas: `#lista` só existe no perfil Motorista (na Prefeitura selecione pela fila/mapa). Av. Central (r1) tem o centro coberto por r3: use a lista.
