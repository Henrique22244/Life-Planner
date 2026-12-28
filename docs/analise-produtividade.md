# Life Planner: o que melhorar, segundo a experiência de outros

28 de dezembro de 2026. Todas as propostas funcionam sem internet, sem conta e sem servidor.

## Resumo

A app já **regista** muito bem. O que lhe falta é **fechar o ciclo**: escolher o que fazer, reservar-lhe tempo, medir o que foi feito e rever. Hoje os objetivos, as tarefas, a agenda e as horas de foco vivem separados.

As três mudanças com mais retorno:

1. **Ligar prioridades, tarefas, agenda e objetivos** entre si.
2. **Temporizador de foco** nas tarefas, para as horas de foco deixarem de ser escritas à mão.
3. **Fecho do dia e revisão semanal guiados**, no lugar de uma lista de verificação e de um formulário.

## O que já está bem

Estas ideias aparecem nas fontes e a app já as tem: 3 prioridades por dia, blocos de tempo, rotina de fecho, força do hábito (parecida com a do Loop Habit Tracker), entrada rápida por frase, revisão mensal, desafios curtos e dados só no aparelho.

## Atritos encontrados no código

| Atrito | Onde | Efeito |
|---|---|---|
| Uma prioridade é só texto. Marcá-la não conclui a tarefa com o mesmo nome, e concluir a tarefa não a marca. | `Prioridades.tsx`, `dia.ts` | Marca-se duas vezes. Concluir só a tarefa não conta no anel do dia. |
| A tarefa não guarda a data em que foi concluída. | `Tarefas.tsx` | «Concluídas em 7 dias» usa a última alteração, por isso editar uma antiga volta a contá-la. |
| As horas de foco são escritas à mão, uma vez por semana. | `RegistoSemanal.tsx` | É o dado mais difícil de recordar. |
| Blocos, tarefas e objetivos não têm ligação. | `tipos.ts` | Não se vê se o tempo vai para o que importa. |
| Os blocos da agenda não se repetem. | `Dia.tsx` | Aulas, turnos e treinos marcam-se todas as semanas. |
| Não há dias de folga nos hábitos. | `tipos.ts` | Doença ou férias contam como falha. |
| Não há lembretes de nenhum tipo. | toda a app | Só se lembra quem abre a app. |

## Propostas

Esforço relativo: P (pequeno), M (médio), G (grande).

### Fase 1: corrigir o que já existe

| # | Proposta | Esforço | Vem de |
|---|---|---|---|
| 1 | **Prioridade ligada à tarefa.** Tocar numa sugestão guarda a ligação; marcar uma marca a outra. | P | Atrito do código |
| 2 | **Data de conclusão e lista «Feito hoje».** Mostrar o que avançou, não só o que falta. | P | Burkeman (lista do feito), Amabile (princípio do progresso) |
| 3 | **Dia de folga e pausa de hábitos.** Não parte a sequência nem baixa a força. Ao lado da sequência, mostrar «23 de 30 dias», que não volta a zero. | M | Silverman e Barasch: sequências partidas desmotivam; vídeo de Sam Mas |
| 4 | **«Quando e onde» em cada hábito** («depois do café, na cozinha») e uma versão mínima de 2 minutos. O cartão «A seguir» passa a respeitar a hora. | M | Gollwitzer e Sheeran (planos «se-então»), Fogg (âncoras) |

### Fase 2: planear, fazer, rever

| # | Proposta | Esforço | Vem de |
|---|---|---|---|
| 5 | **Estimativa e temporizador de foco** em tarefas e blocos, com pausas. O foco da semana soma-se sozinho e compara o previsto com o real. | G | Abdaal (no nível máximo), Super Productivity, investigação sobre a falácia do planeamento |
| 6 | **Arrastar uma tarefa para a semana** e cria-se o bloco. Aviso quando o dia tem mais horas estimadas do que livres. | G | Newport, Abdaal, Porritt, Sunsama |
| 7 | **«Fechar o dia» guiado:** cada tarefa por acabar passa para amanhã, para outro dia, fica sem data ou é apagada. Depois, as 3 de amanhã. | M | Newport (ritual de fecho), Sunsama, Masicampo e Baumeister |
| 8 | **Revisão semanal guiada** em três passos: limpar (atrasadas e sem data), olhar (semana que passou e a que vem) e escolher 3 resultados. Foco e treinos já preenchidos. Substitui o «Registo semanal». | G | David Allen, Tiago Forte, Newport |

### Fase 3: direção e menos trabalho manual

| # | Proposta | Esforço | Vem de |
|---|---|---|---|
| 9 | **Objetivo em tarefas e blocos.** A revisão mostra as horas por objetivo. | M | Newport (planear do semestre ao dia), Abdaal |
| 10 | **Blocos que se repetem** e «copiar a semana anterior». | M | Abdaal (semana ideal) |
| 11 | **Entrada rápida mais completa:** `todas as segundas`, `#categoria`, `!alta`, `~45min`. | P | Vikunja, Super Productivity |

### Fase 4: lembretes, segurança e descobertas

| # | Proposta | Esforço | Como funciona sem internet |
|---|---|---|---|
| 12 | **Enviar blocos e prazos para o calendário do telemóvel** (ficheiro `.ics`), que toca os alarmes. | M | O ficheiro é criado no aparelho. **Tem de ser testado no iPhone** antes de contar com isto. |
| 13 | **Cópia automática para uma pasta no Windows.** No iPhone continua manual. | M | O Chrome e o Edge permitem escrever ficheiros locais. |
| 14 | **Descobertas:** alargar o conselho do sono a humor, energia, treino e foco («nos dias com treino, a energia foi maior»). Só com dias suficientes, e sem afirmar causa. | M | Contas locais sobre o diário, como o `conselho.ts` já faz. |

