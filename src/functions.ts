import jsPDF from "jspdf";
import { Idioma, formatarDataIdioma, traduzir } from "./idioma";
import {
    EstratoResumo,
    ClassificacaoEstratoIIP,
    CriadouroLevantamento,
    Municipio,
    TipoLevantamento,
    Bairro,
    BairroAmostra,
    Estrato,
    DadosAmostraEstrato,
    Levantamento,
} from "./models";
import { calcularQuarteiraoInicial } from "./sorteioquarteiraoinicial";

/**
 * Calcula o Índice de Infestação Predial (IIP) com base no número total de imóveis e no número de imóveis com Aedes aegypti.
 * @param {number} qtdeImoveisTotal - Número total de imóveis no levantamento.
 * @param {number} qtdeImoveisComAedes - Número de imóveis com Aedes aegypti no levantamento.
 * Sem imóveis inspecionados, retorna 0 (RN-GER-003).
 * @returns {number} O valor do IIP calculado.
 */
export const calcularIIP = (qtdeImoveisTotal: number, qtdeImoveisComAedes: number): number =>
    qtdeImoveisComAedes && qtdeImoveisTotal > 0 ? customRound((qtdeImoveisComAedes / qtdeImoveisTotal) * 100, 1) : 0;

/**
 * Calcula o Índice de Breteau (IB).
 * @param {number} qtdeImoveisTotal - a quantidade total de imóveis na área.
 * @param {number} qtdRecepientesPositivos - a quantidade de recipientes positivos para o mosquito Aedes aegypti.
 * Sem imóveis inspecionados, retorna 0 (RN-GER-003).
 * @returns {number} o valor do Índice de Breteau calculado.
 */
export const calcularIB = (qtdeImoveisTotal: number, qtdRecepientesPositivos: number): number =>
    qtdRecepientesPositivos && qtdeImoveisTotal > 0
        ? customRound((qtdRecepientesPositivos / qtdeImoveisTotal) * 100, 1)
        : 0;

/** Faixa de risco pelo IIP de Ae. aegypti (RN-IND-006). */
export type RiscoIIP = "Baixo" | "Médio" | "Alto";

/**
 * Classifica o IIP em faixa de risco (RN-IND-006), com o índice arredondado a 1 casa antes de comparar
 * (RN-GER-002): até 0,9 Baixo; de 1,0 a 3,9 Médio; 4,0 ou mais Alto. Sem IIP (RN-GER-003), nulo.
 * @param iip Índice de infestação predial de Ae. aegypti.
 */
export const classificarRiscoIIP = (iip: number | null | undefined): RiscoIIP | null => {
    if (typeof iip !== "number" || !Number.isFinite(iip)) {
        return null;
    }
    const arredondado = customRound(iip, 1);
    if (arredondado < 1) {
        return "Baixo";
    }
    return arredondado < 4 ? "Médio" : "Alto";
};

/**
 * Classifica os estratos segundo o índice de infestação predial (IIP).
 * @param {EstratoResumo[]} estratos - Array de objetos EstratoResumo contendo informações sobre os estratos.
 * @returns {ClassificacaoEstratoIIP[]} Array de objetos ClassificacaoEstratoIIP contendo informações sobre a classificação de risco dos estratos segundo o IIP.
 */
export const classificarEstratosSegundoIIP = (estratos: EstratoResumo[]): ClassificacaoEstratoIIP[] => {
    // RN-GER-003: estrato sem IIP (sem imóveis inspecionados) conta no total, mas não entra em faixa.
    const comIIP = estratos.filter((e) => typeof e.iip === "number" && Number.isFinite(e.iip));
    const percentual = (quantidade: number) => (estratos.length ? (quantidade / estratos.length) * 100 : 0);
    const estratosRiscoBaixo = comIIP.filter((e) => classificarRiscoIIP(e.iip) === "Baixo");
    const estratosRiscoMedio = comIIP.filter((e) => classificarRiscoIIP(e.iip) === "Médio");
    const estratosRiscoAlto = comIIP.filter((e) => classificarRiscoIIP(e.iip) === "Alto");
    const classificacaoRiscoBaixo: ClassificacaoEstratoIIP = {
        ordem: 1,
        quantidade: estratosRiscoBaixo.length,
        percentual: percentual(estratosRiscoBaixo.length),
        risco: "Baixo",
    };
    const classificacaoRiscoMedio: ClassificacaoEstratoIIP = {
        ordem: 2,
        quantidade: estratosRiscoMedio.length,
        percentual: percentual(estratosRiscoMedio.length),
        risco: "Médio",
    };
    const classificacaoRiscoAlto: ClassificacaoEstratoIIP = {
        ordem: 3,
        quantidade: estratosRiscoAlto.length,
        percentual: percentual(estratosRiscoAlto.length),
        risco: "Alto",
    };
    return [classificacaoRiscoBaixo, classificacaoRiscoMedio, classificacaoRiscoAlto];
};

