/**
 * Sorteia o quarteirão inicial do estrato (RN-SOR-001): inteiro uniforme entre 1 e o intervalo
 * amostral arredondado. O Sistema LIRAa/LIA usa `Random(k) + Random(2)`, que não é uniforme; o
 * LIRAa App usa sorteio uniforme (desvio aprovado na ADR-0010).
 * @param intervaloQuarteiroes Intervalo amostral do estrato.
 * @param aleatorio Gerador de números em [0, 1); por padrão `Math.random`.
 * @returns Número do quarteirão inicial.
 */
export const calcularQuarteiraoInicial = (intervaloQuarteiroes: number, aleatorio: () => number = Math.random) => {
    const maximo = Math.max(1, Math.round(intervaloQuarteiroes));
    return Math.min(maximo, Math.floor(aleatorio() * maximo) + 1);
};
