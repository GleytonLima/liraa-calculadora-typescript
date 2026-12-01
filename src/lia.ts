import { DadosCampo, criticarDadosCampo, valorCampo } from "./critica";
import { Idioma } from "./idioma";
import { RiscoIIP, calcularAmostraLIA, classificarRiscoIIP, customRound } from "./functions";
import { CriadouroLevantamento, LevantamentoResumo, RelatorioIndice } from "./models";

/**
 * Índices do LIA, calculados do consolidado do município (F-LIA-003).
 * Spec: liraa-docs/specs/funcionalidades/fluxo-lia.md; regras RN-TIPO-002, RN-CON-003, RN-IND-001 a RN-IND-006.
 */

export interface IndicesLIA {
    imoveisProgramados: number;
    iipAegypti: number;
    ibAegypti: number;
    iipAlbopictus: number;
    ibAlbopictus: number;
    /** Perda na amostra (RN-IND-004); nula quando inspecionados >= programados. */
    percentualPerda: number | null;
    /** % de imóveis positivos em terreno baldio e em outros imóveis, por espécie (RN-IND-005). */
    percentuaisPositivos: { tbAegypti: number; outrosAegypti: number; tbAlbopictus: number; outrosAlbopictus: number };
    /** ITR de A1 a E (RN-IND-003). */
    criadourosAegypti: CriadouroLevantamento[];
    /** Risco do município pelo IIP de Ae. aegypti (RN-IND-006). */
    risco: RiscoIIP | null;
}

const percentualDe = (parte: number, total: number): number => (total > 0 ? customRound((parte / total) * 100, 1) : 0);

/**
 * Calcula os índices do LIA. Com crítica (RN-CON-003), os índices não são calculados.
 * @param dados Consolidado do município, nos campos do formulário.
 * @param quantidadeImoveis Total de imóveis do município (define os programados, RN-TIPO-002).
 * @param idioma Idioma das críticas (padrão: português).
 */
export const calcularIndicesLIA = (
    dados: DadosCampo,
    quantidadeImoveis: number,
    idioma?: Idioma
): { indices: IndicesLIA | null; criticas: string[] } => {
    const criticas = criticarDadosCampo(dados, idioma);
    if (criticas.length) {
        return { indices: null, criticas };
    }
    const v = (campo: keyof DadosCampo) => valorCampo(dados?.[campo]);
    const inspecionados = v("imoveisInspecionados");
    const imoveisProgramados = calcularAmostraLIA(quantidadeImoveis)?.imoveisProgramados ?? 0;
    const resumo = new LevantamentoResumo({ municipio: { quantidadeImoveis } } as any).gerarLevantamentoResumoLIA(
        dados
    );
    const relatorio: RelatorioIndice = resumo.relatorioIndice;
    return {
        criticas,
        indices: {
            imoveisProgramados,
            iipAegypti: resumo.iipAegypti,
            ibAegypti: resumo.ibAegypti,
            iipAlbopictus: resumo.iipAlbopictus,
            ibAlbopictus: resumo.ibAlbopictus,
            percentualPerda: relatorio.calcularPercentualPerda(),
            percentuaisPositivos: {
                tbAegypti: percentualDe(v("quantidadeTerrenoBaldioAegypti"), inspecionados),
                outrosAegypti: percentualDe(v("outrosImoveisAegypti"), inspecionados),
                tbAlbopictus: percentualDe(v("quantidadeTerrenoBaldioAlbopictus"), inspecionados),
                outrosAlbopictus: percentualDe(v("outrosImoveisAlbopictus"), inspecionados),
            },
            criadourosAegypti: resumo.criadourosAegypti,
            risco: classificarRiscoIIP(resumo.iipAegypti),
        },
    };
};
