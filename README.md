[![Node.js CI](https://github.com/GleytonLima/liraa-calculadora-typescript/actions/workflows/node.js.yml/badge.svg)](https://github.com/GleytonLima/liraa-calculadora-typescript/actions/workflows/node.js.yml) [![Coverage Status](https://coveralls.io/repos/github/GleytonLima/liraa-calculadora-typescript/badge.svg?branch=main)](https://coveralls.io/github/GleytonLima/liraa-calculadora-typescript?branch=main) [![Mutation testing badge](https://img.shields.io/endpoint?style=flat&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2FGleytonLima%2Fliraa-calculadora-typescript%2Fmain)](https://dashboard.stryker-mutator.io/reports/github.com/GleytonLima/liraa-calculadora-typescript/main)

# LIRAa Calculadora

LIRAa Calculadora é uma biblioteca TypeScript de código aberto que permite calcular o índice de infestação do mosquito Aedes aegypti em um determinado local, de acordo com o método estabelecido pelo Ministério da Saúde. É usada pelo
[LIRAa App](https://liraa.maolabs.com.br) e implementa as regras de negócio documentadas no
[liraa-docs](https://gleytonlima.github.io/liraa-docs/) (IDs `RN-*`).

Além dos índices (IIP, IB) e do plano amostral do LIRAa e do LIA, a biblioteca faz a crítica dos
dados de campo, o sorteio dos quarteirões, os PDFs e os arquivos `.lira`/`.lia` para o sistema
oficial, com mensagens em português, espanhol e inglês.

# Instalação

Para instalar a biblioteca, basta executar o seguinte comando:

```
npm install liraa-calculadora-typescript
```

# Uso

Consulte a [documentação](https://gleytonlima.github.io/liraa-calculadora-typescript/), gerada com o [TypeDoc](https://github.com/TypeStrong/typedoc) e atualizada a cada push na `main`, para detalhes do uso

# Contribuindo

Contribuições são bem-vindas! Se você quiser melhorar esta biblioteca, basta abrir uma issue ou pull request no GitHub.

Antes de enviar sua contribuição, leia o [AGENTS.md](AGENTS.md): a regra muda primeiro na spec do
liraa-docs, e cada teste cita o ID da regra (`RN-*`).

# Licença

Esta biblioteca é distribuída sob a licença MIT. Consulte o arquivo LICENSE para obter mais informações.

## Testes

```bash
npm test          # Jest, com cobertura
npx stryker run   # testes de mutação (Stryker)
```

A cobertura atual e a nota de mutação estão nos selos no topo desta página (Coveralls e Stryker
Dashboard, atualizados pelo CI a cada push na `main`).

## Dependências

Este projeto utiliza as seguintes bibliotecas open-source:

-   [jsPDF](https://github.com/MrRio/jsPDF) (versão ^2.5.1) - Biblioteca para criação de arquivos PDF usando JavaScript, desenvolvida por [James Hall](https://github.com/MrRio) e [outros colaboradores](https://github.com/MrRio/jsPDF/graphs/contributors).
-   [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) (versão ^3.5.25) - Plugin para adicionar tabelas ao jsPDF, desenvolvido por [Simon Bengtsson](https://github.com/simonbengtsson) e [outros colaboradores](https://github.com/simonbengtsson/jsPDF-AutoTable/graphs/contributors).
