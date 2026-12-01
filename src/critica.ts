/**
 * Crítica dos dados de campo de um estrato (LIRAa) ou do município (LIA).
 * Regras: RN-CON-001, RN-CON-002, RN-CON-003, RN-GER-003
 * (liraa-docs/specs/dominio/regras-negocio.md; desvios aprovados na ADR-0010).
 *
 * Recebe o mesmo formato aceito por `Execucao.deserialize`. Campos vazios (null, undefined, "")
 * contam como 0, exceto imóveis inspecionados, que são obrigatórios e maiores que zero.
 */
import { Idioma, traduzir } from "./idioma";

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

/** Textos da crítica nos três idiomas (spec idiomas.md, F-IDI-002). */
const MENSAGENS = {
    semInspecionados: (): Record<Idioma, string> => ({
        pt: "Informe o número de imóveis inspecionados.",
        es: "Indique el número de inmuebles inspeccionados.",
        en: "Enter the number of properties inspected.",
    }),
    negativos: (): Record<Idioma, string> => ({
        pt: "Há valores negativos. Todos os números devem ser 0 ou mais.",
        es: "Hay valores negativos. Todos los números deben ser 0 o más.",
        en: "There are negative values. All numbers must be 0 or more.",
    }),
    poucosRecipientes: (
        especie: string,
        positivos: number,
        depositos: number,
        detalhe: boolean
    ): Record<Idioma, string> => ({
        pt:
            `${especie}: ${positivos} imóveis positivos, mas só ${depositos} recipientes.` +
            (detalhe ? " Cada imóvel positivo tem ao menos um recipiente — confira A1 a E." : ""),
        es:
            `${especie}: ${positivos} inmuebles positivos, pero solo ${depositos} recipientes.` +
            (detalhe ? " Cada inmueble positivo tiene al menos un recipiente — revise de A1 a E." : ""),
        en:
            `${especie}: ${positivos} positive properties, but only ${depositos} containers.` +
            (detalhe ? " Each positive property has at least one container — check A1 to E." : ""),
    }),
    recipientesSemPositivos: (especie: string, depositos: number): Record<Idioma, string> => ({
        pt: `${especie}: há ${depositos} recipientes, mas nenhum imóvel positivo.`,
        es: `${especie}: hay ${depositos} recipientes, pero ningún inmueble positivo.`,
        en: `${especie}: there are ${depositos} containers, but no positive property.`,
    }),
    totalRecipientes: (): Record<Idioma, string> => ({
        pt: "O total de recipientes é menor que o total de imóveis positivos.",
        es: "El total de recipientes es menor que el total de inmuebles positivos.",
        en: "The total of containers is lower than the total of positive properties.",
    }),
};

/**
 * Lista as pendências dos dados de campo, em linguagem do usuário, no idioma pedido (padrão:
 * português). Lista vazia significa que os dados conferem.
 */
export const criticarDadosCampo = (dados: DadosCampo, idioma?: Idioma): string[] => {
    const criticas: string[] = [];
    const t = (textos: Record<Idioma, string>) => criticas.push(traduzir(idioma, textos));
    if (!preenchido(dados?.imoveisInspecionados) || valorCampo(dados.imoveisInspecionados) <= 0) {
        t(MENSAGENS.semInspecionados());
    }
    if (CAMPOS_DADOS_CAMPO.some((campo) => valorCampo(dados?.[campo]) < 0)) {
        t(MENSAGENS.negativos());
    }

    // RN-CON-001
    const positivosAeg = valorCampo(dados?.quantidadeTerrenoBaldioAegypti) + valorCampo(dados?.outrosImoveisAegypti);
    const depositosAeg = DEPOSITOS_AEGYPTI.reduce((soma, campo) => soma + valorCampo(dados?.[campo]), 0);
    const positivosAlb =
        valorCampo(dados?.quantidadeTerrenoBaldioAlbopictus) + valorCampo(dados?.outrosImoveisAlbopictus);
    const depositosAlb = valorCampo(dados?.criadouroAlbopictus);

    // RN-CON-003 (por espécie), aplicada também ao LIRAa (ADR-0010)
    let criticaPorEspecie = false;
    if (positivosAeg > 0 && depositosAeg < positivosAeg) {
        t(MENSAGENS.poucosRecipientes("Aedes aegypti", positivosAeg, depositosAeg, true));
        criticaPorEspecie = true;
    }
    if (positivosAeg === 0 && depositosAeg > 0) {
        t(MENSAGENS.recipientesSemPositivos("Aedes aegypti", depositosAeg));
        criticaPorEspecie = true;
    }
    if (positivosAlb > 0 && depositosAlb < positivosAlb) {
        t(MENSAGENS.poucosRecipientes("Aedes albopictus", positivosAlb, depositosAlb, false));
        criticaPorEspecie = true;
    }
    if (positivosAlb === 0 && depositosAlb > 0) {
        t(MENSAGENS.recipientesSemPositivos("Aedes albopictus", depositosAlb));
        criticaPorEspecie = true;
    }
    // RN-CON-002 (combinada, como no programa oficial); só aparece se nenhuma por espécie apareceu
    if (depositosAeg + depositosAlb < positivosAeg + positivosAlb && !criticaPorEspecie) {
        t(MENSAGENS.totalRecipientes());
    }
    return criticas;
};
