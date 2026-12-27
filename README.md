# Life Planner

Planeador, saúde e treino, finanças e viagens numa só app, para iPhone e Windows. Funciona sem internet e sem servidor: os dados ficam no aparelho e passam para outro por ficheiro.

## Publicar

1. No GitHub, cria um repositório **público** e vazio, por exemplo `vida`.
2. Em **Settings → Pages → Source**, escolhe **GitHub Actions**.
3. Envia o código para o ramo `main`. Os testes correm e a app é publicada em `https://<utilizador>.github.io/<repositório>/`.

Quando houver uma versão nova, a app avisa e atualiza quando tocares no aviso. Para voltar à anterior: `git revert HEAD` e `git push`.

## Instalar

- **iPhone:** abre o endereço no Safari, toca em Partilhar e em **Adicionar ao ecrã principal**. Abre a app sempre por esse ícone, porque o Safari guarda os dados à parte.
- **Windows:** abre o endereço no Edge ou no Chrome e escolhe **Instalar** na barra de endereço.

## Passar dados entre aparelhos

1. Num aparelho: **Definições → Exportar tudo**. Guarda o ficheiro num sítio só teu, porque não vai cifrado.
2. No outro: **Definições → Escolher ficheiro**. Vês o que muda antes de confirmar.
3. Para ficarem iguais, faz o mesmo no sentido contrário.

Em cada registo fica a versão com a alteração mais recente. Acerta a hora dos dois aparelhos.

Atualiza a app nos dois aparelhos antes de importar: um ficheiro de uma versão mais recente é recusado. As imagens do quadro de sonhos seguem a mesma escolha que as fotos.

## Desenvolver

```
npm install
npm run dev
npm test
npm run build
```

A pasta `dados-privados` e os ficheiros `*.dados.json` são ignorados pelo Git. Nunca ponhas dados pessoais no repositório.

Mapa e cidades: Natural Earth, domínio público. Imagens dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
