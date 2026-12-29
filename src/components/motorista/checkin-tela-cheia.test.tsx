// T4-A — check-in em tela cheia: muda só a forma da tela. Passos, textos, km, envio e
// redirecionamento continuam como antes; no desktop (D12) o check-in não pode ser feito.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
  useRouterState,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { Route } from "@/routes/motorista.checkin";
import { useConect } from "@/lib/store";
import { useProprietario } from "@/lib/store-proprietario";
import { MOTORISTA_LOGADO_ID } from "@/lib/mock-proprietario";
import { simularLargura } from "@/test/largura";

const Checkin = Route.options.component as ComponentType;
const inicialConect = useConect.getState();
const inicialProprietario = useProprietario.getState();

const PASSOS = [
  ["Selfie facial", "Confirma que é você ao volante"],
  ["Foto frontal do carro", "Para conferir lataria"],
  ["Foto traseira do carro", "Inclua a placa"],
  ["Foto interna", "Banco e painel"],
];

async function abrir(historico = ["/motorista/rodar", "/motorista/checkin"]) {
  function Tela() {
    const pathname = useRouterState({ select: (s) => s.location.pathname });
    return (
      <>
        {pathname === "/motorista/checkin" && <Checkin />}
        <output data-testid="rota">{pathname}</output>
      </>
    );
  }
  const router = createRouter({
    routeTree: createRootRoute({ component: Tela }),
    history: createMemoryHistory({ initialEntries: historico }),
  });
  render(<RouterProvider router={router} />);
  await screen.findByText("Check-in do dia");
  return router;
}

const botaoPasso = (titulo: string) => screen.getByRole("button", { name: new RegExp(titulo) });
const botaoPrincipal = () =>
  screen.getByRole("button", { name: /Complete as 4 fotos|Enviar para validação/ });

function comContratoAtivo() {
  useProprietario.setState({
    contratos: useProprietario
      .getState()
      .contratos.map((c) =>
        c.id === "ct1" ? { ...c, motoristaId: MOTORISTA_LOGADO_ID, status: "ativo" as const } : c,
      ),
  });
}

beforeEach(() => {
  useConect.setState({ ...inicialConect, checkin: null }, true);
  useProprietario.setState(inicialProprietario, true);
});
afterEach(() => vi.unstubAllGlobals());

// Celular: até 640 px, inclusive. Os limites são testados dos dois lados.
describe.each([360, 640])("check-in no celular (%i px)", (largura) => {
  beforeEach(() => {
    simularLargura(largura);
  });

  it("mostra os mesmos textos e os 4 passos de antes", async () => {
    await abrir();
    expect(screen.getByText("Obrigatório para receber corridas hoje.")).toBeInTheDocument();
    for (const [titulo, desc] of PASSOS) {
      const b = botaoPasso(titulo);
      expect(within(b).getByText(desc)).toBeInTheDocument();
      expect(within(b).getByText("Tirar")).toBeInTheDocument();
      expect(b).toBeEnabled();
      expect(b.className).not.toContain("opacity-60");
    }
    expect(botaoPrincipal()).toHaveTextContent("Complete as 4 fotos");
    expect(botaoPrincipal()).toBeDisabled();
    expect(screen.queryByText(/só pelo celular/)).not.toBeInTheDocument();
  });

  it("tem o voltar padrão, que volta para a tela de origem", async () => {
    await abrir(["/motorista", "/motorista/checkin"]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    });
    await waitFor(() => expect(screen.getByTestId("rota")).toHaveTextContent(/^\/motorista$/));
  });

  it("aberto direto, o voltar vai para a Rodar (área do check-in)", async () => {
    await abrir(["/motorista/checkin"]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    });
    await waitFor(() => expect(screen.getByTestId("rota")).toHaveTextContent("/motorista/rodar"));
  });

  it("botão principal com 48 px, preso ao rodapé e acima da área segura", async () => {
    await abrir();
    const b = botaoPrincipal();
    expect(b.className).toMatch(/(^|\s)h-12(\s|$)/);
    const rodape = b.parentElement!;
    // Preso ao rodapé só no celular (até 640 px); em telas maiores, no fluxo normal.
    expect(rodape.className).toMatch(/(^|\s)celular:sticky(\s|$)/);
    expect(rodape.className).toContain("celular:bottom-0");
    expect(rodape.className).toContain("env(safe-area-inset-bottom)");
    expect(rodape.className).not.toMatch(/(^|\s)sticky(\s|$)/);
  });

  it("o progresso parcial fica guardado ao sair e voltar", async () => {
    await abrir();
    fireEvent.click(botaoPasso("Selfie facial"));
    expect(useConect.getState().checkin?.selfie).toBe(true);
    cleanup(); // sai da tela
    await abrir(); // e volta
    expect(within(botaoPasso("Selfie facial")).getByText("Pronto")).toBeInTheDocument();
    expect(within(botaoPasso("Foto interna")).getByText("Tirar")).toBeInTheDocument();
  });

  it("o fluxo continua igual: 4 fotos → enviar → validando → aprovado → Início", async () => {
    await abrir();
    for (const [titulo] of PASSOS) fireEvent.click(botaoPasso(titulo));
    for (const [titulo] of PASSOS) {
      expect(within(botaoPasso(titulo)).getByText("Pronto")).toBeInTheDocument();
      expect(botaoPasso(titulo)).toBeDisabled();
    }
    expect(botaoPrincipal()).toHaveTextContent("Enviar para validação");
    expect(botaoPrincipal()).toBeEnabled();
    fireEvent.click(botaoPrincipal());
    expect(await screen.findByText("Validando com IA…")).toBeInTheDocument();
    expect(useConect.getState().checkin?.iaStatus).toBe("analisando");
    expect(
      await screen.findByText("Aprovado! Liberado para rodar.", {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("rota")).toHaveTextContent(/^\/motorista$/), {
      timeout: 3000,
    });
  });

  it("com carro alugado, o km continua com a mesma regra e avisos com 12 px", async () => {
    comContratoAtivo();
    await abrir();
    const campo = screen.getByRole("spinbutton");
    expect(campo).toBeEnabled();
    const aviso = screen.getByText(
      "Vai para o proprietário e mantém a manutenção do carro em dia.",
    );
    expect(aviso.className).toContain("text-xs");
    expect(aviso.className).not.toContain("text-[11px]");
    fireEvent.change(campo, { target: { value: "1" } });
    const erro = screen.getByText("O km não pode ser menor que o último registrado.");
    expect(erro.className).toContain("text-xs");
    for (const [titulo] of PASSOS) fireEvent.click(botaoPasso(titulo));
    expect(botaoPrincipal()).toBeDisabled(); // km menor que o último: não envia, como antes
  });
});

