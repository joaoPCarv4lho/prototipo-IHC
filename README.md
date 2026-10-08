# Monitor de Ruas

Protótipo estático (HTML/CSS/JS, sem backend) para monitorar o estado de ruas num mapa esquemático.

## Rodar
    python -m http.server 5173   # ou: npx serve
Abra http://localhost:5173

## Testes
    npm test    # lógica de estado (node --test)
E2E manual com agent-browser: ver `test/e2e.md`.

## Perfis
- **Motorista**: seleciona ruas e reporta "regular" ou "ruim".
- **Prefeitura**: vê resumo e fila de manutenção; inicia e conclui manutenção.

## Limitações
- Sem backend: dados no `localStorage` do navegador.
- Sincronização só entre abas do mesmo navegador (evento `storage`).
- "Resetar demo" restaura o estado inicial.
