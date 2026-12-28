# Conta e sincronização com a Firebase

## Como funciona

- Cada aparelho guarda todos os dados e funciona sem internet. A nuvem só passa as alterações de um para o outro.
- Entra-se uma vez em cada aparelho, com email e palavra-passe. A sessão renova-se sozinha.
- Sincroniza ao abrir a app, ao entrar ou sair dela, quando volta a internet e 3 segundos depois de uma alteração. Com a app fechada não sincroniza.
- Se o mesmo registo mudou nos dois lados, ganha a alteração mais recente, como na importação.
- Só viaja o que mudou. Cada foto é enviada uma vez, em partes, porque um documento da Firebase leva no máximo 1 MB.

## Segurança

- Os dados são cifrados no aparelho (AES-256-GCM). A chave está num cofre fechado com a palavra-passe, e a Firebase nunca recebe a palavra-passe tal como a escreves. A exceção é a página onde a repões: aí é a Google que a recebe, e a app troca-a no login seguinte.
- A Firebase vê o email, a hora de cada alteração, o tipo e o número de registos. Não vê o conteúdo.
- O `firestore.rules` só deixa cada conta chegar ao que é seu.
- O ID do projeto e a chave em `src/base/firebase.ts` são públicos por natureza e podem estar no repositório.
- **Se te esqueceres da palavra-passe**, repõe-na por email e entra primeiro num aparelho que já sincronizava. Sem nenhum, o que está só na nuvem não se recupera.
- Continua a exportar de vez em quando: um apagamento por engano também se sincroniza.

## O projeto na Firebase

O plano gratuito (Spark) não pede cartão. Por dia dá 50 000 leituras e 20 000 escritas, com 1 GB guardado. Passado o limite, a sincronização pára até o limite renovar e a app continua a funcionar.

O projeto é o `life-planner-1064f9`, com a base de dados em Madrid (`europe-southwest1`). Para publicar uma alteração às regras:

1. `npx firebase-tools login`
2. `npx firebase-tools deploy --only auth,firestore:rules --project life-planner-1064f9`

## Testar sem tocar na Firebase

Os simuladores oficiais precisam de Java 21 ou mais recente. Sem eles, os testes de `nuvem.test.ts` são saltados.

1. `npx firebase-tools emulators:start --only auth,firestore --project demo-life-planner`
2. `npm test`, ou `VITE_SIMULADOR=1 npm run dev` para usar a app contra os simuladores.

Fontes: [planos](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [limites do Firestore](https://firebase.google.com/docs/firestore/quotas), [configurar o login pela linha de comandos](https://firebase.google.com/docs/auth/configure-providers-cli).
