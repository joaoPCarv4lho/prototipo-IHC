# Monitor de Ruas

Protótipo estático (HTML/CSS/JS, sem backend) para monitorar o estado de ruas num mapa esquemático.

## Rodar
    python -m http.server 5173   # ou: npx serve
Abra http://localhost:5173

## Testes
    npm test    # lógica de estado (node --test)
E2E manual com agent-browser: ver `test/e2e.md`.

## Perfis
Troque pelo controle segmentado no cabeçalho (persistido em `localStorage`).
- **Motorista**: seleciona ruas no mapa ou na lista (busca e filtro por estado) e reporta "regular" ou "ruim".
- **Prefeitura**: KPIs por estado, fila priorizada com "Iniciar manutenção" direto na linha e seção "Em manutenção" com "Concluir" (com confirmação inline).

## Interface
- Mapa com quarteirões, rótulos e área de clique ampliada; a rua selecionada vem para frente. Legenda e KPIs filtram o mapa.
- Estados sempre com cor + ícone + texto (contraste AA). Tema claro/escuro e `prefers-reduced-motion` respeitados.
- Mobile: detalhe vira bottom sheet (fecha com X ou Esc); desktop em 2 colunas.
- Teclado: Tab nas ruas, Enter/Espaço seleciona; setas no seletor de perfil; link "Pular para o conteúdo".

## Limitações
- Sem backend: dados no `localStorage` do navegador.
- Sincronização só entre abas do mesmo navegador (evento `storage`).
- "Resetar demo" restaura o estado inicial.
