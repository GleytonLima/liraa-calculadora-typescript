# AGENTS.md — liraa-calculadora-typescript

Biblioteca TypeScript com as regras de cálculo do LIRAa/LIA: tipo de levantamento, plano
amostral, sorteio de quarteirões, índices (IIP, IB, ITR) e classificação de risco. É consumida
pelo `liraa-app` como dependência npm.

## Antes de mudar qualquer coisa, leia o liraa-docs

As specs, as regras de negócio e as decisões de arquitetura **não** ficam neste repositório. A fonte
de verdade é o repositório **liraa-docs**:

- Local: `../liraa-docs` (mesma pasta-mãe deste repositório)
- GitHub: https://github.com/GleytonLima/liraa-docs

Leia, nesta ordem:

1. `liraa-docs/specs/README.md` — como as specs e os IDs `RN-*` funcionam;
2. `liraa-docs/specs/dominio/` — as regras de negócio. **Este repositório é a implementação de
   referência delas** ([ADR-0004](https://github.com/GleytonLima/liraa-docs/blob/main/adr/0004-regras-de-calculo-em-biblioteca-separada.md));
3. `liraa-docs/adr/README.md` — decisões já tomadas, que não devem ser reabertas sem nova ADR;
4. `liraa-docs/sistema-oficial/` — evidências do programa oficial, que é a referência quando o
   manual é omisso ([ADR-0009](https://github.com/GleytonLima/liraa-docs/blob/main/adr/0009-sistema-oficial-como-oraculo-das-regras.md)).

## Regras de trabalho

- Spec primeiro: mudança de comportamento começa com PR no `liraa-docs`, depois teste aqui,
  depois código.
- Todo teste de regra cita o ID no nome: `it("RN-AMO-001: ...")`.
- Se o código diverge da spec, a spec vale. Aponte a divergência em vez de "corrigir" a spec.
- Arredondamentos importam: os resultados precisam bater com o Sistema LIRAa/LIA oficial.

## Comandos

```bash
npm ci
npm test        # jest com cobertura
npm run lint    # tslint
npm run build   # tsc -> lib/
```

Cuidado: `npm version` roda `git push && git push --tags` (script `postversion`). Não rode sem
autorização explícita.

## Mapa do código

- `src/functions.ts` — funções puras de cálculo (amostra, índices, risco, PDFs)
- `src/critica.ts` — crítica dos dados de campo (RN-CON)
- `src/lia.ts` — índices e resumo do LIA
- `src/arquivos-svs.ts` — arquivos `.lira` e `.lia` para o sistema oficial (RN-ARQ)
- `src/sorteioquarteiraoinicial.ts` — sorteio do quarteirão inicial (RN-SOR-001)
- `src/idioma.ts` — mensagens e PDFs em pt, es e en (ADR-0015)
- `src/models.ts` — classes de domínio (`Levantamento`, `Estrato`, `LevantamentoResumo`...)
- `src/__tests__/` — testes
- `docs/` — documentação TypeDoc, gerada por `npm run docs` e publicada no GitHub Pages pelo workflow `docs.yml` a cada push na main (fora do git)
