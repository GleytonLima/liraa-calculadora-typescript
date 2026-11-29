import { calcularPercentualCriadouroLevantamento, customRound, formatarDataDDMMYYY } from "./functions";

/**
 * Arquivos para a vigilância (.lira e .lia), no formato do programa oficial.
 * Spec: liraa-docs/specs/funcionalidades/arquivos-svs.md (F-ARQ-001 a F-ARQ-003);
 * regras RN-ARQ-001 a RN-ARQ-005.
 */

/** Resumo serializado do levantamento (saída de `LevantamentoResumo.serialize()`, o mesmo do envio). */
export interface ResumoSVS {
    municipio_uf: string;
    municipio_nome: string;
    municipio_ibge: number | string;
    periodo_inicio: string;
    periodo_fim: string;
    tipo: string;
    dados: {
        iip_aegypti: number | null;
        ib_aegypti: number | null;
        iip_albopictus: number | null;
        ib_albopictus: number | null;
        classificacoes_estrato_iip_aegypti: { quantidade: number; percentual: number; risco: string }[];
        criadouros_aegypti: { quantidade: number; criadouro: { sigla: string } }[];
    };
}

/** Quantidade de linhas dos dois arquivos (RN-ARQ-001, RN-ARQ-004). */
export const LINHAS_ARQUIVO_SVS = 32;

const SIGLAS_CRIADOUROS = ["A1", "A2", "B", "C", "D1", "D2", "E"];
const FAIXAS_RISCO = ["Baixo", "Médio", "Alto"];

/**
 * Formata um número como o programa oficial grava no arquivo (F-ARQ-003): arredondado (RN-GER-001),
 * vírgula decimal e sem zeros à direita (`2,0` → `2`). Nulo (RN-GER-003) vira `0`.
 * @param valor Número a formatar.
 * @param casas Casas decimais: 0 para quantidades, 1 para índices e ITR, 2 para o % de estratos por faixa.
 */
export const formatarNumeroSVS = (valor: number | null | undefined, casas: 0 | 1 | 2): string => {
    const numero = typeof valor === "number" && Number.isFinite(valor) ? customRound(valor, casas) : 0;
    // String() já omite zeros à direita; "-0" não deve aparecer
    return String(numero === 0 ? 0 : numero).replace(".", ",");
};

/**
 * Código IBGE com 6 dígitos, sem o dígito verificador (RN-ARQ-005): `1300029` → `130002`.
 * @param codigo Código do município, com 6 ou 7 dígitos.
 */
export const codigoIBGESeisDigitos = (codigo: number | string): number => {
    const n = Math.trunc(Number(codigo));
    return n >= 1000000 ? Math.trunc(n / 10) : n;
};

/** Período como `dd/mm/aaaa a dd/mm/aaaa` (F-ARQ-003); aceita datas com hora (ISO). */
const formatarPeriodoSVS = (inicio: string, fim: string): string =>
    `${formatarDataDDMMYYY((inicio ?? "").substring(0, 10))} a ${formatarDataDDMMYYY((fim ?? "").substring(0, 10))}`;

/** Quantidade e ITR de A1 a E, alternados e nessa ordem (RN-IND-003). */
const linhasCriadouros = (resumo: ResumoSVS): string[] => {
    const quantidades = SIGLAS_CRIADOUROS.map((sigla) => ({
        criadouro: { sigla },
        quantidade:
            Number(
                (resumo.dados.criadouros_aegypti ?? []).filter((c) => c.criadouro?.sigla?.toUpperCase() === sigla)[0]
                    ?.quantidade
            ) || 0,
    }));
    return calcularPercentualCriadouroLevantamento(quantidades).reduce(
        (linhas: string[], c) =>
            linhas.concat([formatarNumeroSVS(c.quantidade, 0), formatarNumeroSVS(c.percentual ?? 0, 1)]),
        []
    );
};

/** Quantidade e % de estratos de risco baixo, médio e alto (RN-IND-007), com o % em 2 casas como o oficial. */
const linhasRisco = (resumo: ResumoSVS): string[] =>
    FAIXAS_RISCO.reduce((linhas: string[], risco) => {
        const faixa = (resumo.dados.classificacoes_estrato_iip_aegypti ?? []).filter((c) => c.risco === risco)[0];
        return linhas.concat([
            formatarNumeroSVS(faixa?.quantidade ?? 0, 0),
            formatarNumeroSVS(faixa?.percentual ?? 0, 2),
        ]);
    }, []);

const completar = (linhas: string[]): string[] => {
    const completas = linhas.slice();
    while (completas.length < LINHAS_ARQUIVO_SVS) {
        completas.push("");
    }
    return completas;
};

/**
 * Linhas do arquivo `.lira` (RN-ARQ-001, F-ARQ-001), sem quebra de linha.
 * @param resumo Resumo serializado do levantamento LIRAa.
 */
