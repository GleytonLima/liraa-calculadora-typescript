import { calcularQuarteiraoInicial } from "../sorteioquarteiraoinicial";

/** RN-SOR-001 — quarteirão inicial inteiro e uniforme em [1, round(IA)] (ADR-0010). */
describe("RN-SOR-001: quarteirão inicial", () => {
    it("RN-SOR-001: o menor valor sorteado é 1", () => {
        expect(calcularQuarteiraoInicial(4.21687, () => 0)).toBe(1);
    });

    it("RN-SOR-001: o maior valor sorteado é o intervalo arredondado", () => {
        expect(calcularQuarteiraoInicial(4.21687, () => 0.999999)).toBe(4);
        expect(calcularQuarteiraoInicial(10, () => 0.999999)).toBe(10);
    });

    it("RN-SOR-001: sempre inteiro e dentro da faixa", () => {
        for (let i = 0; i < 200; i++) {
            const ic = calcularQuarteiraoInicial(7.4);
            expect(Number.isInteger(ic)).toBe(true);
            expect(ic).toBeGreaterThanOrEqual(1);
            expect(ic).toBeLessThanOrEqual(7);
        }
    });

    it("RN-SOR-001: intervalo menor que 1 sorteia 1", () => {
        expect(calcularQuarteiraoInicial(0.4, () => 0.9)).toBe(1);
    });

    it("RN-SOR-001: distribuição uniforme entre os valores possíveis", () => {
        const contagem: Record<number, number> = {};
        const passos = 1000;
        for (let i = 0; i < passos; i++) {
            const ic = calcularQuarteiraoInicial(4, () => i / passos);
            contagem[ic] = (contagem[ic] ?? 0) + 1;
        }
        expect(contagem).toEqual({ 1: 250, 2: 250, 3: 250, 4: 250 });
    });
});
