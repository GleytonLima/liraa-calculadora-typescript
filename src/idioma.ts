/**
 * Idiomas das mensagens e dos PDFs da biblioteca (spec liraa-docs/specs/funcionalidades/idiomas.md,
 * ADR-0015). Sem `idioma`, tudo sai em português, como antes.
 */
export type Idioma = "pt" | "es" | "en";

export const IDIOMAS: Idioma[] = ["pt", "es", "en"];

/** Normaliza um código de idioma ("es-AR", "en", "pt-BR"...) para um dos três; o resto vira "pt". */
export const normalizarIdioma = (codigo?: string | null): Idioma => {
    const base = (codigo ?? "").toLowerCase().slice(0, 2);
    return base === "es" || base === "en" ? base : "pt";
};

/** Escolhe a versão de um texto no idioma pedido. */
export const traduzir = <T>(idioma: Idioma | undefined, textos: Record<Idioma, T>): T =>
    textos[normalizarIdioma(idioma)];

/** Formata `YYYY-MM-DD` como data do idioma: DD/MM/YYYY (pt, es) ou MM/DD/YYYY (en). */
export const formatarDataIdioma = (dataYYYYMMDD: string | null | undefined, idioma?: Idioma): string => {
    if (!dataYYYYMMDD) {
        return "";
    }
    const ano = dataYYYYMMDD.substring(0, 4);
    const mes = dataYYYYMMDD.substring(5, 7);
    const dia = dataYYYYMMDD.substring(8, 10);
    return normalizarIdioma(idioma) === "en" ? `${mes}/${dia}/${ano}` : `${dia}/${mes}/${ano}`;
};