export const gerarLinhasArquivoLira = (resumo: ResumoSVS): string[] =>
    completar([
        "1",
        "30",
        resumo.municipio_nome,
        resumo.municipio_uf,
        formatarNumeroSVS(resumo.dados.iip_aegypti, 1),
        formatarNumeroSVS(resumo.dados.ib_aegypti, 1),
        ...linhasRisco(resumo),
        ...linhasCriadouros(resumo),
        formatarPeriodoSVS(resumo.periodo_inicio, resumo.periodo_fim),
        String(codigoIBGESeisDigitos(resumo.municipio_ibge)),
        formatarNumeroSVS(resumo.dados.iip_albopictus, 1),
        formatarNumeroSVS(resumo.dados.ib_albopictus, 1),
    ]);

/**
 * Linhas do arquivo `.lia` (RN-ARQ-004, F-ARQ-002): o `.lira` sem as 6 linhas de risco.
 * @param resumo Resumo serializado do levantamento LIA.
 */
export const gerarLinhasArquivoLia = (resumo: ResumoSVS): string[] =>
    completar([
        "1",
        "30",
        resumo.municipio_nome,
        resumo.municipio_uf,
        formatarNumeroSVS(resumo.dados.iip_aegypti, 1),
        formatarNumeroSVS(resumo.dados.ib_aegypti, 1),
        ...linhasCriadouros(resumo),
        formatarPeriodoSVS(resumo.periodo_inicio, resumo.periodo_fim),
        String(codigoIBGESeisDigitos(resumo.municipio_ibge)),
        formatarNumeroSVS(resumo.dados.iip_albopictus, 1),
        formatarNumeroSVS(resumo.dados.ib_albopictus, 1),
    ]);

/** Linhas do arquivo do tipo do levantamento: `.lia` no LIA, `.lira` no LIRAa. */
export const gerarLinhasArquivoSVS = (resumo: ResumoSVS): string[] =>
    resumo.tipo === "LIA" ? gerarLinhasArquivoLia(resumo) : gerarLinhasArquivoLira(resumo);

/** Caracteres da faixa 0x80–0x9F do Windows-1252 (as posições sem caractere ficam de fora). */
const WINDOWS_1252_ALTOS: Record<number, number> = {
    0x20ac: 0x80,
    0x201a: 0x82,
    0x0192: 0x83,
    0x201e: 0x84,
    0x2026: 0x85,
    0x2020: 0x86,
    0x2021: 0x87,
    0x02c6: 0x88,
    0x2030: 0x89,
    0x0160: 0x8a,
    0x2039: 0x8b,
    0x0152: 0x8c,
    0x017d: 0x8e,
    0x2018: 0x91,
    0x2019: 0x92,
    0x201c: 0x93,
    0x201d: 0x94,
    0x2022: 0x95,
    0x2013: 0x96,
    0x2014: 0x97,
    0x02dc: 0x98,
    0x2122: 0x99,
    0x0161: 0x9a,
    0x203a: 0x9b,
    0x0153: 0x9c,
    0x017e: 0x9e,
    0x0178: 0x9f,
};

/** Converte texto para Windows-1252; caractere fora da tabela vira `?` (F-ARQ-003). */
export const codificarWindows1252 = (texto: string): Uint8Array => {
    // Nomes com acento decomposto (a + ~) viram a forma composta (ã), que existe no Windows-1252.
    const normalizar = (texto as any).normalize;
    const composto: string = normalizar ? normalizar.call(texto, "NFC") : texto;
    const bytes: number[] = [];
    for (let i = 0; i < composto.length; i++) {
        const codigo = composto.charCodeAt(i);
        if (codigo >= 0xd800 && codigo <= 0xdbff) {
            // par substituto (fora do plano básico): um caractere só, que vira "?"
            i++;
            bytes.push(0x3f);
        } else if (codigo <= 0x7f || (codigo >= 0xa0 && codigo <= 0xff)) {
            bytes.push(codigo);
        } else {
            bytes.push(WINDOWS_1252_ALTOS[codigo] ?? 0x3f);
        }
    }
    return new Uint8Array(bytes);
};

/**
 * Bytes do arquivo: Windows-1252, sem BOM, CRLF depois de cada linha, inclusive as vazias (RN-ARQ-002).
 * @param linhas Linhas geradas por `gerarLinhasArquivoLira` ou `gerarLinhasArquivoLia`.
 */
export const codificarArquivoSVS = (linhas: string[]): Uint8Array =>
    codificarWindows1252(linhas.map((l) => `${l}\r\n`).join(""));

/** Nome do arquivo: `<Município>-<UF>.lira` ou `.lia`, com o nome como no cadastro (RN-ARQ-003). */
export const nomeArquivoSVS = (resumo: ResumoSVS): string =>
    `${resumo.municipio_nome}-${resumo.municipio_uf}.${resumo.tipo === "LIA" ? "lia" : "lira"}`;
