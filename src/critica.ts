/**
 * Crítica dos dados de campo de um estrato (LIRAa) ou do município (LIA).
 * Regras: RN-CON-001, RN-CON-002, RN-CON-003, RN-GER-003
 * (liraa-docs/specs/dominio/regras-negocio.md; desvios aprovados na ADR-0010).
 *
 * Recebe o mesmo formato aceito por `Execucao.deserialize`. Campos vazios (null, undefined, "")
 * contam como 0, exceto imóveis inspecionados, que são obrigatórios e maiores que zero.
 */

export interface DadosCampo {
    imoveisInspecionados?: number | string | null;
    quantidadeTerrenoBaldioAegypti?: number | string | null;
    outrosImoveisAegypti?: number | string | null;
    criadouroA1Aegypti?: number | string | null;
    criadouroA2Aegypti?: number | string | null;
    criadouroBAegypti?: number | string | null;
    criadouroCAegypti?: number | string | null;
    criadouroD1Aegypti?: number | string | null;
    criadouroD2Aegypti?: number | string | null;
    criadouroEAegypti?: number | string | null;
    quantidadeTerrenoBaldioAlbopictus?: number | string | null;
    outrosImoveisAlbopictus?: number | string | null;
    criadouroAlbopictus?: number | string | null;
}

export const CAMPOS_DADOS_CAMPO: (keyof DadosCampo)[] = [
    "imoveisInspecionados",
    "quantidadeTerrenoBaldioAegypti",
    "outrosImoveisAegypti",
    "criadouroA1Aegypti",
    "criadouroA2Aegypti",
    "criadouroBAegypti",
    "criadouroCAegypti",
    "criadouroD1Aegypti",
    "criadouroD2Aegypti",
    "criadouroEAegypti",
    "quantidadeTerrenoBaldioAlbopictus",
    "outrosImoveisAlbopictus",
    "criadouroAlbopictus",
];

const DEPOSITOS_AEGYPTI: (keyof DadosCampo)[] = [
    "criadouroA1Aegypti",
    "criadouroA2Aegypti",
    "criadouroBAegypti",
    "criadouroCAegypti",
    "criadouroD1Aegypti",
    "criadouroD2Aegypti",
    "criadouroEAegypti",
];

const preenchido = (v: unknown): boolean => v !== null && v !== undefined && v !== "";

/** Valor numérico de um campo de dados de campo; vazio ou inválido vale 0. */
export const valorCampo = (v: unknown): number => {
    if (!preenchido(v)) {
        return 0;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

/**
 * Lista as pendências dos dados de campo, em linguagem do usuário.
 * Lista vazia significa que os dados conferem.
 */
export const criticarDadosCampo = (dados: DadosCampo): string[] => {
    const criticas: string[] = [];
    if (!preenchido(dados?.imoveisInspecionados) || valorCampo(dados.imoveisInspecionados) <= 0) {
        criticas.push("Informe o número de imóveis inspecionados.");
    }
    if (CAMPOS_DADOS_CAMPO.some((campo) => valorCampo(dados?.[campo]) < 0)) {
        criticas.push("Há valores negativos. Todos os números devem ser 0 ou mais.");
    }

    // RN-CON-001
    const positivosAeg = valorCampo(dados?.quantidadeTerrenoBaldioAegypti) + valorCampo(dados?.outrosImoveisAegypti);
    const depositosAeg = DEPOSITOS_AEGYPTI.reduce((soma, campo) => soma + valorCampo(dados?.[campo]), 0);
    const positivosAlb =
        valorCampo(dados?.quantidadeTerrenoBaldioAlbopictus) + valorCampo(dados?.outrosImoveisAlbopictus);
    const depositosAlb = valorCampo(dados?.criadouroAlbopictus);

    // RN-CON-003 (por espécie), aplicada também ao LIRAa (ADR-0010)
    if (positivosAeg > 0 && depositosAeg < positivosAeg) {
        criticas.push(
            `Aedes aegypti: ${positivosAeg} imóveis positivos, mas só ${depositosAeg} recipientes. ` +
                "Cada imóvel positivo tem ao menos um recipiente — confira A1 a E."
        );
    }
    if (positivosAeg === 0 && depositosAeg > 0) {
        criticas.push(`Aedes aegypti: há ${depositosAeg} recipientes, mas nenhum imóvel positivo.`);
    }
    if (positivosAlb > 0 && depositosAlb < positivosAlb) {
        criticas.push(`Aedes albopictus: ${positivosAlb} imóveis positivos, mas só ${depositosAlb} recipientes.`);
    }
    if (positivosAlb === 0 && depositosAlb > 0) {
        criticas.push(`Aedes albopictus: há ${depositosAlb} recipientes, mas nenhum imóvel positivo.`);
    }
    // RN-CON-002 (combinada, como no programa oficial); só aparece se nenhuma por espécie apareceu
    if (depositosAeg + depositosAlb < positivosAeg + positivosAlb && !criticas.some((c) => c.includes("recipientes"))) {
        criticas.push("O total de recipientes é menor que o total de imóveis positivos.");
    }
    return criticas;
};
