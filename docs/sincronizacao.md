# Sincronizar o telemóvel e o computador

Estudo feito a 28 de dezembro de 2026. Pressupostos: a app continua a funcionar toda sem internet, não há servidores em casa, e para já o utilizador és tu (com a porta aberta a outros mais tarde).

> **Decisão:** ficou a Firebase, com conta por email e palavra-passe e os dados cifrados antes de sair do aparelho. A Google Drive foi experimentada e posta de lado: obrigava a copiar um ID e um segredo para cada aparelho. Ver [firebase.md](firebase.md).

## Resposta curta

Criar uma **conta** (email e palavra-passe) dentro das Definições. Cada aparelho continua a guardar tudo localmente, como hoje. Quando há internet, a app troca com a nuvem **só o que mudou**. Recomendo a **Firebase** (Google), no plano gratuito.

```
 iPhone                       Nuvem                      Computador
 dados completos  <──────>  cópia de encontro  <──────>  dados completos
 (funciona só)              (só com internet)            (funciona só)
```

A nuvem não é a dona dos dados: é o ponto de encontro. Se desaparecer, cada aparelho continua com tudo.

## O que a app já tem a favor

A parte difícil de sincronizar é juntar dados sem perder nem duplicar. A app já a resolve na importação do JSON:

- cada registo tem um identificador único e a hora da última alteração;
- apagar só marca como apagado, por isso a eliminação chega ao outro aparelho;
- ganha sempre a alteração mais recente (`src/base/sync.ts`);
- o que só pode existir uma vez (a água de um dia, por exemplo) tem o mesmo identificador nos dois aparelhos.

Sincronizar é fazer isto sozinho, sem ficheiro.

## Opções

| | Firebase | Supabase | Dexie Cloud | A tua Drive / Dropbox |
|---|---|---|---|---|
| O que é | Contas e base de dados da Google | Contas e base de dados (código aberto) | Sincronização feita para o Dexie, que a app já usa | O ficheiro JSON vai e vem da tua nuvem |
| Conta | Email e palavra-passe | Email e palavra-passe | Código enviado por email | A conta Google ou Dropbox |
| Grátis | 1 GB, 50 mil leituras e 20 mil escritas por dia | 500 MB, 2 projetos | 3 utilizadores, 100 MB | O teu espaço |
| Contras | Documento até 1 MB; sem cópias de segurança automáticas | **Pausa ao fim de 1 semana sem uso**; sem cópias automáticas | Empresa pequena; regras de conflito próprias | Sessão curta: voltas a autorizar muitas vezes |
| Trabalho | Médio | Médio | Pequeno | Pequeno a médio |
| Outras pessoas depois | Sim | Sim (pagando, sem pausa) | Mais de 3, paga-se; os identificadores teriam de mudar | Sim, cada uma na sua nuvem |

### Porquê a Firebase

- Mantém a regra «ganha o mais recente» que já está testada. É o que protege os teus dados.
- Não encontrei pausa por inatividade documentada no plano grátis.
- Email e palavra-passe funcionam dentro da app instalada no iPhone, sem saltar para o Safari.
- A regra pode ser imposta no próprio serviço, sem programar um servidor.
- Serve se um dia deres a app a outras pessoas.

O preço a pagar: é um produto fechado da Google. O risco é limitado, porque os dados completos estão em cada aparelho e a exportação continua a existir.

### Quando escolher outra

- **Dexie Cloud:** se quiseres o mínimo de código e a app for só tua. Antes de decidir, é preciso um protótipo com dois aparelhos que já tenham dados, para ver quem ganha nos conflitos. Usa identificadores que têm de ser únicos entre todos os utilizadores, e os da app para dias e hábitos repetidos seriam iguais em duas pessoas.
- **Supabase:** se preferires código aberto e uma base de dados SQL. Aceitas reativar o projeto à mão se estiveres uma semana sem abrir a app.
- **Drive ou Dropbox:** se não quiseres guardar nada num serviço «da app». Na prática, a Google dá acessos de cerca de 1 hora a apps sem servidor, a Microsoft de 24 horas, e a Dropbox desaconselha sessões permanentes em apps web. Seria um botão «Sincronizar» que de vez em quando pede para entrar.

### Fora de questão

- **Servidor teu** (CouchDB, PocketBase e semelhantes): pediste sem servidores.
- **Ligação direta entre aparelhos** (código QR, WebRTC): não há conta e os dois têm de estar abertos ao mesmo tempo.

## Como ficaria para ti

1. Nas Definições, «Criar conta» ou «Entrar». Uma vez em cada aparelho.
2. A partir daí é automático: ao abrir a app, ao voltar a ela, quando a internet regressa e uns segundos depois de mudares alguma coisa.
3. Uma linha mostra «Sincronizado há 2 minutos», com um botão «Sincronizar agora».
4. Sem internet nada muda. As alterações seguem quando voltar.
5. «Sair» deixa os dados no aparelho.

## Como funciona por dentro

1. **Receber:** pedir à nuvem o que chegou desde a última vez.
2. **Juntar:** passar isso pela função `aplicar`, a mesma da importação.
3. **Enviar:** mandar o que mudou neste aparelho.

