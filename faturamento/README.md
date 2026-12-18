# Painel de Faturamento (SoftUp, multiloja)

Painel para celular e computador que mostra, por CNPJ e no total:

- **Total de notas emitidas:** notas com status NFE e número de NF-e.
- **Total de devoluções emitidas:** as mesmas exigências, com "DEV" no código interno (ex.: "SHOPEE DEV").
- **Total contabilizado:** notas emitidas menos devoluções emitidas.

Mostra o mês atual, os últimos 12 meses (mês atual + 11 anteriores) e qualquer período escolhido, separado por loja e por canal de venda.

## Como funciona

É uma página única (`index.html`) hospedada de graça no GitHub Pages. Ela fala com a SoftUp por um
intermediário gratuito no Cloudflare Workers (`cloudflare-worker.js`).

- **A mesma senha em qualquer aparelho.** As lojas, as chaves da API, as regras e os pedidos já buscados
  ficam no Cloudflare KV (armazenamento grátis ligado ao intermediário).
- **Tudo é criptografado no navegador antes de sair do aparelho** (AES-GCM, chave derivada da senha).
  O Cloudflare só guarda dados embaralhados e não consegue ler nem as chaves nem os valores.
- O cofre é localizado por um código derivado da senha, então só quem sabe a senha encontra e abre.
- **Se esquecer a senha, não tem como recuperar:** é preciso entrar com uma senha nova e cadastrar as lojas de novo.
- Limpar os dados do navegador não perde nada: basta entrar de novo com a senha.

## Regras (dá para mudar em "Lojas e regras")

| O quê | Regra |
|---|---|
| Nota emitida | `PDVStatus` = NFE e `PDVNumeroNFe` preenchido |
| Devolução | Mesmas exigências e `PDVCodInterno` com a palavra DEV |
| Fica de fora | Qualquer outro status (VENDA, NFR, CANCELADO, ORÇAMENTO) ou sem número de NF-e |
| Valor do pedido | Soma de `PDVParcelaValor`; se não houver parcelas, itens − descontos |
| Data | Data de criação da venda (`PDVDataHora`) |

Os pedidos ficam guardados no aparelho e na nuvem. A cada abertura, o painel só busca de novo os **últimos 7 dias** (contados a partir da última busca), porque um pedido recente pode virar NFE ou ser cancelado. O botão **Atualizar** apaga o que está guardado e busca os 12 meses inteiros de novo.

## Se aparecer "bloqueio de CORS"

Significa que a API da SoftUp não aceita chamadas vindas de uma página da web.
A solução é pedir para a SoftUp liberar o endereço do painel, ou colocar um intermediário entre os dois.

## Intermediário (necessário)

A API da SoftUp bloqueia chamadas vindas de páginas da web (CORS). Por isso o painel usa um intermediário
gratuito no Cloudflare Workers, com o código de `cloudflare-worker.js`. Ele só repassa consultas
(nada de criar, alterar ou apagar), só aceita chamadas vindas do endereço do painel e não guarda nada.

Depois de criar o Worker, coloque o endereço dele em **Lojas e regras > Endereço da API** em cada aparelho.
Para testar: `diagnostico.html?api=https://SEU-WORKER.workers.dev`
