import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { Home, Navigation, Car, Crown, User } from "lucide-react";
import { AppShell, type Tab } from "@/components/AppShell";
import { useConect } from "@/lib/store";
import { NivelBadge } from "@/components/nivel/NivelBadge";
import { getNivelByViagens, progressoMock } from "@/lib/niveis";
import { abaAtivaMotorista, telaCheiaMotorista } from "@/lib/area-da-rota";

export const Route = createFileRoute("/motorista")({
  component: MotoristaLayout,
});

const tabs: Tab[] = [
  { to: "/motorista", label: "Início", icon: Home },
  { to: "/motorista/rodar", label: "Rodar", icon: Navigation },
  { to: "/motorista/veiculo", label: "Veículo", icon: Car },
  { to: "/motorista/clube", label: "Clube", icon: Crown },
  { to: "/motorista/perfil", label: "Perfil", icon: User },
];

function MotoristaLayout() {
  const nome = useConect((s) => s.nomeUsuario) || "Motorista";
  const nivel = getNivelByViagens(progressoMock.viagensTotais);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <AppShell
      title={`Olá, ${nome.split(" ")[0]}`}
      tabs={tabs}
      abaAtiva={abaAtivaMotorista(pathname)}
      rotuloAbas="legivel"
      telaCheiaNoCelular={telaCheiaMotorista(pathname)}
      right={
        <div className="flex shrink-0 items-center gap-2">
          <NivelBadge nivel={nivel} size="sm" />
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
            style={{ backgroundImage: nivel.gradient }}
          >
            {nome.charAt(0).toUpperCase()}
          </div>
        </div>
      }
    >
      <Outlet />
    </AppShell>
  );
}