/**
 * Arredonda um número para um número específico de casas decimais.
 *
 * @param {number} value O valor a ser arredondado.
 * @param {number} precision O número de casas decimais a serem consideradas.
 * @returns {number} O valor arredondado.
 */
export const customRound = (value: number, precision: number) => {
    const multiplier = 10 ** (precision || 0);
    return Math.round(value * multiplier) / multiplier;
};

/**
 * Calcula o percentual de cada criadouro em relação ao total de criadouros levantados.
 * @param criadouroLevantamentos - uma lista de objetos do tipo CriadouroLevantamento contendo a quantidade de cada criadouro levantado.
 * @returns uma lista de objetos do tipo CriadouroLevantamento com o percentual de cada criadouro em relação ao total de criadouros levantados.
 */
export const calcularPercentualCriadouroLevantamento = (
    criadouroLevantamentos: CriadouroLevantamento[]
): CriadouroLevantamento[] => {
    const totalCriadouros = criadouroLevantamentos.reduce(
        (quantidadeAcumulada, criadouro) => quantidadeAcumulada + criadouro.quantidade,
        0
    );
    return criadouroLevantamentos.map((criadouro) => ({
        ...criadouro,
        percentual: totalCriadouros ? customRound((criadouro.quantidade / totalCriadouros) * 100, 1) : 0,
    }));
};

/**
 * Função que calcula o tipo de levantamento a ser realizado de acordo com a quantidade de imóveis do município informado.
 * Se a quantidade for menor ou igual a 1999, o levantamento será do tipo LIA (Levantamento de Índice Amostral).
 * Caso contrário, o levantamento será do tipo LIRAa (Levantamento de Índice Rápido do Aedes aegypti).
 * @param municipio O objeto que representa o município a ser avaliado.
 * @returns O objeto que contém o nome do tipo de levantamento a ser realizado.
 */
export const calcularTipoLevantamentoDadoMunicipio = (municipio: Municipio): TipoLevantamento => {
    if (municipio.quantidadeImoveis <= 1999) {
        return {
            nome: "LIA",
        };
    }
    return {
        nome: "LIRAa",
    };
};

/**
 * Sorteio sistemático contínuo dos quarteirões de um estrato (RN-SOR-003, RN-SOR-004).
 * Os quarteirões de cada bairro são numerados a partir de 1 e os bairros são percorridos na ordem
 * de cadastro como uma sequência única: a sobra de um bairro vira o início do seguinte. As posições
 * são truncadas e a posição igual ao número de quarteirões do bairro é incluída. Bairro sem
 * quarteirão sorteado fica com a lista vazia ("Não levantar") e desconta seus quarteirões do início
 * (desvio aprovado na ADR-0010).
 * @param bairros - Bairros do estrato, na ordem do sorteio.
 * @param quarteiraoInicial - Quarteirão inicial sorteado (inteiro, RN-SOR-001).
 * @param intervalo - Intervalo amostral (RN-AMO-006).
 * @returns Bairros com os quarteirões sorteados.
 */