// Tablet (641 a 1023 px) sem regra própria aprovada: bloqueado como o desktop (D12).
describe.each([641, 1023, 1024, 1280])("check-in bloqueado fora do celular (%i px)", (largura) => {
  beforeEach(() => {
    simularLargura(largura);
  });

  it("avisa que é feito pelo celular", async () => {
    await abrir();
    expect(screen.getByText(/O check-in é feito só pelo celular/)).toBeInTheDocument();
  });

  it("não deixa tirar as fotos", async () => {
    await abrir();
    for (const [titulo] of PASSOS) {
      expect(botaoPasso(titulo)).toBeDisabled();
      expect(botaoPasso(titulo).className).toContain("opacity-60");
      fireEvent.click(botaoPasso(titulo));
    }
    const c = useConect.getState().checkin;
    expect([c?.selfie, c?.fotoFrontal, c?.fotoTraseira, c?.fotoInterna]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it("não deixa enviar, mesmo com as 4 fotos já feitas no celular", async () => {
    useConect.getState().iniciarCheckin();
    for (const campo of ["selfie", "fotoFrontal", "fotoTraseira", "fotoInterna"] as const) {
      useConect.getState().marcarFoto(campo);
    }
    await abrir();
    expect(botaoPrincipal()).toHaveTextContent("Enviar para validação");
    expect(botaoPrincipal()).toBeDisabled();
    fireEvent.click(botaoPrincipal());
    expect(useConect.getState().checkin?.iaStatus).toBe("pendente");
  });

  it("não deixa informar o km", async () => {
    comContratoAtivo();
    await abrir();
    expect(screen.getByRole("spinbutton")).toBeDisabled();
  });

  it("o voltar continua funcionando", async () => {
    await abrir(["/motorista", "/motorista/checkin"]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    });
    await waitFor(() => expect(screen.getByTestId("rota")).toHaveTextContent(/^\/motorista$/));
  });
});

// HTML do servidor (antes de o navegador ler a largura): tudo bloqueado e sem o aviso,
// para um celular não ver "feito só pelo celular" enquanto a página carrega.
describe.each([360, 640, 641, 1024])("check-in no HTML do servidor (%i px)", (largura) => {
  beforeEach(() => {
    simularLargura(largura);
  });

  it("sai com os passos e o envio bloqueados e sem o aviso", async () => {
    function Tela() {
      return <Checkin />;
    }
    const router = createRouter({
      routeTree: createRootRoute({ component: Tela }),
      history: createMemoryHistory({ initialEntries: ["/motorista/checkin"] }),
    });
    await router.load();
    const html = renderToString(<RouterProvider router={router} />);
    const caixa = document.createElement("div");
    caixa.innerHTML = html;
    expect(caixa.textContent).toContain("Check-in do dia");
    expect(caixa.textContent).not.toContain("só pelo celular");
    const passos = [...caixa.querySelectorAll("button")].filter((b) =>
      /Selfie|Foto/.test(b.textContent ?? ""),
    );
    expect(passos).toHaveLength(4);
    for (const b of passos) expect(b.disabled).toBe(true);
  });
});
