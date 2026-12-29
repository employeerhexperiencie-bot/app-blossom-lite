// T4-A ajuste — celular até 640 px, inclusive (Etapa 2, seção 8). Tablet (641 a 1023 px) e
// desktop (a partir de 1024 px) ficam fora do celular.
import { describe, it, expect, afterEach, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { CONSULTA_CELULAR, useEhCelular } from "./use-celular";
import { simularLargura } from "@/test/largura";

function Mostrar() {
  return <output data-testid="c">{String(useEhCelular())}</output>;
}

afterEach(() => vi.unstubAllGlobals());

describe("useEhCelular", () => {
  it("usa a consulta de até 640 px", () => {
    expect(CONSULTA_CELULAR).toBe("(max-width: 640px)");
  });

  it.each([
    [320, true],
    [360, true],
    [390, true],
    [640, true],
    [641, false],
    [768, false],
    [1023, false],
    [1024, false],
    [1280, false],
  ])("%i px → celular %s", (largura, esperado) => {
    simularLargura(largura);
    render(<Mostrar />);
    expect(screen.getByTestId("c")).toHaveTextContent(String(esperado));
  });

  it("acompanha a mudança de largura e para de ouvir ao sair", () => {
    const tela = simularLargura(640);
    const { unmount } = render(<Mostrar />);
    act(() => tela.mudar(641));
    expect(screen.getByTestId("c")).toHaveTextContent("false");
    act(() => tela.mudar(640));
    expect(screen.getByTestId("c")).toHaveTextContent("true");
    unmount();
    expect(tela.ouvintes.size).toBe(0);
  });
});
