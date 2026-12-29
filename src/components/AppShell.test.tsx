// T1 — a aba acesa do AppShell: o motorista usa o mapa de áreas; os outros
// perfis, que não passam a propriedade nova, continuam com a regra de antes.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Circle } from "lucide-react";
import { AppShell, type Tab } from "./AppShell";
import { abaAtivaMotorista } from "@/lib/area-da-rota";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const abasMotorista: Tab[] = [
  { to: "/motorista", label: "Início", icon: Circle },
  { to: "/motorista/rodar", label: "Rodar", icon: Circle },
  { to: "/motorista/veiculo", label: "Veículo", icon: Circle },
  { to: "/motorista/clube", label: "Clube", icon: Circle },
  { to: "/motorista/perfil", label: "Perfil", icon: Circle },
];

const abasOutroPerfil: Tab[] = [
  { to: "/loja", label: "Início", icon: Circle },
  { to: "/loja/pedidos", label: "Pedidos", icon: Circle },
  { to: "/loja/perfil", label: "Perfil", icon: Circle },
];

function montar(caminho: string, tabs: Tab[], extra: Record<string, unknown>) {
  const root = createRootRoute({
    component: () => (
      <AppShell title="Teste" tabs={tabs} {...extra}>
        <div />
      </AppShell>
    ),
  });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: [caminho] }),
  });
  render(<RouterProvider router={router} />);
}

async function abaAcesaEm(caminho: string, tabs: Tab[], usarMapa: boolean) {
  const root = createRootRoute({
    component: () => (
      <AppShell
        title="Teste"
        tabs={tabs}
        {...(usarMapa ? { abaAtiva: abaAtivaMotorista(caminho) } : {})}
      >
        <div />
      </AppShell>
    ),
  });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: [caminho] }),
  });
  render(<RouterProvider router={router} />);
  await screen.findAllByRole("link");
  const acesas = screen
    .getAllByRole("link")
    .filter(
      (l) => l.className.includes("text-primary") && !l.className.includes("hover:text-foreground"),
    )
    .map((l) => l.textContent);
  return acesas;
}

describe("AppShell", () => {
  it("motorista: Aluguéis acende Veículo, não Início", async () => {
    expect(await abaAcesaEm("/motorista/alugueis", abasMotorista, true)).toEqual(["Veículo"]);
  });

  it("motorista: Ganhos (/motorista/operacao) acende Início", async () => {
    expect(await abaAcesaEm("/motorista/operacao", abasMotorista, true)).toEqual(["Início"]);
  });

  it("motorista: Parceiros acende Clube", async () => {
    expect(await abaAcesaEm("/motorista/beneficios", abasMotorista, true)).toEqual(["Clube"]);
  });

  it("outro perfil sem a propriedade nova: regra do prefixo como antes", async () => {
    expect(await abaAcesaEm("/loja/pedidos/p1", abasOutroPerfil, false)).toEqual(["Pedidos"]);
  });

  it("outro perfil sem a propriedade nova: rota sem aba própria acende a Início, como antes", async () => {
    expect(await abaAcesaEm("/loja/catalogo", abasOutroPerfil, false)).toEqual(["Início"]);
  });
});

// T1.1 — rótulos das abas com 12 px só no motorista; os outros perfis ficam com 11 px.
describe("AppShell: tamanho dos rótulos das abas", () => {
  async function classesDasAbas() {
    await screen.findAllByRole("link");
    return screen.getAllByRole("link").map((l) => l.className);
  }

  it('com rotuloAbas="legivel" (motorista), todas as abas usam text-xs (12 px)', async () => {
    montar("/motorista", abasMotorista, { rotuloAbas: "legivel" });
    const classes = await classesDasAbas();
    expect(classes).toHaveLength(5);
    for (const c of classes) {
      expect(c).toMatch(/(^|\s)text-xs(\s|$)/);
      expect(c).not.toContain("text-[11px]");
    }
  });

  it("sem a propriedade (outros perfis), as abas continuam com text-[11px]", async () => {
    montar("/loja", abasOutroPerfil, {});
    const classes = await classesDasAbas();
    expect(classes).toHaveLength(3);
    for (const c of classes) {
      expect(c).toContain("text-[11px]");
      expect(c).not.toMatch(/(^|\s)text-xs(\s|$)/);
    }
  });
});