export const calcularBairrosAmostra = (
    bairros: Bairro[],
    quarteiraoInicial: number,
    intervalo: number
): BairroAmostra[] => {
    let inicio = Math.max(1, Math.trunc(quarteiraoInicial));
    return bairros.map((bairro) => {
        const total = Number(bairro.quantidadeQuarteiroes) || 0;
        if (!(intervalo > 0) || inicio > total) {
            inicio = Math.max(1, inicio - total);
            return { bairro, quarteiroesSorteados: [] };
        }
        const quarteiroesSorteados = [inicio];
        let atual = inicio;
        for (;;) {
            atual = atual + intervalo;
            if (atual > total) {
                break;
            }
            quarteiroesSorteados.push(Math.trunc(atual));
        }
        inicio = customRound(atual - total, 0) || 1;
        return { bairro, quarteiroesSorteados };
    });
};

/** Situação da conferência de um estrato (RN-SOR-005, RN-AMO-008). */
export interface ConferenciaEstrato {
    /** Número de quarteirões do estrato informado pelo usuário. */
    quarteiroesEstrato: number;
    /** Soma dos quarteirões dos bairros. */
    somaQuarteiroesBairros: number;
    /** Quarteirões que devem compor a amostra (Qa). */
    quarteiroesAmostra: number;
    /** Quarteirões efetivamente sorteados. */
    quarteiroesSorteados: number;
    /** Alertas em linguagem do usuário; vazio = estrato confere. */
    alertas: string[];
    /** Os mesmos alertas com um código estável, para decidir por código e não pelo texto. */
    itens: AlertaEstrato[];
}

/** Código de cada alerta de estrato (independe do idioma). */
export type CodigoAlertaEstrato = "soma-bairros" | "sorteio" | "estrato-grande" | "estrato-pequeno";

export interface AlertaEstrato {
    codigo: CodigoAlertaEstrato;
    texto: string;
}

/** Alertas de composição com código (RN-AMO-008). */
const itensComposicaoEstrato = (quantidadeImoveis: number, idioma?: Idioma): AlertaEstrato[] => {
    if (!(quantidadeImoveis > 0)) {
        return [];
    }
    if (quantidadeImoveis > 12000) {
        return [
            {
                codigo: "estrato-grande",
                texto: traduzir(idioma, {
                    pt: "Estratos devem ter até 12.000 imóveis (ideal: cerca de 9.000). Considere dividir este estrato.",
                    es: "Los estratos deben tener hasta 12.000 inmuebles (ideal: cerca de 9.000). Considere dividir este estrato.",
                    en: "Strata should have up to 12,000 properties (ideally about 9,000). Consider splitting this stratum.",
                }),
            },
        ];
    }
    if (quantidadeImoveis < 2000) {
        return [
            {
                codigo: "estrato-pequeno",
                texto: traduzir(idioma, {
                    pt: "Estratos devem ter ao menos 2.000 imóveis. Considere juntar com um estrato vizinho.",
                    es: "Los estratos deben tener al menos 2.000 inmuebles. Considere unirlo a un estrato vecino.",
                    en: "Strata should have at least 2,000 properties. Consider merging it with a neighboring stratum.",
                }),
            },
        ];
    }
    return [];
};

/** Alerta de composição recomendada do estrato (RN-AMO-008). */
export const alertasComposicaoEstrato = (quantidadeImoveis: number, idioma?: Idioma): string[] =>
    itensComposicaoEstrato(quantidadeImoveis, idioma).map((a) => a.texto);

/**
 * Confere um estrato: soma dos bairros contra o total informado, sorteados contra a amostra e
 * composição recomendada (RN-SOR-005, RN-AMO-008). Não bloqueia; só alerta.
 */
