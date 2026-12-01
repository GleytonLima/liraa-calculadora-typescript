import {
    alertasComposicaoEstrato,
    calcularBairrosAmostra,
    calcularEstimativaImoveisPorQuarteirao,
    calcularPlanoAmostralEstrato,
    conferirEstrato,
    sortearQuarteiroesEstrato,
} from "../functions";
import { Estrato } from "../models";

/**
 * RN-AMO-003 a RN-AMO-008 e RN-SOR-003 a RN-SOR-005.
 * Spec: liraa-docs/specs/dominio/regras-negocio.md; desvios: ADR-0010.
 */
const estrato = (valores: Partial<Estrato>) => new Estrato().deserialize({ numero: 1, bairros: [], ...valores });

describe("RN-AMO: plano amostral", () => {
    it("RN-AMO-003: estimativa de imóveis por quarteirão arredonda para cima", () => {
        expect(calcularEstimativaImoveisPorQuarteirao(9000, 350)).toBe(26); // 25,71
        expect(calcularEstimativaImoveisPorQuarteirao(9780, 600)).toBe(17); // 16,30 (antes: 16)
        expect(calcularEstimativaImoveisPorQuarteirao(9600, 600)).toBe(16); // 16,00
    });

    it("RN-AMO-003: usa o número de quarteirões digitado, não a soma dos bairros", () => {
        const e = estrato({
            quantidadeImoveis: 9000,
            quantidadeQuarteiroes: 350,
            bairros: [{ numero: 1, nome: "Centro", quantidadeQuarteiroes: 100 }],
        });
        expect(e.extrairQuantidadeQuarteiroes()).toBe(350);
        expect(e.extrairSomaQuarteiroesBairros()).toBe(100);
    });

    it("RN-AMO-003: sem número digitado, vale a soma dos bairros (dados antigos)", () => {
        const e = estrato({
            quantidadeImoveis: 9000,
            bairros: [
                { numero: 1, nome: "A", quantidadeQuarteiroes: 200 },
                { numero: 2, nome: "B", quantidadeQuarteiroes: 150 },
            ],
        });
        expect(e.extrairQuantidadeQuarteiroes()).toBe(350);
    });

    it("RN-AMO-001 a 006: exemplo do Manual 2013 (9.000 imóveis, 350 quarteirões)", () => {
        const plano = calcularPlanoAmostralEstrato(estrato({ quantidadeImoveis: 9000, quantidadeQuarteiroes: 350 }));
        expect(plano).toEqual(
            expect.objectContaining({
                quantidadeImoveisProgramados: 429,
                estimativaImoveisPorQuarteirao: 26,
                quantidadeQuarteiroes: 83,
                percentualQuarteiroes: 23.7,
                intervaloQuarteiroes: 4.21687,
                quarteiraoInicial: 0,
                bairros: [],
            })
        );
    });

    it("plano sem quarteirões não gera divisão por zero", () => {
        const plano = calcularPlanoAmostralEstrato(estrato({ quantidadeImoveis: 9000 }));
        expect(plano.intervaloQuarteiroes).toBe(0);
        expect(plano.quantidadeQuarteiroes).toBe(0);
    });

    it("RN-AMO-008: alerta de composição do estrato", () => {
        expect(alertasComposicaoEstrato(9000)).toEqual([]);
        expect(alertasComposicaoEstrato(12000)).toEqual([]);
        expect(alertasComposicaoEstrato(2000)).toEqual([]);
        expect(alertasComposicaoEstrato(12001)[0]).toContain("até 12.000");
        expect(alertasComposicaoEstrato(1999)[0]).toContain("ao menos 2.000");
    });
});

