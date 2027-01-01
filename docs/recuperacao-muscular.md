# Quanto tempo demora cada músculo a recuperar

Estudo feito a 1 de janeiro de 2027 para a fadiga muscular da app. Até aqui, todos os músculos usavam 4 dias.

## Conclusão

Há diferenças entre músculos, mas são pequenas e as provas não são iguais para todos. Por isso a app usa só três tempos, em dias inteiros:

| Músculo | Dias | Base | Confiança |
|---|---|---|---|
| Peito | 4 | Depois de 8 séries de supino até à falha, a força ficou abaixo do normal até às 72 h e o trabalho total até às 96 h [1]. Está entre os que mais força perdem [2] | Alta |
| Posteriores | 4 | Força reduzida até ao 3.º dia e amplitude até ao 4.º, em homens treinados [3]. Sofrem mais do que o quadríceps [2, 4, 5] | Alta |
| Lombar | 4 | Meta-análise de 18 estudos: força reduzida nos dias 1 a 3 e, menos, no 4.º [6]. Contra: homens treinados não perderam velocidade no peso morto [7] | Média |
| Quadríceps | 3 | Velocidade no agachamento reduzida até às 72 h [7]. É dos músculos com menos dano [2, 4, 5] | Alta |
| Bíceps | 3 | Força ainda baixa às 24 h e dor até às 72 h, depois de 8 séries de curl [8] | Alta |
| Tríceps | 3 | No supino, trabalho total reduzido às 48 h [1] | Alta |
| Costas | 3 | Perdem menos força do que braços e peito [2] | Média |
| Abdominais | 3 | Perdem menos força do que braços e peito [2] | Média |
| Gémeos | 2 | Perdem menos força do que braços, peito e posteriores [2]. Os 2 dias são uma estimativa: com mais de 200 descidas com carga, a força ainda estava 15 a 25 % abaixo às 24 a 48 h [9] | Baixa |
| Ombros, trapézio, antebraço, oblíquos, glúteos, adutores, abdutores | 3 | Não encontrei estudos que meçam a recuperação deles ao longo de vários dias de treino normal. Ficam com o valor mais comum | Baixa |

## O que pesa tanto ou mais do que o músculo

- **Ir à falha.** Atrasa a recuperação 24 a 48 h, mesmo com o mesmo volume [10].
- **Novidade.** A segunda sessão igual causa muito menos dano. Nos posteriores, a força passou de 3 dias reduzida para 1 [3], e o efeito é parecido em todos os músculos [2].
- **Exercício isolado ou composto.** O bíceps recuperou a força em 24 h depois de remo, mas não depois de curl [8]. Noutro estudo com exercícios diferentes aconteceu o contrário: às 24 h, os compostos tinham perdido mais repetições [11].

A app não conta com estes fatores. Os valores são para um treino exigente; num treino leve ou habitual, o músculo pode estar pronto mais cedo.

## Limites

- As amostras são pequenas (10 a 20 pessoas) e quase só de homens jovens.
- Os estudos que comparam músculos entre si [2, 4, 5] usaram pessoas sem treino e exercício excêntrico, que causa mais dano do que um treino normal. Servem para ordenar os músculos, não para contar os dias.
- Quase todos foram lidos só no resumo. A passagem dos resultados a dias inteiros é uma decisão minha, não um valor publicado.
- Dor e força não recuperam ao mesmo ritmo. Quando os dois existiam, usei o que demorou mais.

Os valores estão em `src/saude/recuperacao.ts`.

## Fontes

1. Ferreira e outros, 2017. [Recovery of pectoralis major and triceps brachii after bench press exercise](https://doi.org/10.1002/mus.25541). 18 homens treinados.
2. Chen e outros, 2019. [Damage and the repeated bout effect of arm, leg, and trunk muscles](https://doi.org/10.1111/sms.13388). 15 homens sedentários, 9 grupos musculares.
3. 2025. [Muscle damage and the repeated-bout effect after a typical Nordic hamstring exercise session](https://doi.org/10.1055/a-2595-3622). 13 homens treinados.
4. Chen e outros, 2011. [Comparison in eccentric exercise-induced muscle damage among four limb muscles](https://doi.org/10.1007/s00421-010-1648-7). 17 homens sedentários.
5. Şenışık e outros, 2021. [Effects of muscle architecture on eccentric exercise induced muscle damage responses](https://doi.org/10.52082/jssm.2021.655). 12 homens sedentários.
6. Ducas e outros, 2026. [The effects of lumbar delayed onset muscle soreness](https://doi.org/10.1002/ejp.70264). 18 estudos, 452 pessoas.
7. Belcher e outros, 2019. [Time course of recovery is similar for the back squat, bench press, and deadlift](https://doi.org/10.1139/apnm-2019-0004). 12 homens bem treinados. Não encontrou diferenças significativas entre os três exercícios.
8. Soares e outros, 2015. [Dissociated time course of muscle damage recovery between single- and multi-joint exercises](https://doi.org/10.1519/jsc.0000000000000899). 16 homens muito treinados.
9. Vasenina e outros, 2026. [Muscle and tendon damage responses after eccentric plantar flexor exercise](https://doi.org/10.1519/jsc.0000000000005319). 20 homens ativos.
10. Morán-Navarro e outros, 2017. [Time course of recovery following resistance training leading or not to failure](https://doi.org/10.1007/s00421-017-3725-7). 10 homens treinados.
11. Korak e outros, 2015. [Resistance training recovery: single vs. multi-joint movements and upper vs. lower body muscles](https://digitalcommons.wku.edu/ijes/vol8/iss1/10). 10 homens.