export const conferirEstrato = (estrato: Estrato, idioma?: Idioma): ConferenciaEstrato => {
    const quarteiroesEstrato = estrato.extrairQuantidadeQuarteiroes();
    const somaQuarteiroesBairros = estrato.extrairSomaQuarteiroesBairros();
    const quarteiroesAmostra = estrato.dadosAmostra?.quantidadeQuarteiroes ?? 0;
    const quarteiroesSorteados = (estrato.dadosAmostra?.bairros ?? []).reduce(
        (soma, b) => soma + (b.quarteiroesSorteados?.length ?? 0),
        0
    );
    const itens: AlertaEstrato[] = [];
    if (somaQuarteiroesBairros !== quarteiroesEstrato) {
        itens.push({
            codigo: "soma-bairros",
            texto: traduzir(idioma, {
                pt: `A soma dos quarteirões dos bairros (${somaQuarteiroesBairros}) é diferente do total do estrato (${quarteiroesEstrato}).`,
                es: `La suma de las manzanas de los barrios (${somaQuarteiroesBairros}) es diferente del total del estrato (${quarteiroesEstrato}).`,
                en: `The sum of the neighborhoods' blocks (${somaQuarteiroesBairros}) differs from the stratum total (${quarteiroesEstrato}).`,
            }),
        });
    }
    if (estrato.dadosAmostra?.bairros?.length && quarteiroesSorteados !== quarteiroesAmostra) {
        itens.push({
            codigo: "sorteio",
            texto: traduzir(idioma, {
                pt: `Foram sorteados ${quarteiroesSorteados} quarteirões, mas a amostra prevê ${quarteiroesAmostra}. Confira os bairros e refaça o sorteio.`,
                es: `Se sortearon ${quarteiroesSorteados} manzanas, pero la muestra prevé ${quarteiroesAmostra}. Revise los barrios y rehaga el sorteo.`,
                en: `${quarteiroesSorteados} blocks were drawn, but the sample calls for ${quarteiroesAmostra}. Check the neighborhoods and redo the draw.`,
            }),
        });
    }
    itens.push(...itensComposicaoEstrato(estrato.quantidadeImoveis, idioma));
    const alertas = itens.map((a) => a.texto);
    return { quarteiroesEstrato, somaQuarteiroesBairros, quarteiroesAmostra, quarteiroesSorteados, alertas, itens };
};

/**
 * Essa função recebe como entrada a quantidade total de imóveis em um determinado município ou região,
 * e retorna o número de imóveis que devem ser programados para inspeção. O objetivo é garantir que a
 * amostra seja representativa e proporcional ao tamanho da população de imóveis.
 * O cálculo é feito de acordo com a fórmula proposta pelo Ministério da Saúde para os programas de
 * vigilância entomológica em áreas com presença do mosquito Aedes aegypti. A fórmula leva em consideração a
 * quantidade total de imóveis e retorna um número de imóveis que deve ser inspecionado para garantir
 * a efetividade do programa.
 * Se a quantidade total de imóveis for menor que 8100, a fórmula usada é 250/(1+250/n), onde n é
 *  a quantidade total de imóveis. Se a quantidade total de imóveis for maior ou igual a 8100, a
 * fórmula usada é 450/(1+450/n). O resultado é então arredondado para o número inteiro mais próximo,
 * já que a amostra deve ser composta por um número inteiro de imóveis.
 *
 * @param quantidadeImoveis A quantidade total de imóveis no município ou região.
 * @returns A quantidade de imóveis que serão programados para inspeção.
 */
export const calcularQuantidadeImoveisProgramados = (quantidadeImoveis: number): number => {
    if (quantidadeImoveis < 8100) {
        return customRound(250 / (1 + 250 / quantidadeImoveis), 0);
    }
    return customRound(450 / (1 + 450 / quantidadeImoveis), 0);
};

/**
 * Calcula a estimativa de quantidade de imóveis por quarteirão.
 * @param quantidadeImoveis Quantidade total de imóveis na área.
 * @param quantidadeQuarteiros Quantidade total de quarteirões na área.
 * Arredonda sempre para cima, como o Sistema LIRAa/LIA (RN-AMO-003).
 * @returns A estimativa de quantidade de imóveis por quarteirão.
 */
export const calcularEstimativaImoveisPorQuarteirao = (
    quantidadeImoveis: number,
    quantidadeQuarteiros: number
): number => Math.ceil(customRound(quantidadeImoveis / quantidadeQuarteiros, 2));