Na nuvem, cada registo fica em `utilizadores/{conta}/registos`, e as regras de segurança dizem duas coisas: só o dono lê e escreve, e uma versão mais antiga não substitui uma mais recente.

A chave da Firebase fica à vista no código publicado. É normal: quem protege os dados são as regras de segurança, não a chave. Por isso têm de ser testadas.

## Cuidados específicos desta app

| Risco | Porquê | Solução |
|---|---|---|
| Alterações que nunca são enviadas | Há registos criados de propósito com data antiga (despesas fixas, hábitos de origem, importação do banco) | Não filtrar por data: guardar um registo local do que já foi enviado |
| Um erro de sincronização estraga os dois aparelhos | Um apagamento errado propaga-se | Manter a exportação JSON e o aviso de cópia em atraso |
| Sessão perdida no iPhone | A app instalada e o Safari guardam dados separados | Entrar dentro da app instalada, com palavra-passe. Nada de ligações por email nem «Entrar com Google» |
| Nada sincroniza com a app fechada | O iPhone não permite sincronização em segundo plano a apps web | Sincronizar ao abrir e ao voltar à app |
| Alteração recente perde para uma antiga | Um aparelho com o relógio errado | Aceitável para uma pessoa; acerto automático da hora ligado |
| O mesmo registo mudado nos dois sem internet | Ganha o registo inteiro mais recente, não campo a campo | Raro com uma só pessoa; é o comportamento atual da importação |
| Finanças e diário num servidor de terceiros | Quem tiver acesso à base de dados lê | Cifrar no aparelho (ver abaixo) |
| Dados da conta saem da Europa | A autenticação da Firebase corre só em centros de dados nos EUA ([privacidade](https://firebase.google.com/support/privacy)) | A base de dados fica numa região europeia; o email e o registo de entrada não |
| Estranhos criam contas no teu projeto | A configuração é pública e gastariam a tua quota, sem verem os teus dados | Depois de criares a tua conta, desligar o registo de novas contas |
| Fotos pesadas | Cada uma tem algumas centenas de KB e pode passar 1 MB | Deixar para uma segunda fase e reduzir as maiores |

### Cifrar os dados

A app pode cifrar cada registo antes de o enviar, com uma **frase de sincronização** que escreves uma vez em cada aparelho. Nem a Google consegue ler o conteúdo. Se esqueceres a frase, a cópia na nuvem fica ilegível, mas os aparelhos continuam com os dados e podes voltar a enviar tudo com uma frase nova.

Recomendo ligar isto desde o início, por causa das finanças e do diário.

### Se der a app a outras pessoas

Passas a ser responsável por dados de terceiros (RGPD): precisas de dizer o que guardas e onde, deixar apagar a conta e escolher uma região europeia. A cifra reduz muito o risco, mas não te dispensa disto.

## Plano

| Fase | O que entra | Está feito quando |
|---|---|---|
| 0 (só tu podes fazer) | Criar o projeto na consola da Firebase, região europeia, ativar email/palavra-passe e Firestore | Tens a configuração do projeto |
| 1 | Conta nas Definições e regras de segurança | Uma conta não consegue ler os dados de outra, provado por testes |
| 2 | Sincronização automática do texto, já cifrada | Dois aparelhos, com alterações e apagamentos feitos sem internet, acabam iguais |
| 3 | Fotos | Uma foto tirada no iPhone aparece no computador |

Antes da fase 2, exporta os dados dos dois aparelhos.

## Decisões tuas

1. A app é só tua, ou queres que outras pessoas a usem?
2. Queres a cifra com frase de sincronização?
3. As fotos precisam de sincronizar?

## Fontes e limites

Consultadas a 28 de dezembro de 2026. Os preços e limites mudam, por isso confirma antes de avançar.

- Firebase: [limites do Firestore](https://firebase.google.com/docs/firestore/quotas), [planos](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [limites das contas](https://firebase.google.com/docs/auth/limits), [login por redirecionamento](https://firebase.google.com/docs/auth/web/redirect-best-practices). O armazenamento de ficheiros da Firebase exige cartão, por isso as fotos iriam para a base de dados.
- Supabase: [preços](https://supabase.com/pricing)
- Dexie Cloud: [preços](https://dexie.org/pricing), [boas práticas](https://dexie.org/docs/cloud/best-practices), [autenticação](https://dexie.org/docs/cloud/authentication)
- Google Drive: [modelo de acesso](https://developers.google.com/identity/oauth2/web/guides/use-token-model), [permissões](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- Dropbox: [guia OAuth](https://docs.dropboxapi.com/dropbox-api/docs/oauth)
- Microsoft: [duração das sessões](https://learn.microsoft.com/en-us/azure/active-directory/develop/refresh-tokens)
- iPhone: [armazenamento no WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/), [sincronização em segundo plano](https://caniuse.com/background-sync). O comportamento do login na app instalada vem de relatos de programadores, não de documentação da Apple.

O que não testei: nenhuma das opções foi experimentada com a app. O tamanho do trabalho é uma estimativa a partir do código.
