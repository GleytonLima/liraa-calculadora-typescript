import { calcularIB, calcularIIP, classificarEstratosSegundoIIP } from "../functions";
import { Execucao } from "../models";

/**
 * RN-GER-003 — Denominador zero.
 * Spec: liraa-docs/specs/dominio/regras-negocio.md
 * O índice do estrato fica vazio (nulo) e o municipal vale 0; nunca Infinity ou NaN.
 */
describe("RN-GER-003: denominador zero", () => {
    it("RN-GER-003: IIP municipal vale 0 quando não há imóveis inspecionados", () => {
        expect(calcularIIP(0, 12)).toEqual(0);
        expect(calcularIIP(0, 0)).toEqual(0);
    });

    it("RN-GER-003: IB municipal vale 0 quando não há imóveis inspecionados", () => {
        expect(calcularIB(0, 15)).toEqual(0);
        expect(calcularIB(0, 0)).toEqual(0);
    });

    it("RN-GER-003: IIP do estrato fica nulo quando não há imóveis inspecionados", () => {
        const execucao = new Execucao().deserialize({
            estrato: { numero: 1 },
            imoveisInspecionados: 0,
            quantidadeTerrenoBaldioAegypti: 2,
            outrosImoveisAegypti: 10,
            criadouroA1Aegypti: 5,
            criadouroA2Aegypti: 0,
            criadouroBAegypti: 9,
            criadouroCAegypti: 0,
            criadouroD1Aegypti: 0,
            criadouroD2Aegypti: 0,
            criadouroEAegypti: 0,
            quantidadeTerrenoBaldioAlbopictus: 0,
            outrosImoveisAlbopictus: 0,
            criadouroAlbopictus: 0,
        });
        expect(execucao.calcularIIP()).toBeNull();
    });

    it("RN-GER-003: estrato com IIP nulo conta no total, mas não entra em nenhuma faixa de risco", () => {
        const classificacao = classificarEstratosSegundoIIP([
            { numero: 1, iip: null },
            { numero: 2, iip: 3.0 },
        ]);
        const porRisco = Object.fromEntries(classificacao.map((c) => [c.risco, c]));
        expect(porRisco["Baixo"].quantidade).toEqual(0);
        expect(porRisco["Médio"].quantidade).toEqual(1);
        expect(porRisco["Alto"].quantidade).toEqual(0);
        expect(porRisco["Médio"].percentual).toEqual(50);
    });

    it("RN-GER-003: classificação sem estratos não gera NaN", () => {
        const classificacao = classificarEstratosSegundoIIP([]);
        classificacao.forEach((c) => {
            expect(c.quantidade).toEqual(0);
            expect(c.percentual).toEqual(0);
        });
    });
});
