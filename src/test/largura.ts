import { vi } from "vitest";

/**
 * Simula uma tela com a largura dada: matchMedia avalia min-width e max-width (em px) como o
 * navegador. Devolve uma função para mudar a largura e avisar quem está ouvindo.
 */
export function simularLargura(largura: number) {
  let atual = largura;
  const ouvintes = new Set<() => void>();
  const avaliar = (query: string) =>
    [...query.matchAll(/\((min|max)-width:\s*(\d+(?:\.\d+)?)px\)/g)].every(([, tipo, v]) =>
      tipo === "min" ? atual >= Number(v) : atual <= Number(v),
    );
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      get matches() {
        return avaliar(query);
      },
      media: query,
      addEventListener: (_: string, f: () => void) => ouvintes.add(f),
      removeEventListener: (_: string, f: () => void) => ouvintes.delete(f),
    })),
  );
  return {
    mudar(nova: number) {
      atual = nova;
      ouvintes.forEach((f) => f());
    },
    ouvintes,
  };
}
