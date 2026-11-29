import { readFileSync } from "fs";
import { join } from "path";
import {
    codificarArquivoSVS,
    codificarWindows1252,
    codigoIBGESeisDigitos,
    formatarNumeroSVS,
    gerarLinhasArquivoLia,
    gerarLinhasArquivoLira,
    gerarLinhasArquivoSVS,
    LINHAS_ARQUIVO_SVS,
    nomeArquivoSVS,
    ResumoSVS,
} from "../arquivos-svs";

/** Arquivo gravado pelo programa oficial (cópia de liraa-backend-serverless/docs). */
const ARQUIVO_REAL = new Uint8Array(readFileSync(join(__dirname, "fixtures", "Alvarães-AM.lira")));

/** Separa os bytes em linhas terminadas por CRLF. */
const linhasEmBytes = (bytes: Uint8Array): number[][] => {
    const linhas: number[][] = [];
    let atual: number[] = [];
    for (let i = 0; i < bytes.length; i++) {
        if (bytes[i] === 0x0d && bytes[i + 1] === 0x0a) {
            linhas.push(atual);
            atual = [];
            i++;
        } else {
            atual.push(bytes[i]);
        }
    }
    expect(atual).toEqual([]); // nada depois do último CRLF
    return linhas;
};

const contarCRLF = (bytes: Uint8Array): number => {
    let n = 0;
    for (let i = 0; i < bytes.length - 1; i++) {
        if (bytes[i] === 0x0d && bytes[i + 1] === 0x0a) {
            n++;
        }
    }
    return n;
};

const criadouros = (q: Record<string, number>) =>
    ["A1", "A2", "B", "C", "D1", "D2", "E"].map((sigla) => ({ quantidade: q[sigla] ?? 0, criadouro: { sigla } }));

const resumo = (parcial: Partial<ResumoSVS["dados"]> = {}, tipo = "LIRAa"): ResumoSVS => ({
    municipio_uf: "AM",
    municipio_nome: "Alvarães",
    municipio_ibge: 1300029,
    periodo_inicio: "2026-11-02",
    periodo_fim: "2026-11-06",
    tipo,
    dados: {
        iip_aegypti: 2,
        ib_aegypti: 3,
        iip_albopictus: 0,
        ib_albopictus: 0,
        classificacoes_estrato_iip_aegypti: [
            { quantidade: 1, percentual: 100 / 3, risco: "Baixo" },
            { quantidade: 1, percentual: 100 / 3, risco: "Médio" },
            { quantidade: 1, percentual: 100 / 3, risco: "Alto" },
        ],
        criadouros_aegypti: criadouros({ A2: 3, B: 4, D2: 2 }),
        ...parcial,
    },
});

