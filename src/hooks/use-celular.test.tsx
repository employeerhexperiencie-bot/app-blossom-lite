// T4-A ajuste — celular até 640 px, inclusive (Etapa 2, seção 8). Tablet (641 a 1023 px) e
// desktop (a partir de 1024 px) ficam fora do celular.
import { describe, it, expect, afterEach, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { CONSULTA_CELULAR, useEhCelular, useLarguraConfirmada } from "./use-celular";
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

// Servidor e hidratação: começa bloqueado e só libera depois de ler a largura real.
describe("useEhCelular no servidor e na hidratação", () => {
  it.each([360, 640, 641, 1024])(
    "%i px: o HTML do servidor sai com false (bloqueado)",
    (largura) => {
      simularLargura(largura);
      expect(renderToString(<Mostrar />)).toContain(">false<");
    },
  );

  it.each([
    [640, "true"],
    [641, "false"],
    [1024, "false"],
  ])("%i px: depois de hidratar, vale %s", async (largura, esperado) => {
    simularLargura(largura);
    const html = renderToString(<Mostrar />);
    const caixa = document.createElement("div");
    caixa.innerHTML = html;
    document.body.appendChild(caixa);
    expect(caixa.textContent).toBe("false"); // antes da hidratação: bloqueado
    let raiz: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      raiz = hydrateRoot(caixa, <Mostrar />);
    });
    expect(caixa.textContent).toBe(esperado);
    act(() => raiz!.unmount());
    caixa.remove();
  });

  it("depois de hidratar a 640 px, passar a 641 px bloqueia de novo", async () => {
    const tela = simularLargura(640);
    const caixa = document.createElement("div");
    caixa.innerHTML = renderToString(<Mostrar />);
    document.body.appendChild(caixa);
    let raiz: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      raiz = hydrateRoot(caixa, <Mostrar />);
    });
    expect(caixa.textContent).toBe("true");
    act(() => tela.mudar(641));
    expect(caixa.textContent).toBe("false");
    act(() => tela.mudar(640));
    expect(caixa.textContent).toBe("true");
    act(() => raiz!.unmount());
    caixa.remove();
  });
});

// O aviso de "só pelo celular" depende de a largura já ter sido lida.
describe("useLarguraConfirmada", () => {
  function Confirmada() {
    return <output>{String(useLarguraConfirmada())}</output>;
  }

  it("no servidor vale false", () => {
    expect(renderToString(<Confirmada />)).toContain(">false<");
  });

  it("depois de hidratar vale true", async () => {
    const caixa = document.createElement("div");
    caixa.innerHTML = renderToString(<Confirmada />);
    document.body.appendChild(caixa);
    expect(caixa.textContent).toBe("false");
    let raiz: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      raiz = hydrateRoot(caixa, <Confirmada />);
    });
    expect(caixa.textContent).toBe("true");
    act(() => raiz!.unmount());
    caixa.remove();
  });
});
