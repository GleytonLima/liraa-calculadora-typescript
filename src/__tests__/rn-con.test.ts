import { criticarDadosCampo, DadosCampo, valorCampo } from "../critica";

/**
 * RN-CON-001 a RN-CON-003 e RN-GER-003 — crítica dos dados de campo.
 * Spec: liraa-docs/specs/dominio/regras-negocio.md; desvios: ADR-0010.
 */
const dados = (valores: Partial<DadosCampo> = {}): DadosCampo => ({
    imoveisInspecionados: 400,
    quantidadeTerrenoBaldioAegypti: 2,
    outrosImoveisAegypti: 10,
    criadouroA1Aegypti: 5,
    criadouroA2Aegypti: null,
    criadouroBAegypti: 9,
    criadouroCAegypti: null,
    criadouroD1Aegypti: null,
    criadouroD2Aegypti: null,
    criadouroEAegypti: null,
    quantidadeTerrenoBaldioAlbopictus: null,
    outrosImoveisAlbopictus: 1,
    criadouroAlbopictus: 1,
    ...valores,
});

describe("RN-CON: crítica dos dados de campo", () => {
    it("RN-CON-001: dados que conferem não geram crítica", () => {
        expect(criticarDadosCampo(dados())).toEqual([]);
    });

    it("RN-GER-003: exige imóveis inspecionados maiores que zero", () => {
        expect(criticarDadosCampo(dados({ imoveisInspecionados: null }))).toContain(
            "Informe o número de imóveis inspecionados."
        );
        expect(criticarDadosCampo(dados({ imoveisInspecionados: 0 }))).toContain(
            "Informe o número de imóveis inspecionados."
        );
    });

    it("RN-CON-003: aegypti com menos recipientes que imóveis positivos", () => {
        const criticas = criticarDadosCampo(dados({ criadouroBAegypti: 1 }));
        expect(criticas).toHaveLength(1);
        expect(criticas[0]).toContain("Aedes aegypti: 12 imóveis positivos, mas só 6 recipientes");
    });

    it("RN-CON-003: aegypti com recipientes e sem imóvel positivo", () => {
        const criticas = criticarDadosCampo(dados({ quantidadeTerrenoBaldioAegypti: 0, outrosImoveisAegypti: 0 }));
        expect(criticas[0]).toContain("nenhum imóvel positivo");
    });

    it("RN-CON-003: albopictus com menos recipientes que imóveis positivos", () => {
        const criticas = criticarDadosCampo(dados({ criadouroAlbopictus: 0 }));
        expect(criticas[0]).toContain("Aedes albopictus: 1 imóveis positivos, mas só 0 recipientes");
    });

    it("RN-CON-003: albopictus com recipientes e sem imóvel positivo", () => {
        const criticas = criticarDadosCampo(dados({ outrosImoveisAlbopictus: 0, criadouroAlbopictus: 2 }));
        expect(criticas[0]).toContain("Aedes albopictus: há 2 recipientes");
    });

    it("não aceita valores negativos", () => {
        expect(criticarDadosCampo(dados({ criadouroA1Aegypti: -1 })).join(" ")).toContain("negativos");
    });

    it("aceita números vindos como texto do formulário", () => {
        expect(criticarDadosCampo(dados({ imoveisInspecionados: "400", criadouroBAegypti: "9" }))).toEqual([]);
    });

    it("valorCampo trata vazio e inválido como 0", () => {
        expect(valorCampo(null)).toBe(0);
        expect(valorCampo("")).toBe(0);
        expect(valorCampo(undefined)).toBe(0);
        expect(valorCampo("abc")).toBe(0);
        expect(valorCampo("12")).toBe(12);
    });
});
