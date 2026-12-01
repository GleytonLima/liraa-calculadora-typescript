import { criticarDadosCampo } from "../critica";
import { alertasComposicaoEstrato, calcularAmostraLIA, conferirEstrato } from "../functions";
import { formatarDataIdioma, normalizarIdioma } from "../idioma";
import { calcularIndicesLIA } from "../lia";
import { Estrato } from "../models";

/** Mensagens da biblioteca em português, espanhol e inglês. Spec: liraa-docs idiomas.md (F-IDI-002). */
describe("F-IDI: idiomas da biblioteca", () => {
    it("sem idioma, as críticas saem em português, como antes", () => {
        expect(criticarDadosCampo({})).toEqual(["Informe o número de imóveis inspecionados."]);
    });

    it("F-IDI-002 critério 1: em inglês, a crítica de inspecionados", () => {
        expect(criticarDadosCampo({}, "en")).toEqual(["Enter the number of properties inspected."]);
        expect(criticarDadosCampo({}, "es")).toEqual(["Indique el número de inmuebles inspeccionados."]);
    });

    it("críticas com números mantêm os valores em todos os idiomas", () => {
        const dados = { imoveisInspecionados: 10, outrosImoveisAegypti: 3, criadouroBAegypti: 1 };
        expect(criticarDadosCampo(dados, "pt")[0]).toContain("3 imóveis positivos, mas só 1 recipientes");
        expect(criticarDadosCampo(dados, "es")[0]).toContain("3 inmuebles positivos, pero solo 1 recipientes");
        expect(criticarDadosCampo(dados, "en")[0]).toContain("3 positive properties, but only 1 containers");
    });

    it("RN-CON-002 (combinada) não aparece junto da crítica por espécie, em qualquer idioma", () => {
        const dados = { imoveisInspecionados: 10, outrosImoveisAegypti: 3, criadouroBAegypti: 1 };
        for (const idioma of ["pt", "es", "en"] as const) {
            expect(criticarDadosCampo(dados, idioma).length).toBe(1);
        }
    });

    it("LIA: as críticas seguem o idioma", () => {
        expect(calcularIndicesLIA({}, 1000, "en").criticas).toEqual(["Enter the number of properties inspected."]);
    });

    it("alertas de estrato têm código estável e texto no idioma", () => {
        expect(alertasComposicaoEstrato(1500, "en")[0]).toContain("at least 2,000 properties");
        const e = new Estrato().deserialize({
            numero: 1,
            quantidadeImoveis: 1500,
            quantidadeQuarteiroes: 10,
            bairros: [{ numero: 1, nome: "Centro", quantidadeQuarteiroes: 8 }],
        });
        const c = conferirEstrato(e, "es");
        expect(c.itens.map((a) => a.codigo)).toEqual(["soma-bairros", "estrato-pequeno"]);
        expect(c.alertas[0]).toContain("La suma de las manzanas");
        expect(c.alertas).toEqual(c.itens.map((a) => a.texto));
    });

    it("normaliza códigos de idioma e formata datas", () => {
        expect(normalizarIdioma("es-AR")).toBe("es");
        expect(normalizarIdioma("en-US")).toBe("en");
        expect(normalizarIdioma("fr")).toBe("pt");
        expect(normalizarIdioma(undefined)).toBe("pt");
        expect(formatarDataIdioma("2026-11-02", "pt")).toBe("02/11/2026");
        expect(formatarDataIdioma("2026-11-02", "es")).toBe("02/11/2026");
        expect(formatarDataIdioma("2026-11-02", "en")).toBe("11/02/2026");
    });

    it("regra prática do LIA no idioma pedido", () => {
        expect(calcularAmostraLIA(1000)?.regraPratica).toBe("faz um, pula dois");
        expect(calcularAmostraLIA(300, "en")?.regraPratica).toBe("inspect all");
        expect(calcularAmostraLIA(1800, "es")?.regraPratica).toBe("se hace uno, se saltan cuatro");
    });
});
