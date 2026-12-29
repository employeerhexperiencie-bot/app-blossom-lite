// T2 — voltar das telas fora das abas: volta para a origem dentro do app; sem origem,
// vai para a tela principal da área (mapa da T1), substituindo a entrada do histórico.
import { describe, it, expect } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
  useRouterState,
} from "@tanstack/react-router";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BotaoVoltar } from "./BotaoVoltar";
import { destinoSemOrigem } from "@/lib/area-da-rota";

function Tela() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <>
      <BotaoVoltar />
      <output data-testid="rota">{pathname}</output>
    </>
  );
}

/** Abre o app com um histórico em memória; a última entrada é a tela atual. */
async function montar(historico: string[]) {
  const history = createMemoryHistory({ initialEntries: historico });
  const router = createRouter({ routeTree: createRootRoute({ component: Tela }), history });
  render(<RouterProvider router={router} />);
  await screen.findByTestId("rota");
  return { router, history };
}

async function tocarVoltar() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
  });
}

const rotaAtual = () => screen.getByTestId("rota").textContent;

describe("BotaoVoltar: tela principal da área", () => {
  it.each([
    ["/motorista/operacao", "/motorista"],
    ["/motorista/orcamentos", "/motorista/veiculo"],
    ["/motorista/alugueis", "/motorista/veiculo"],
    ["/motorista/alugueis/c1", "/motorista/veiculo"],
    ["/motorista/vistoria", "/motorista/veiculo"],
    ["/motorista/jornada", "/motorista/clube"],
    ["/motorista/beneficios", "/motorista/clube"],
    ["/motorista/beneficios/p1", "/motorista/clube"],
  ])("%s → %s", (rota, destino) => {
    expect(destinoSemOrigem(rota)).toBe(destino);
  });

  it("rota fora do mapa vai para a Início", () => {
    expect(destinoSemOrigem("/motorista/nao-existe")).toBe("/motorista");
  });
});

describe("BotaoVoltar: comportamento", () => {
  // Origem diferente da tela principal da área (Veículo), para distinguir os dois caminhos.
  it("com origem no app, volta para ela", async () => {
    const { history } = await montar(["/motorista", "/motorista/vistoria"]);
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista"));
    expect(history.length).toBe(2);
  });

  it("sem origem (aberta direto), vai para a tela principal sem criar entrada", async () => {
    const { history } = await montar(["/motorista/beneficios/p1"]);
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/clube"));
    expect(history.length).toBe(1);
    expect(history.canGoBack()).toBe(false);
  });

  it("depois de um replace, volta para a tela anterior à substituída", async () => {
    const { router } = await montar(["/motorista/rodar", "/motorista/beneficios"]);
    await act(async () => {
      await router.navigate({ to: "/motorista/beneficios/p1" as string, replace: true });
    });
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/beneficios/p1"));
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/rodar"));
  });

  it("duas vezes seguidas: a origem e depois a origem anterior", async () => {
    await montar(["/motorista/clube", "/motorista/beneficios", "/motorista/beneficios/p1"]);
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/beneficios"));
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/clube"));
  });

  it("aberta direto e tocada duas vezes: vai para a tela principal e para nela", async () => {
    const { history } = await montar(["/motorista/alugueis/c1"]);
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/veiculo"));
    await tocarVoltar();
    await waitFor(() => expect(rotaAtual()).toBe("/motorista/veiculo"));
    expect(history.length).toBe(1);
  });
});

describe("BotaoVoltar: variantes", () => {
  function variante(v: "texto" | "foto") {
    const root = createRootRoute({ component: () => <BotaoVoltar variante={v} /> });
    const router = createRouter({
      routeTree: root,
      history: createMemoryHistory({ initialEntries: ["/motorista/vistoria"] }),
    });
    render(<RouterProvider router={router} />);
  }

  it("texto: ícone e a palavra Voltar, alvo de pelo menos 44 px", async () => {
    variante("texto");
    const b = await screen.findByRole("button", { name: "Voltar" });
    expect(b.textContent?.trim()).toBe("Voltar");
    expect(b.className).toContain("min-h-11");
  });

  it("foto: só o ícone, com nome acessível, 44 × 44 px", async () => {
    variante("foto");
    const b = await screen.findByRole("button", { name: "Voltar" });
    expect(b.textContent?.trim()).toBe("");
    expect(b.className).toContain("h-11");
    expect(b.className).toContain("w-11");
  });
});

describe("BotaoVoltar: onde aparece (CA7)", () => {
  const rotas = join(process.cwd(), "src/routes");
  const fonte = (arquivo: string) => readFileSync(join(rotas, arquivo), "utf8");
  const usos = (arquivo: string) => fonte(arquivo).match(/<BotaoVoltar\b[^>]*\/>/g) ?? [];

  const comTexto = [
    "motorista.operacao.tsx",
    "motorista.orcamentos.tsx",
    "motorista.alugueis.index.tsx",
    "motorista.vistoria.tsx",
    "motorista.jornada.tsx",
    "motorista.beneficios.index.tsx",
    "motorista.checkin.tsx", // T4-A
  ];
  const comFoto = ["motorista.alugueis.$carroId.tsx", "motorista.beneficios.$parceiroId.tsx"];

  it.each(comTexto)("%s tem um voltar com texto", (arquivo) => {
    const u = usos(arquivo);
    expect(u).toHaveLength(1);
    expect(u[0]).not.toContain('variante="foto"');
  });

  it.each(comFoto)("%s tem um voltar sobre a foto", (arquivo) => {
    const u = usos(arquivo);
    expect(u).toHaveLength(1);
    expect(u[0]).toContain('variante="foto"');
  });

  it("nenhuma outra tela usa o voltar (abas, Corrida, lista de Corridas, outros perfis)", () => {
    const esperadas = new Set([...comTexto, ...comFoto]);
    const outras = readdirSync(rotas).filter(
      (a) => a.endsWith(".tsx") && !esperadas.has(a) && fonte(a).includes("BotaoVoltar"),
    );
    expect(outras).toEqual([]);
  });
});