/**
 * Recebe como parâmetros a quantidade de imóveis em um determinado estrato, a quantidade
 * de imóveis programados para serem inspecionados, e a estimativa de imóveis por quarteirão.
 * A função retorna a quantidade de quarteirões necessários para compor a amostra de inspeção,
 * considerando a quantidade de imóveis programados e a estimativa de imóveis por quarteirão.
 * Se a quantidade de imóveis no estrato é menor que 8100, devem ser inspecionados 20% dos imóveis
 * Caso contrário, devem ser inspecionados 50% dos imóveis.
 * @param quantidadeImoveisEstrato A quantidade de imóveis do estrato.
 * @param quantidadeImoveisProgramados A quantidade de imóveis a serem programados para inspeção.
 * @param estimativaImoveisPorQuarteirao A estimativa da quantidade de imóveis por quarteirão.
 * @returns A quantidade de quarteirões que devem ser sorteados para compor a amostra do estrato.
 */
export const calcularQuantidadeQuarteiroesComposicaoAmostra = (
    quantidadeImoveisEstrato: number,
    quantidadeImoveisProgramados: number,
    estimativaImoveisPorQuarteirao: number
): number => {
    if (quantidadeImoveisEstrato < 8100) {
        return customRound(quantidadeImoveisProgramados / (estimativaImoveisPorQuarteirao / 2), 0);
    }
    return customRound(quantidadeImoveisProgramados / (estimativaImoveisPorQuarteirao / 5), 0);
};

/**
 * Calcula o intervalo de quarteirões entre as amostras.
 * @param quantidadeQuarteiroesTotal A quantidade total de quarteirões do município.
 * @param quantidadeQuarteiroesAmostra A quantidade de quarteirões que compõem a amostra.
 * @returns O intervalo entre os quarteirões amostrados.
 */
export const calcularIntervaloQuarteiroes = (
    quantidadeQuarteiroesTotal: number,
    quantidadeQuarteiroesAmostra: number
) => customRound(quantidadeQuarteiroesTotal / quantidadeQuarteiroesAmostra, 5);

/**
 * Calcula os dados da amostra de um estrato.
 * @param estrato - Estrato para o qual serão calculados os dados da amostra.
 * @returns @see DadosAmostraEstrato contendo a quantidade de imóveis programados, estimativa de imóveis por quarteirão,
 * quantidade de quarteirões da composição da amostra, percentual de quarteirões da composição da amostra,
 * intervalo de quarteirões e bairros da amostra.
 */
export const calcularDadosAmostraEstrato = (estrato: Estrato): DadosAmostraEstrato => {
    const plano = calcularPlanoAmostralEstrato(estrato);
    return sortearQuarteiroesEstrato(estrato, plano);
};

/**
 * Calcula o plano amostral do estrato sem sortear (RN-AMO-001 a RN-AMO-006): imóveis programados,
 * estimativa de imóveis por quarteirão, quarteirões da amostra, percentual e intervalo. O quarteirão
 * inicial fica 0 e a lista de bairros sorteados vazia até o sorteio.
 * @param estrato - Estrato com imóveis e quarteirões.
 */
export const calcularPlanoAmostralEstrato = (estrato: Estrato): DadosAmostraEstrato => {
    const qtdeQuarteiroesEstrato = estrato.extrairQuantidadeQuarteiroes();
    const quantidadeImoveisProgramados = calcularQuantidadeImoveisProgramados(estrato.quantidadeImoveis);
    if (!(qtdeQuarteiroesEstrato > 0) || !(estrato.quantidadeImoveis > 0)) {
        return {
            quantidadeImoveisProgramados: estrato.quantidadeImoveis > 0 ? quantidadeImoveisProgramados : 0,
            estimativaImoveisPorQuarteirao: 0,
            quantidadeQuarteiroes: 0,
            percentualQuarteiroes: 0,
            intervaloQuarteiroes: 0,
            quarteiraoInicial: 0,
            bairros: [],
        };
    }
    const estimativaImoveisPorQuarteirao = calcularEstimativaImoveisPorQuarteirao(
        estrato.quantidadeImoveis,
        qtdeQuarteiroesEstrato
    );
    const quantidadeQuarteiroesComposicaoAmostra = calcularQuantidadeQuarteiroesComposicaoAmostra(
        estrato.quantidadeImoveis,
        quantidadeImoveisProgramados,
        estimativaImoveisPorQuarteirao
    );
    const percentualQuarteiroes = customRound(
        (quantidadeQuarteiroesComposicaoAmostra / qtdeQuarteiroesEstrato) * 100,
        1
    );
    const intervaloQuarteiroes = calcularIntervaloQuarteiroes(
        qtdeQuarteiroesEstrato,
        quantidadeQuarteiroesComposicaoAmostra
    );
    return {
        quantidadeImoveisProgramados,
        estimativaImoveisPorQuarteirao,
        quantidadeQuarteiroes: quantidadeQuarteiroesComposicaoAmostra,
        percentualQuarteiroes,
        intervaloQuarteiroes,
        quarteiraoInicial: 0,
        bairros: [],
    };
};

