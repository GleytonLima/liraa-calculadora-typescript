import { calcularAmostraLIA } from "../functions";

/** RN-TIPO-002 — amostra do LIA. Spec: liraa-docs/specs/dominio/regras-negocio.md */
describe("RN-TIPO-002: amostra do LIA", () => {
    it("RN-TIPO-002: até 400 imóveis inspeciona todos", () => {
        expect(calcularAmostraLIA(400)).toEqual({
            percentual: 100,
            imoveisProgramados: 400,
            regraPratica: "inspecionar todos",
        });
        expect(calcularAmostraLIA(1)?.percentual).toBe(100);
    });
    it("RN-TIPO-002: de 401 a 1.500 imóveis inspeciona 33%", () => {
        expect(calcularAmostraLIA(401)?.percentual).toBe(33);
        expect(calcularAmostraLIA(1000)?.imoveisProgramados).toBe(330);
        expect(calcularAmostraLIA(1500)?.percentual).toBe(33);
    });
    it("RN-TIPO-002: de 1.501 a 1.999 imóveis inspeciona 20%", () => {
        expect(calcularAmostraLIA(1501)?.percentual).toBe(20);
        expect(calcularAmostraLIA(1600)?.imoveisProgramados).toBe(320);
        expect(calcularAmostraLIA(1999)?.percentual).toBe(20);
    });
    it("RN-TIPO-001: a partir de 2.000 imóveis é LIRAa, sem amostra de LIA", () => {
        expect(calcularAmostraLIA(2000)).toBeNull();
        expect(calcularAmostraLIA(0)).toBeNull();
    });
});
