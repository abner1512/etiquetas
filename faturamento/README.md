# Painel de Faturamento (SoftUp, multiloja)

Painel para celular e computador que mostra, por CNPJ e no total:

- **Total de notas emitidas:** notas com status NFE e número de NF-e.
- **Total de devoluções emitidas:** as mesmas exigências, com "DEV" no código interno (ex.: "SHOPEE DEV").
- **Total contabilizado:** notas emitidas menos devoluções emitidas.

Mostra o mês atual, os últimos 12 meses (mês atual + 11 anteriores) e qualquer período escolhido, separado por loja e por canal de venda.

## Como funciona

É uma página única (`index.html`) hospedada de graça no GitHub Pages, sem servidor.
Ela chama a API da SoftUp direto do navegador.

- No primeiro acesso em cada aparelho, você cria uma senha.
- As lojas e as chaves da API ficam guardadas **só naquele aparelho**, criptografadas com essa senha (AES-GCM).
- Nenhuma chave vai para o GitHub. O código é público, mas não contém nenhum dado.
- Em outro aparelho, é preciso cadastrar as lojas de novo.
- Se esquecer a senha, use "Esqueci a senha": os dados do aparelho são apagados e você cadastra as lojas de novo.

## Regras (dá para mudar em "Lojas e regras")

| O quê | Regra |
|---|---|
| Nota emitida | `PDVStatus` = NFE e `PDVNumeroNFe` preenchido |
| Devolução | Mesmas exigências e `PDVCodInterno` com a palavra DEV |
| Fica de fora | Qualquer outro status (VENDA, NFR, CANCELADO, ORÇAMENTO) ou sem número de NF-e |
| Valor do pedido | Soma de `PDVParcelaValor`; se não houver parcelas, itens − descontos |
| Data | Data de criação da venda (`PDVDataHora`) |

Os pedidos ficam guardados no aparelho. A cada abertura, o painel só busca de novo os **últimos 7 dias** (contados a partir da última busca), porque um pedido recente pode virar NFE ou ser cancelado. O botão **Atualizar** apaga o que está guardado e busca os 12 meses inteiros de novo.

## Se aparecer "bloqueio de CORS"

Significa que a API da SoftUp não aceita chamadas vindas de uma página da web.
A solução é pedir para a SoftUp liberar o endereço do painel, ou colocar um intermediário entre os dois.

## Intermediário (necessário)

A API da SoftUp bloqueia chamadas vindas de páginas da web (CORS). Por isso o painel usa um intermediário
gratuito no Cloudflare Workers, com o código de `cloudflare-worker.js`. Ele só repassa consultas
(nada de criar, alterar ou apagar), só aceita chamadas vindas do endereço do painel e não guarda nada.

Depois de criar o Worker, coloque o endereço dele em **Lojas e regras > Endereço da API** em cada aparelho.
Para testar: `diagnostico.html?api=https://SEU-WORKER.workers.dev`
