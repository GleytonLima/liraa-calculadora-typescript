import { DadosCampo } from "../critica";
import { classificarEstratosSegundoIIP, classificarRiscoIIP } from "../functions";
import { calcularIndicesLIA } from "../lia";
import { Levantamento, LevantamentoResumo, RelatorioIndice } from "../models";

/** F-LIA-003 e F-LIA-004. Spec: liraa-docs/specs/funcionalidades/fluxo-lia.md */
const base: DadosCampo = {
    imoveisInspecionados: 300,
    quantidadeTerrenoBaldioAegypti: 2,
    outrosImoveisAegypti: 4,
    criadouroA1Aegypti: 0,
    criadouroA2Aegypti: 3,
    criadouroBAegypti: 4,
    criadouroCAegypti: 0,
    criadouroD1Aegypti: 0,
    criadouroD2Aegypti: 2,
    criadouroEAegypti: 0,
    quantidadeTerrenoBaldioAlbopictus: 0,
    outrosImoveisAlbopictus: 0,
    criadouroAlbopictus: 0,
};

const itr = (criadouros: { criadouro: { sigla: string }; percentual?: number }[], sigla: string) =>
    criadouros.find((c) => c.criadouro.sigla === sigla)?.percentual;

describe("RN-IND-006: risco pelo IIP", () => {
    it("faixas com o IIP arredondado (RN-GER-002)", () => {
        expect(classificarRiscoIIP(0)).toBe("Baixo");
        expect(classificarRiscoIIP(0.9)).toBe("Baixo");
        expect(classificarRiscoIIP(0.95)).toBe("Médio");
        expect(classificarRiscoIIP(3.9)).toBe("Médio");
        expect(classificarRiscoIIP(3.96)).toBe("Alto");
        expect(classificarRiscoIIP(4)).toBe("Alto");
        expect(classificarRiscoIIP(null)).toBeNull();
    });
    it("a classificação de estratos usa as mesmas faixas", () => {
        const c = classificarEstratosSegundoIIP([
            { numero: 1, iip: 0.95 },
            { numero: 2, iip: 4 },
        ]);
        expect(c.map((x) => x.quantidade)).toEqual([0, 1, 1]);
    });
});

describe("RN-IND-004: perda na amostra", () => {
    const relatorio = (prog: number, insp: number) =>
        new RelatorioIndice().deserialize({ totalImoveisProgramados: prog, totalImoveisInspecionados: insp });
    it("vazia quando inspecionados >= programados", () => {
        expect(relatorio(330, 340).calcularPercentualPerda()).toBeNull();
        expect(relatorio(330, 330).calcularPercentualPerda()).toBeNull();
        expect(relatorio(0, 0).calcularPercentualPerda()).toBeNull();
    });
    it("calculada quando faltam imóveis", () => {
        expect(relatorio(330, 300).calcularPercentualPerda()).toBe(9.1);
    });
});

describe("F-LIA-003: índices do LIA", () => {
    it("critério 1: Alvarães, 1.000 imóveis", () => {
        const { indices, criticas } = calcularIndicesLIA(base, 1000);
        expect(criticas).toEqual([]);
        expect(indices!.imoveisProgramados).toBe(330);
        expect(indices!.iipAegypti).toBe(2);
        expect(indices!.ibAegypti).toBe(3);
        expect(itr(indices!.criadourosAegypti, "A2")).toBe(33.3);
        expect(itr(indices!.criadourosAegypti, "B")).toBe(44.4);
        expect(itr(indices!.criadourosAegypti, "D2")).toBe(22.2);
        expect(indices!.percentualPerda).toBe(9.1);
        expect(indices!.percentuaisPositivos.tbAegypti).toBe(0.7);
        expect(indices!.percentuaisPositivos.outrosAegypti).toBe(1.3);
        expect(indices!.risco).toBe("Médio");
    });
    it("critério 2: menos recipientes que imóveis positivos", () => {
        const r = calcularIndicesLIA(
            { ...base, criadouroA2Aegypti: 1, criadouroBAegypti: 2, criadouroD2Aegypti: 1 },
            1000
        );
        expect(r.indices).toBeNull();
        expect(r.criticas[0]).toContain("Aedes aegypti: 6 imóveis positivos, mas só 4 recipientes");
    });
    it("critério 3: recipientes de albopictus sem imóvel positivo", () => {
        const r = calcularIndicesLIA({ ...base, criadouroAlbopictus: 2 }, 1000);
        expect(r.indices).toBeNull();
        expect(r.criticas).toContain("Aedes albopictus: há 2 recipientes, mas nenhum imóvel positivo.");
    });
    it("critério 4: 340 inspecionados para 330 programados, perda vazia", () => {
        expect(calcularIndicesLIA({ ...base, imoveisInspecionados: 340 }, 1000).indices!.percentualPerda).toBeNull();
    });
    it("critério 5: 400 imóveis, 400 programados", () => {
        expect(calcularIndicesLIA(base, 400).indices!.imoveisProgramados).toBe(400);
    });
});

describe("F-LIA-004: resumo do LIA para o envio", () => {
    it("tipo LIA, índices e classificações vazias", () => {
        const levantamento = {
            municipio: {
                municipioNome: "Alvarães",
                municipioUF: "AM",
                municipioIBGE: 1300029,
                quantidadeImoveis: 1000,
            },
            periodoInicio: "2026-11-02",
            periodoFim: "2026-11-06",
        } as unknown as Levantamento;
        const s = new LevantamentoResumo(levantamento).gerarLevantamentoResumoLIA(base).serialize();
        expect(s.tipo).toBe("LIA");
        expect(s.dados.iip_aegypti).toBe(2);
        expect(s.dados.ib_aegypti).toBe(3);
        expect(s.dados.classificacoes_estrato_iip_aegypti).toEqual([]);
        expect(s.dados.criadouros_aegypti.map((c: any) => [c.criadouro.sigla, c.quantidade])).toEqual([
            ["A1", 0],
            ["A2", 3],
            ["B", 4],
            ["C", 0],
            ["D1", 0],
            ["D2", 2],
            ["E", 0],
        ]);
    });
});