/**
 * Sorteia o quarteirão inicial e os quarteirões de cada bairro (RN-SOR-001, RN-SOR-003).
 * @param estrato - Estrato com os bairros na ordem do sorteio.
 * @param plano - Plano amostral do estrato (ver calcularPlanoAmostralEstrato).
 * @param quarteiraoInicial - Opcional: quarteirão inicial já sorteado (para refazer com o mesmo início).
 */
export const sortearQuarteiroesEstrato = (
    estrato: Estrato,
    plano: DadosAmostraEstrato,
    quarteiraoInicial?: number
): DadosAmostraEstrato => {
    if (!(plano.intervaloQuarteiroes > 0)) {
        return { ...plano, quarteiraoInicial: 0, bairros: [] };
    }
    const inicio = quarteiraoInicial ?? calcularQuarteiraoInicial(plano.intervaloQuarteiroes);
    const bairros = calcularBairrosAmostra(estrato.bairros ?? [], inicio, plano.intervaloQuarteiroes);
    return { ...plano, quarteiraoInicial: inicio, bairros };
};

/**
 * Adiciona cabeçalhos em todas as páginas do documento PDF.
 * @param doc - O objeto de documento PDF ao qual os cabeçalhos serão adicionados.
 * @param titulo - O título a ser exibido nos cabeçalhos.
 * @param levantamento - O objeto de levantamento contendo as informações do município e período do levantamento.
 */
export const addHeaders = (doc: any, titulo: any, levantamento: Levantamento, idioma?: Idioma, aviso?: string) => {
    const pageCount = doc.getNumberOfPages();
    const posYTexto = 12;
    doc.setFont("helvetica");
    doc.setFontSize(12);
    const a = traduzir(idioma, { pt: "a", es: "a", en: "to" });
    const periodo = `${formatarDataIdioma(levantamento.periodoInicio, idioma)} ${a} ${formatarDataIdioma(
        levantamento.periodoFim,
        idioma
    )}`;
    // Município e período juntos, alinhados à direita: nomes longos fora do Brasil (ex.: "Distrito
    // Central/Francisco Morazán") não encavalam no período nem no título.
    const local = `${levantamento.municipio.municipioNome}/${levantamento.municipio.municipioUF} · ${periodo}`;
    const direita = (doc.internal?.pageSize?.width ?? 297) - 15;
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.text(`Liraa App · ${titulo}`, 15, posYTexto);
        doc.text(local, direita, posYTexto, { align: "right" });
        if (aviso) {
            doc.setFontSize(9);
            doc.text(aviso, 15, posYTexto + 7);
            doc.setFontSize(12);
        }
    }
};

/**
 * Adiciona rodapés em todas as páginas do documento PDF.
 * @param doc - O objeto de documento PDF ao qual os rodapés serão adicionados.
 */
export const addFooters = (doc: jsPDF, idioma?: Idioma) => {
    const pageCount = doc.getNumberOfPages();
    const posX = doc.internal.pageSize.width / 2;
    const posY = doc.internal.pageSize.height - 10;
    doc.setFont("helvetica");
    doc.setFontSize(8);
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const texto = traduzir(idioma, {
            pt: `Página ${String(i)} de ${String(pageCount)}`,
            es: `Página ${String(i)} de ${String(pageCount)}`,
            en: `Page ${String(i)} of ${String(pageCount)}`,
        });
        doc.text(texto, posX, posY, {
            align: "center",
        });
    }
};

