// T4-A — desktop a partir de 1024 px (Etapa 2, seção 8); muda junto com a largura da tela.
import { describe, it, expect, afterEach, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { CONSULTA_DESKTOP, useEhDesktop } from "./use-desktop";

function Mostrar() {
  return <output data-testid="d">{String(useEhDesktop())}</output>;
}

function simular(inicial: boolean) {
  let matches = inicial;
  const ouvintes = new Set<() => void>();
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      get matches() {
        return query === CONSULTA_DESKTOP && matches;
      },
      media: query,
      addEventListener: (_: string, f: () => void) => ouvintes.add(f),
      removeEventListener: (_: string, f: () => void) => ouvintes.delete(f),
    })),
  );
  return {
    mudar(v: boolean) {
      matches = v;
      ouvintes.forEach((f) => f());
    },
    ouvintes,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("useEhDesktop", () => {
  it("usa o limite de 1024 px", () => {
    expect(CONSULTA_DESKTOP).toBe("(min-width: 1024px)");
  });

  it("celular → false", () => {
    simular(false);
    render(<Mostrar />);
    expect(screen.getByTestId("d")).toHaveTextContent("false");
  });

  it("desktop → true", () => {
    simular(true);
    render(<Mostrar />);
    expect(screen.getByTestId("d")).toHaveTextContent("true");
  });

  it("acompanha a mudança de largura e para de ouvir ao sair", () => {
    const tela = simular(false);
    const { unmount } = render(<Mostrar />);
    act(() => tela.mudar(true));
    expect(screen.getByTestId("d")).toHaveTextContent("true");
    act(() => tela.mudar(false));
    expect(screen.getByTestId("d")).toHaveTextContent("false");
    unmount();
    expect(tela.ouvintes.size).toBe(0);
  });
});