Sobre lembretes: tanto quanto sei, uma PWA não consegue agendar avisos fiáveis com a app fechada sem um servidor de notificações. Não consegui confirmar isto numa fonte, e é a razão para propor o `.ics`.

## O que não fazer

- **Mais ecrãs.** O menu já tem muitas entradas. As propostas cabem no Início, no Planeador e nos Hábitos.
- **Castigos ou jogo de personagem** (como no Habitica). As flores e o desafio já recompensam sem punir.
- **IA na nuvem e integrações.** Quebram a regra de funcionar offline.
- **Registar por registar.** Newport conta que, sempre que acrescenta peças ao sistema, fica mais ansioso e volta ao simples. Cada proposta deve poupar escrita, não pedir mais.

## Por onde começar

1. Propostas 1 e 2: pequenas, e tiram atrito diário.
2. Proposta 5: dá os dados de que as propostas 6, 8, 9 e 14 precisam.
3. Propostas 7 e 8: criam o hábito de usar a app para decidir.

Para saber se resultou, comparar ao fim de 4 semanas: horas de foco, percentagem das 3 prioridades cumpridas, tarefas atrasadas e número de revisões semanais feitas.

Nota técnica: os campos novos não precisam de índices na base de dados. Têm de entrar também na cópia das tarefas repetidas (`repetir.ts`), e os dois aparelhos devem ser atualizados antes de passar dados.

## Fontes e limites desta análise

### Vídeos (lidos pela transcrição, não vistos)

- Ali Abdaal, [I Ranked Every Productivity Tool From Worst to Best](https://www.youtube.com/watch?v=uRCskQbL1KY). Vende a própria app, a Superfocus.
- Cal Newport, [Cal Newport's Planning System (In Detail)](https://www.youtube.com/watch?v=3FipKTzkTD4) (parte principal).
- Cal Newport, [Secret To Finishing Tasks On Time](https://www.youtube.com/watch?v=X-I2mKcs49s): cortar a lista a metade, duplicar o tempo previsto, planear em várias escalas.
- Liam Porritt, [My Complete Productivity System (2026)](https://www.youtube.com/watch?v=HlAZncF1V6Y) (quase toda). Patrocinado pela Craft.
- Sam Mas, [Why I Stopped Tracking My Habits](https://www.youtube.com/watch?v=nfRZPf_6a1c) (cerca de 80 %).
- Tiago Forte, [4-Step Weekly Review System](https://www.youtube.com/watch?v=zjKUX7sHEGI).

### Repositórios no GitHub (estrelas a 28/12/2026)

| Projeto | Estrelas | O que vale a pena trazer |
|---|---|---|
| [Super Productivity](https://github.com/super-productivity/super-productivity) | 24 983 | Tempo por tarefa, foco, aviso de pausa, revisão do dia |
| [Actual Budget](https://github.com/actualbudget/actual) | 31 091 | Referência de app local primeiro (finanças) |
| [ActivityWatch](https://github.com/ActivityWatch/activitywatch) | 20 257 | Medir o tempo automaticamente (não é possível numa PWA) |
| [Habitica](https://github.com/HabitRPG/habitica) | 14 395 | Gamificação |
| [Loop Habit Tracker](https://github.com/iSoron/uhabits) | 10 560 | Força do hábito, lembretes, horários flexíveis |
| [Vikunja](https://github.com/go-vikunja/vikunja) | 6 497 | Entrada rápida, várias vistas |
| [Table Habit](https://github.com/FriesI23/mhabit) | 1 779 | Hábitos offline com pontuação |

### Especialistas e investigação

- [Gollwitzer e Sheeran, 2006](https://psycnet.apa.org/record/2007-19538-002): planos «se-então», efeito médio a grande (d = 0,65 em 94 testes).
- Harkin e outros, 2016: acompanhar o progresso ajuda a atingir objetivos (d = 0,40 em 138 estudos).
- [Silverman e Barasch, resumo da Universidade do Delaware](https://lerner.udel.edu/seeing-opportunity/lerner-professor-researches-how-streaks-motivate-us/): sequências partidas desmotivam bastante.
- [Masicampo e Baumeister, 2011](https://pubmed.ncbi.nlm.nih.gov/21688924/): fazer um plano concreto reduz os pensamentos sobre o que ficou por acabar.
- [Leroy, resíduo de atenção](https://www.uwb.edu/business/faculty/sophie-leroy/attention-residue): anotar onde se vai antes de mudar de tarefa.
- [Lista oficial da revisão semanal GTD](https://gettingthingsdone.com/wp-content/uploads/2014/10/Weekly_Review_Checklist.pdf).
- [Planeamento diário da Sunsama](https://help.sunsama.com/docs/usage-guides/daily-planning).
- [Lista do feito, Burkeman](https://penguin.co.uk/articles/2021/09/oliver-burkeman-four-thousand-weeks-finish-your-to-do-list) e [princípio do progresso, Amabile](https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity).

### Limites

- Os valores de Gollwitzer e de Harkin vêm de resumos encontrados na pesquisa. Não consegui abrir os artigos originais.
- A investigação mede pessoas em geral, não esta app. As propostas são hipóteses a confirmar com o teu uso.
- Os vídeos são opiniões e experiência pessoal, alguns com interesse comercial.
