# Preços das ações pela internet

Estudo feito a 30 de dezembro de 2026 e revisto a 31. A app corre no browser e não tem servidor, por isso só servem fontes que aceitem pedidos diretos de uma página web (CORS).

## Escolha

| Fonte | Aceita a app | Chave | Decisão |
|---|---|---|---|
| TradingView | Sim | Não | **Ações e ETF da Xetra**, com 15 minutos de atraso, todos num só pedido |
| Alpha Vantage | Sim | Gratuita, 25 pedidos por dia | Usada até 31 de dezembro. Só dá fechos e, com um pedido por dia, a app ficava com o da véspera |
| Coinbase | Sim | Não | **Criptomoedas em euros** |
| Casa de Investimentos | Não, só ao site dela | Não | **PPR `CI-PRIME`**, lido na publicação da app |
| Yahoo Finance | Não | Não | Só com um servidor pelo meio |
| onvista | Sim, e com preços do momento | Não | Posta de lado: o `robots.txt` da API proíbe o acesso automático e limita os pedidos |
| Deutsche Börse | Não | Não | Recusa outras páginas |
| Twelve Data, Finnhub, FMP | Sim | Sim | Não testadas com a Xetra |

Também se pensou em ir buscar os preços num GitHub Action e publicá-los com a app, mas os tickers da carteira ficavam à vista no repositório público. Só se faz para o PPR, que não tem outro caminho: vê-se que a app o suporta, não quem o tem nem quanto.

## Como funciona

- Atualiza ao abrir a app, ao voltar a ela, quando regressa a internet e no botão **Atualizar preços**. Sozinha, pede no máximo de 15 em 15 minutos; o botão pede sempre.
- A TradingView não tem uma API pública documentada: a app usa o endereço das listas do site dela, `global/scan`, que o `robots.txt` permite. Pode mudar sem aviso.
- `SXR8.DE` pede-se como `XETR:SXR8`. Um preço que não venha em euros é ignorado.
- Sem internet, ou se um pedido falhar, fica o último preço recebido.
- Tickers aceites: `SXR8.DE` (Xetra), `BTC-EUR` e `CI-PRIME`. Os outros ficam com o preço escrito à mão ou importado, porque podiam vir noutra moeda.
- O PPR (Save & Grow, classe Prime) segue outro caminho: nas noites de semana, o GitHub Actions lê a última cotação com `scripts/cotacao-ppr.mjs` e publica-a em `fundos.json`, ao lado da app. O GitHub desliga estas execuções após 60 dias sem alterações no repositório; religam-se no separador Actions.
- Entre o preço recebido e o escrito à mão ganha o mais recente.
- Os preços ficam na definição `financas.cotacoes` e não em cada ativo. Assim, um aparelho desatualizado não desfaz, ao sincronizar, o que se editou ou apagou no outro. O segundo aparelho aproveita os preços que o primeiro já pediu.

## Privacidade

As fontes recebem os tickers e o endereço IP. Quantidades, valores e nomes não saem do aparelho.
