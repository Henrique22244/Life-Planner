<div align="center">

<img src="public/folha-192.png" width="88" alt="">

# Life Planner

**Tarefas, hábitos, saúde, finanças, livros e viagens numa só aplicação, que funciona sem internet e guarda os dados no teu aparelho.**

[![Publicação](https://github.com/Henrique22244/Life-Planner/actions/workflows/publicar.yml/badge.svg)](https://github.com/Henrique22244/Life-Planner/actions/workflows/publicar.yml)
![React 19](https://img.shields.io/badge/React-19-2c5c43)
![TypeScript](https://img.shields.io/badge/TypeScript-7-2c5c43)
![PWA](https://img.shields.io/badge/PWA-offline-2c5c43)

[**Abrir a aplicação**](https://henrique22244.github.io/Life-Planner/) · [Funcionalidades](#funcionalidades) · [Instalar](#instalar) · [Desenvolver](#desenvolver)

<img src="docs/imagens/inicio.webp" alt="Ecrã inicial com a paisagem do dia e o anel O teu dia em destaque">

</div>

> As imagens desta página usam dados inventados.

## Porquê

Uma aplicação para as tarefas, outra para os hábitos, outra para o treino e uma folha de cálculo para as contas: cada uma vê só uma parte do dia. O Life Planner junta-as, para que o treino registado conte como hábito, o património alimente os objetivos e tudo se reflita num só resumo diário.

- **Privado por construção.** Não há estatísticas de utilização. A conta é opcional: serve para sincronizar aparelhos, e os dados saem cifrados.
- **Sempre disponível.** Depois de instalado, abre e funciona sem internet.
- **Um só código.** A mesma aplicação no iPhone e no Windows.

## Funcionalidades

### Planeador

- Tarefas com prioridade, categoria, subtarefas e filtros por prazo.
- Tarefas que se repetem: ao concluir uma, a seguinte é criada com a data certa.
- Semana com blocos de tempo que se arrastam para outra hora ou outro dia.
- Entrada rápida por frase, como `café 1,20` ou `estudar sexta 15h`.
- Horas de foco preenchidas em cada dia e somadas à semana.
- Objetivos anuais e trimestrais, registo semanal e revisão do mês.

| Tarefas | Semana |
|:---:|:---:|
| <img src="docs/imagens/tarefas.webp" alt="Lista de tarefas com subtarefas e repetição"> | <img src="docs/imagens/semana.webp" alt="Semana com blocos de tempo"> |

### Hábitos e saúde

- Hábitos diários, semanais ou de x em x dias, com quantidade, sequência e **força de 0 a 100 %**, que desce só um pouco quando se falha um dia.
- Água e sono com registo visual e metas próprias.
- Treinos com planos, repetição de treinos antigos com as cargas da última vez, cronómetro de descanso, recordes e mais de 150 exercícios, com os músculos trabalhados a vermelho.
- Mapa de fadiga muscular, cardio e medidas corporais.

| Hábitos | Saúde e treino |
|:---:|:---:|
| <img src="docs/imagens/habitos.webp" alt="Hábitos do dia e quadro do mês"> | <img src="docs/imagens/saude.webp" alt="Painel de saúde com sono, água e fadiga muscular"> |

### Finanças e viagens

- Receitas e despesas, movimentos fixos lançados todos os meses e orçamento por categoria.
- Carteiras de investimento e património no fim de cada mês, ativo a ativo.
- Preços das ações, ETF e criptomoedas pela internet; sem ligação, fica o último. Ver [como funciona](docs/cotacoes.md).
- Projeção de poupança até à reforma.
- Mapa dos países visitados e plano dia a dia de cada viagem.

| Finanças | Viagens |
|:---:|:---:|
| <img src="docs/imagens/financas.webp" alt="Resumo anual das finanças"> | <img src="docs/imagens/viagens.webp" alt="Mapa com os países visitados"> |

### Estante e diário

- Estante com uma prateleira por ano. A grossura de cada lombada vem do número de páginas.
- Ficha de cada livro com datas, nota, resumo, frase favorita e capa desenhada pela aplicação ou fotografada.
- Página atual do livro em leitura. As páginas lidas podem marcar um hábito, e os livros terminados podem contar para um objetivo.
- Diário com humor, energia e três coisas boas do dia.

| Estante | Ficha do livro |
|:---:|:---:|
| <img src="docs/imagens/estante.webp" alt="Estante com os livros lidos em cada ano"> | <img src="docs/imagens/livro.webp" alt="Ficha de um livro com capa, nota e resumo"> |

### No telemóvel e no tema escuro

| Início | Hábitos | Água e sono | Estante | Tarefas |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/imagens/telemovel-inicio.webp" alt="Início no telemóvel"> | <img src="docs/imagens/telemovel-habitos.webp" alt="Hábitos no telemóvel"> | <img src="docs/imagens/telemovel-agua.webp" alt="Água e sono no telemóvel"> | <img src="docs/imagens/telemovel-estante.webp" alt="Estante no telemóvel"> | <img src="docs/imagens/telemovel-tarefas.webp" alt="Tarefas no telemóvel, no tema escuro"> |

<img src="docs/imagens/inicio-noite.webp" alt="Ecrã inicial no tema escuro">

## Instalar

Abre **https://henrique22244.github.io/Life-Planner/** e instala a partir do navegador:

- **iPhone:** no Safari, toca em **Partilhar** e em **Adicionar ao ecrã principal**. Abre a aplicação sempre por esse ícone, porque o Safari guarda os dados à parte.
- **Windows:** no Edge ou no Chrome, escolhe **Instalar** na barra de endereço.

Quando há uma versão nova, a aplicação avisa e atualiza ao tocar no aviso.

## Dados e privacidade

- Os registos ficam na base de dados do navegador (IndexedDB). Só saem do aparelho se entrares numa conta, e vão cifrados com uma chave que a tua palavra-passe protege.
- Para atualizar os preços, a app envia os tickers dos teus ativos à TradingView e à Coinbase. Quantidades e valores não são enviados.
- O PIN de quatro algarismos bloqueia o ecrã, mas **não cifra os dados**.
- Apagar os dados do navegador apaga também os registos. Exporta uma cópia com regularidade.

### Passar dados entre aparelhos

1. Num aparelho, abre **Definições → Exportar tudo** e guarda o ficheiro num sítio só teu, porque não vai cifrado.
2. No outro, abre **Definições → Escolher ficheiro**. Vês o que muda antes de confirmar.
3. Para ficarem iguais, faz o mesmo no sentido contrário.

Em cada registo fica a alteração mais recente, por isso convém ter a hora certa nos dois aparelhos. Atualiza a aplicação em ambos antes de passar dados: uma versão antiga não abre ficheiros exportados por uma mais recente.

## Desenvolver

É preciso o [Node.js](https://nodejs.org/) 24, a versão usada na publicação.

```bash
git clone https://github.com/Henrique22244/Life-Planner.git
cd Life-Planner
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor local com atualização imediata |
| `npm test` | Testes automáticos |
| `npm run build` | Verifica os tipos e cria a versão final em `dist` |
| `npm run preview` | Serve a versão final localmente |

### Tecnologias

| Parte | Escolha |
|---|---|
| Interface | React 19, TypeScript e CSS sem bibliotecas de componentes |
| Dados | IndexedDB, através do Dexie |
| Compilação e modo offline | Vite e vite-plugin-pwa |
| Testes | Vitest e fake-indexeddb |
| Publicação | GitHub Actions e GitHub Pages |

### Estrutura

```
src/
├── base/        base de dados, datas, sincronização e PIN
├── inicio/      ecrã inicial, resumo do dia e entrada rápida
├── planeador/   tarefas, semana, objetivos e revisões
├── saude/       hábitos, treinos, sono, água e medidas
├── financas/    movimentos, orçamento, carteiras e património
├── viagens/     mapa, viagens e planos
├── estante/     livros, leitura e prateleiras
├── vida/        diário, ano e roda da vida
├── definicoes/  metas, aspeto, importar e exportar
└── ui/          componentes, gráficos, ícones e temas
```

### Publicar a tua cópia

1. Faz um *fork* deste repositório.
2. Em **Settings → Pages → Source**, escolhe **GitHub Actions**.
3. Envia o código para o ramo `main`. Se os testes passarem, a aplicação fica em `https://<utilizador>.github.io/<repositório>/`.

Para voltar à versão anterior: `git revert HEAD` e `git push`.

> [!IMPORTANT]
> Nunca ponhas dados pessoais no repositório. A pasta `dados-privados` e os ficheiros `*.dados.json` já são ignorados pelo Git.

## Créditos

- Mapa e cidades: [Natural Earth](https://www.naturalearthdata.com/), domínio público.
- Imagens dos exercícios (`public/exercicios`): [Everkinetic](https://github.com/everkinetic/data), coloridas por [open-exercise-muscles](https://github.com/ABaiMate/open-exercise-muscles) e convertidas para WebP, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