describe("RN-SOR: sorteio contínuo", () => {
    it("RN-SOR-003: exemplo do TCC — A(20): 4 e 14; B(10): 4", () => {
        const bairros = [
            { numero: 1, nome: "A", quantidadeQuarteiroes: 20 },
            { numero: 2, nome: "B", quantidadeQuarteiroes: 10 },
        ];
        const amostra = calcularBairrosAmostra(bairros, 4, 10);
        expect(amostra.map((b) => b.quarteiroesSorteados)).toEqual([[4, 14], [4]]);
    });

    it("RN-SOR-003: sobra de um bairro vira o início do seguinte (Boa Vista, IA 4,21687, IC 3)", () => {
        const bairros = [
            { numero: 1, nome: "Centro", quantidadeQuarteiroes: 120 },
            { numero: 2, nome: "Aparecida", quantidadeQuarteiroes: 95 },
            { numero: 3, nome: "São Jorge", quantidadeQuarteiroes: 80 },
            { numero: 4, nome: "Santa Luzia", quantidadeQuarteiroes: 55 },
        ];
        const amostra = calcularBairrosAmostra(bairros, 3, 4.21687);
        expect(amostra[0].quarteiroesSorteados.slice(0, 6)).toEqual([3, 7, 11, 15, 19, 24]);
        expect(amostra[0].quarteiroesSorteados.length).toBe(28);
        expect(amostra[1].quarteiroesSorteados.slice(0, 3)).toEqual([1, 5, 9]);
        expect(amostra.map((b) => b.quarteiroesSorteados.length)).toEqual([28, 23, 19, 13]);
        expect(amostra.reduce((s, b) => s + b.quarteiroesSorteados.length, 0)).toBe(83);
    });

    it("RN-SOR-003: inclui a posição igual ao número de quarteirões do bairro", () => {
        const amostra = calcularBairrosAmostra([{ numero: 1, nome: "A", quantidadeQuarteiroes: 14 }], 4, 10);
        expect(amostra[0].quarteiroesSorteados).toEqual([4, 14]);
    });

    it("RN-SOR-004: bairro menor que o início fica sem quarteirão e desconta do início (ADR-0010)", () => {
        const bairros = [
            { numero: 1, nome: "A", quantidadeQuarteiroes: 3 },
            { numero: 2, nome: "B", quantidadeQuarteiroes: 10 },
        ];
        const amostra = calcularBairrosAmostra(bairros, 5, 6);
        expect(amostra[0].quarteiroesSorteados).toEqual([]);
        expect(amostra[1].quarteiroesSorteados).toEqual([2, 8]);
    });

    it("sortearQuarteiroesEstrato aceita um início já sorteado", () => {
        const e = estrato({
            quantidadeImoveis: 9000,
            quantidadeQuarteiroes: 350,
            bairros: [
                { numero: 1, nome: "Centro", quantidadeQuarteiroes: 120 },
                { numero: 2, nome: "Aparecida", quantidadeQuarteiroes: 95 },
                { numero: 3, nome: "São Jorge", quantidadeQuarteiroes: 80 },
                { numero: 4, nome: "Santa Luzia", quantidadeQuarteiroes: 55 },
            ],
        });
        const sorteio = sortearQuarteiroesEstrato(e, calcularPlanoAmostralEstrato(e), 3);
        expect(sorteio.quarteiraoInicial).toBe(3);
        expect(sorteio.bairros.map((b) => b.quarteiroesSorteados.length)).toEqual([28, 23, 19, 13]);
    });
});

describe("RN-SOR-005: conferência do estrato", () => {
    const base = {
        quantidadeImoveis: 9000,
        quantidadeQuarteiroes: 350,
        bairros: [
            { numero: 1, nome: "Centro", quantidadeQuarteiroes: 120 },
            { numero: 2, nome: "Aparecida", quantidadeQuarteiroes: 95 },
            { numero: 3, nome: "São Jorge", quantidadeQuarteiroes: 80 },
            { numero: 4, nome: "Santa Luzia", quantidadeQuarteiroes: 55 },
        ],
    };

    it("RN-SOR-005: estrato que confere não tem alertas", () => {
        const e = estrato(base);
        e.definirDadosAmostra(sortearQuarteiroesEstrato(e, calcularPlanoAmostralEstrato(e), 3));
        const c = conferirEstrato(e);
        expect(c).toEqual({
            quarteiroesEstrato: 350,
            somaQuarteiroesBairros: 350,
            quarteiroesAmostra: 83,
            quarteiroesSorteados: 83,
            alertas: [],
            itens: [],
        });
    });

    it("RN-SOR-005: soma dos bairros diferente do total gera alerta", () => {
        const e = estrato({ ...base, bairros: base.bairros.slice(0, 3) });
        expect(conferirEstrato(e).alertas[0]).toContain("(295) é diferente do total do estrato (350)");
    });

    it("RN-SOR-005: sorteados abaixo da amostra também alertam (ADR-0010)", () => {
        const e = estrato(base);
        const plano = calcularPlanoAmostralEstrato(e);
        e.definirDadosAmostra({
            ...plano,
            quarteiraoInicial: 3,
            bairros: [{ bairro: base.bairros[0], quarteiroesSorteados: [3, 7] }],
        });
        expect(conferirEstrato(e).alertas.join(" ")).toContain("Foram sorteados 2 quarteirões, mas a amostra prevê 83");
    });
});