describe("arquivos para a vigilância (RN-ARQ, F-ARQ)", () => {
    describe("RN-ARQ-001 / F-ARQ-001: arquivo .lira", () => {
        it("RN-ARQ-001: linhas 1 a 4, 28, 31 e 32 iguais, byte a byte, às do Alvarães-AM.lira real", () => {
            const real = linhasEmBytes(ARQUIVO_REAL);
            const gerado = linhasEmBytes(codificarArquivoSVS(gerarLinhasArquivoLira(resumo())));
            expect(real.length).toBe(LINHAS_ARQUIVO_SVS);
            expect(gerado.length).toBe(LINHAS_ARQUIVO_SVS);
            [1, 2, 3, 4, 28, 31, 32].forEach((linha) => expect(gerado[linha - 1]).toEqual(real[linha - 1]));
        });

        it("RN-ARQ-001: % de estratos por faixa com 2 casas, como o oficial (linhas 7 a 12)", () => {
            expect(gerarLinhasArquivoLira(resumo()).slice(6, 12)).toEqual(["1", "33,33", "1", "33,33", "1", "33,33"]);
        });

        it("RN-IND-003: A1 a E com quantidade e ITR alternados (linhas 13 a 26)", () => {
            expect(gerarLinhasArquivoLira(resumo()).slice(12, 26)).toEqual([
                "0",
                "0",
                "3",
                "33,3",
                "4",
                "44,4",
                "0",
                "0",
                "0",
                "0",
                "2",
                "22,2",
                "0",
                "0",
            ]);
        });

        it("RN-ARQ-001: índices, período, IBGE e albopictus nas posições certas", () => {
            const linhas = gerarLinhasArquivoLira(resumo({ iip_albopictus: 0.7, ib_albopictus: 1.25 }));
            expect(linhas.slice(0, 6)).toEqual(["1", "30", "Alvarães", "AM", "2", "3"]);
            expect(linhas.slice(26, 32)).toEqual(["02/11/2026 a 06/11/2026", "130002", "0,7", "1,3", "", ""]);
        });

        it("RN-ARQ-001: criadouros fora de ordem e em minúsculas saem de A1 a E", () => {
            const fora = resumo({
                criadouros_aegypti: [
                    { quantidade: 2, criadouro: { sigla: "d2" } },
                    { quantidade: 3, criadouro: { sigla: "a2" } },
                    { quantidade: 4, criadouro: { sigla: "b" } },
                ],
            });
            expect(gerarLinhasArquivoLira(fora).slice(12, 26)).toEqual(gerarLinhasArquivoLira(resumo()).slice(12, 26));
        });

        it("RN-GER-003: índices nulos e nenhum estrato classificado viram 0", () => {
            const vazio = resumo({
                iip_aegypti: null,
                ib_aegypti: null,
                classificacoes_estrato_iip_aegypti: [],
                criadouros_aegypti: [],
            });
            expect(gerarLinhasArquivoLira(vazio).slice(4, 26)).toEqual(Array(22).fill("0"));
        });
    });

    describe("RN-ARQ-004 / F-ARQ-002: arquivo .lia", () => {
        it("RN-ARQ-004: igual ao .lira sem as 6 linhas de risco", () => {
            expect(gerarLinhasArquivoLia(resumo({}, "LIA"))).toEqual([
                "1",
                "30",
                "Alvarães",
                "AM",
                "2",
                "3",
                "0",
                "0",
                "3",
                "33,3",
                "4",
                "44,4",
                "0",
                "0",
                "0",
                "0",
                "2",
                "22,2",
                "0",
                "0",
                "02/11/2026 a 06/11/2026",
                "130002",
                "0",
                "0",
                "",
                "",
                "",
                "",
                "",
                "",
                "",
                "",
            ]);
        });

        it("RN-ARQ-004: o tipo do resumo escolhe o layout", () => {
            expect(gerarLinhasArquivoSVS(resumo({}, "LIA"))).toEqual(gerarLinhasArquivoLia(resumo({}, "LIA")));
            expect(gerarLinhasArquivoSVS(resumo())).toEqual(gerarLinhasArquivoLira(resumo()));
        });
    });

    describe("RN-ARQ-002 / F-ARQ-003: formato", () => {
        it("RN-ARQ-002: 32 linhas, 32 CRLF e sem BOM", () => {
            [gerarLinhasArquivoLira(resumo()), gerarLinhasArquivoLia(resumo({}, "LIA"))].forEach((linhas) => {
                const bytes = codificarArquivoSVS(linhas);
                expect(contarCRLF(bytes)).toBe(32);
                expect(Array.from(bytes.slice(0, 3))).not.toEqual([0xef, 0xbb, 0xbf]);
            });
            expect(contarCRLF(ARQUIVO_REAL)).toBe(32);
        });

        it("RN-ARQ-002: Windows-1252 — ã = E3, – = 96, € = 80, Ł e emoji viram ?", () => {
            expect(Array.from(codificarWindows1252("Alvarães"))).toEqual([
                0x41, 0x6c, 0x76, 0x61, 0x72, 0xe3, 0x65, 0x73,
            ]);
            expect(Array.from(codificarWindows1252("–€"))).toEqual([0x96, 0x80]);
            expect(Array.from(codificarWindows1252("Ł😀"))).toEqual([0x3f, 0x3f]);
        });

        it("RN-ARQ-002: acento decomposto vira a forma composta", () => {
            expect(Array.from(codificarWindows1252("ã"))).toEqual([0xe3]);
        });

        it("F-ARQ-003: formatarNumeroSVS com vírgula e sem zeros à direita", () => {
            expect(formatarNumeroSVS(2, 1)).toBe("2");
            expect(formatarNumeroSVS(2.04, 1)).toBe("2");
            expect(formatarNumeroSVS(33.3, 1)).toBe("33,3");
            expect(formatarNumeroSVS(100, 2)).toBe("100");
            expect(formatarNumeroSVS(0, 1)).toBe("0");
            expect(formatarNumeroSVS(100 / 3, 2)).toBe("33,33");
            expect(formatarNumeroSVS(1.05, 1)).toBe("1,1");
            expect(formatarNumeroSVS(null, 1)).toBe("0");
            expect(formatarNumeroSVS(NaN, 1)).toBe("0");
        });

        it("RN-ARQ-005: código IBGE com 6 dígitos", () => {
            expect(codigoIBGESeisDigitos(1300029)).toBe(130002);
            expect(codigoIBGESeisDigitos("1300029")).toBe(130002);
            expect(codigoIBGESeisDigitos(130002)).toBe(130002);
        });

        it("F-ARQ-003: período aceita datas com hora", () => {
            const comHora = {
                ...resumo(),
                periodo_inicio: "2026-11-02T03:00:00.000Z",
                periodo_fim: "2026-11-06T03:00:00.000Z",
            };
            expect(gerarLinhasArquivoLira(comHora)[26]).toBe("02/11/2026 a 06/11/2026");
        });

        it("RN-ARQ-003: nome com o município como no cadastro e a extensão do tipo", () => {
            expect(nomeArquivoSVS(resumo())).toBe("Alvarães-AM.lira");
            expect(nomeArquivoSVS(resumo({}, "LIA"))).toBe("Alvarães-AM.lia");
        });
    });
});