/**
 * Formata uma data para o formato 'DD/MM', a partir de uma string no formato 'YYYY-MM-DD'.
 * @param {string|null} data - A data no formato 'YYYY-MM-DD' ou nulo.
 * @returns {string|null} A data formatada no formato 'DD/MM' ou nulo se a data de entrada for nula.
 */
export const formatarDataDiaMes = (data: string | null): string | null => {
    if (!data) {
        return data;
    }
    return data.substring(8, 10) + "/" + data.substring(5, 7);
};

/**
 * Formata uma data para o formato 'DD/MM/YYYY', a partir de uma string no formato 'YYYY-MM-DD'.
 * @param {string|null} dataYYYYMMDD - A data no formato 'YYYY-MM-DD' ou nulo.
 * @returns {string} A data formatada no formato 'DD/MM/YYYY' ou uma string vazia se a data de entrada for nula.
 */
export const formatarDataDDMMYYY = (dataYYYYMMDD: string | null): string => {
    if (!dataYYYYMMDD) {
        return "";
    }
    return dataYYYYMMDD.split("-").reverse().join("/");
};

/**
 * Filtra um array de objetos 'Levantamento' com base em uma string de busca.
 * Retorna um novo array com objetos que contêm a string de busca em um dos seguintes campos:
 * 'municipioNome', 'municipioUF', 'ano', 'periodoInicio' ou 'periodoFim'.
 * @param {Levantamento[]} levantamentos - O array de objetos 'Levantamento' a ser filtrado.
 * @param {string} texto - A string de busca.
 * @returns {Levantamento[]} O novo array de objetos 'Levantamento' que contêm a string de busca em um dos campos mencionados.
 */
export const filtrarLevantamentosPorTexto = (levantamentos: Levantamento[], texto: string): Levantamento[] => {
    return levantamentos.filter(
        (levantamento) =>
            levantamento.municipio.municipioNome.toLowerCase().includes(texto.toLowerCase()) ||
            levantamento.municipio.municipioUF.toLowerCase().includes(texto.toLowerCase()) ||
            `${levantamento.ano}`.toLowerCase().includes(texto.toLowerCase()) ||
            `${levantamento.periodoInicio}`.toLowerCase().includes(texto.toLowerCase()) ||
            `${levantamento.periodoFim}`.toLowerCase().includes(texto.toLowerCase())
    );
};

/**
 * Amostra do LIA (RN-TIPO-002): até 400 imóveis, 100%; de 401 a 1.500, 33%; de 1.501 a 1.999, 20%.
 * Retorna null quando o município faz LIRAa (2.000 imóveis ou mais) ou o total não é válido.
 * @param quantidadeImoveis Total de imóveis da área urbana do município.
 * @param idioma Idioma da regra prática (padrão: português; spec idiomas.md).
 */
export const calcularAmostraLIA = (
    quantidadeImoveis: number,
    idioma?: Idioma
): { percentual: 100 | 33 | 20; imoveisProgramados: number; regraPratica: string } | null => {
    if (!(quantidadeImoveis > 0) || quantidadeImoveis >= 2000) {
        return null;
    }
    if (quantidadeImoveis <= 400) {
        return {
            percentual: 100,
            imoveisProgramados: quantidadeImoveis,
            regraPratica: traduzir(idioma, { pt: "inspecionar todos", es: "inspeccionar todos", en: "inspect all" }),
        };
    }
    if (quantidadeImoveis <= 1500) {
        return {
            percentual: 33,
            imoveisProgramados: customRound((quantidadeImoveis * 33) / 100, 0),
            regraPratica: traduzir(idioma, {
                pt: "faz um, pula dois",
                es: "se hace uno, se saltan dos",
                en: "do one, skip two",
            }),
        };
    }
    return {
        percentual: 20,
        imoveisProgramados: customRound((quantidadeImoveis * 20) / 100, 0),
        regraPratica: traduzir(idioma, {
            pt: "faz um, pula quatro",
            es: "se hace uno, se saltan cuatro",
            en: "do one, skip four",
        }),
    };
};