// T1.1 — cada um dos cinco perfis não motoristas usa o AppShell sem a opção
// rotuloAbas, portanto com o padrão de 11 px; só o motorista usa "legivel".
describe("AppShell: perfis e tamanho dos rótulos", () => {
  const pasta = join(process.cwd(), "src", "routes");
  const outrosPerfis = ["proprietario", "oficina", "loja", "passageiro", "admin"];

  function abasDoLayout(perfil: string): Tab[] {
    const fonte = readFileSync(join(pasta, `${perfil}.tsx`), "utf8");
    return [...fonte.matchAll(/\{ to: "([^"]+)", label: "([^"]+)"/g)].map((m) => ({
      to: m[1],
      label: m[2],
      icon: Circle,
    }));
  }

  it.each(outrosPerfis)("%s: o layout usa o AppShell sem rotuloAbas", (perfil) => {
    const fonte = readFileSync(join(pasta, `${perfil}.tsx`), "utf8");
    expect(fonte).toContain("<AppShell");
    expect(fonte).not.toContain("rotuloAbas");
  });

  it.each(outrosPerfis)("%s: as abas do perfil renderizam com 11 px", async (perfil) => {
    const abas = abasDoLayout(perfil);
    expect(abas.length).toBeGreaterThanOrEqual(4);
    montar(abas[0].to, abas, {});
    await screen.findAllByRole("link");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(abas.length);
    for (const l of links) {
      expect(l.className).toContain("text-[11px]");
      expect(l.className).not.toMatch(/(^|\s)text-xs(\s|$)/);
    }
  });

  it('motorista: o layout passa rotuloAbas="legivel"', () => {
    const fonte = readFileSync(join(pasta, "motorista.tsx"), "utf8");
    expect(fonte).toContain('rotuloAbas="legivel"');
  });
});

// T4-A — tela cheia no celular: só com a propriedade nova; os outros perfis ficam como antes.
describe("AppShell: tela cheia no celular", () => {
  const pasta = join(process.cwd(), "src", "routes");
  const outrosPerfis = ["proprietario", "oficina", "loja", "passageiro", "admin"];

  function partes() {
    const header = document.querySelector("header")!;
    const nav = document.querySelector("nav")!;
    const main = document.querySelector("main")!;
    return { header, nav, main };
  }

  it("com telaCheiaNoCelular, cabeçalho e abas somem até 640 px e o conteúdo perde a folga das abas", async () => {
    montar("/motorista/checkin", abasMotorista, { telaCheiaNoCelular: true });
    await screen.findAllByRole("link");
    const { header, nav, main } = partes();
    expect(header.className).toMatch(/(^|\s)celular:hidden(\s|$)/);
    expect(nav.className).toMatch(/(^|\s)celular:hidden(\s|$)/);
    expect(main.className).toContain("celular:pb-0");
    expect(main.className).toContain("celular:pt-[env(safe-area-inset-top)]");
    // Acima de 640 px continuam lá: nada usa "hidden" sem o prefixo do celular.
    expect(header.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(nav.className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });

  it("sem a propriedade, as classes são exatamente as de antes", async () => {
    montar("/loja", abasOutroPerfil, {});
    await screen.findAllByRole("link");
    const { header, nav, main } = partes();
    expect(header.className).toBe(
      "sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background/80 px-5 py-3.5 backdrop-blur-xl",
    );
    expect(nav.className).toBe(
      "fixed bottom-0 left-1/2 z-40 w-full max-w-screen-sm -translate-x-1/2 border-t border-border bg-card/95 backdrop-blur-xl",
    );
    expect(main.className).toBe("flex-1 pb-24");
  });

  it("com telaCheiaNoCelular={false}, também igual a antes", async () => {
    montar("/motorista", abasMotorista, { telaCheiaNoCelular: false });
    await screen.findAllByRole("link");
    expect(partes().main.className).toBe("flex-1 pb-24");
    expect(partes().nav.className).not.toContain("celular:");
  });

  it.each(outrosPerfis)("%s: o layout não usa a tela cheia", (perfil) => {
    const fonte = readFileSync(join(pasta, `${perfil}.tsx`), "utf8");
    expect(fonte).not.toContain("telaCheia");
  });

  it("motorista: o layout decide a tela cheia pelo mapa de áreas", () => {
    const fonte = readFileSync(join(pasta, "motorista.tsx"), "utf8");
    expect(fonte).toContain("telaCheiaNoCelular={telaCheiaMotorista(pathname)}");
  });
});

// Ajuste de tablets — a faixa "celular" é até 640 px, inclusive (Etapa 2, seção 8).
describe("faixa celular do CSS", () => {
  it("styles.css define a variante celular como max-width: 640px", () => {
    const css = readFileSync(join(process.cwd(), "src", "styles.css"), "utf8");
    expect(css).toContain("@custom-variant celular (@media (max-width: 640px));");
  });
});
