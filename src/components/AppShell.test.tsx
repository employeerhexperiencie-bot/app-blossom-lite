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
