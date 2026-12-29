import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ClipboardCheck, KeyRound, Wrench, type LucideIcon } from "lucide-react";
import { PageSection } from "@/components/AppShell";

// Aba Veículo (T1): primeira estrutura de navegação, só com atalhos para telas
// que já existem. Não mostra dado de veículo. "Meus veículos", "Veículo do dia"
// e o restante da área entram pela D4, conforme suas especificações aprovadas.
// Abre em qualquer estado do motorista (E1 a E7): não há condição de acesso.

export const Route = createFileRoute("/motorista/veiculo")({
  head: () => ({ meta: [{ title: "Veículo — Motorista | TCHI LÉVA" }] }),
  component: Veiculo,
});

type Atalho = { to: string; titulo: string; descricao: string; icon: LucideIcon };

const atalhos: Atalho[] = [
  {
    to: "/motorista/alugueis",
    titulo: "Aluguéis",
    descricao: "Carros disponíveis para alugar pelo TCHI LÉVA.",
    icon: KeyRound,
  },
  {
    to: "/motorista/vistoria",
    titulo: "Vistoria",
    descricao: "Vistoria periódica do carro alugado pelo app.",
    icon: ClipboardCheck,
  },
  {
    to: "/motorista/orcamentos",
    titulo: "Orçamentos",
    descricao: "Peça orçamento às oficinas e acompanhe os pedidos.",
    icon: Wrench,
  },
];

function Veiculo() {
  return (
    <PageSection>
      <h1 className="font-display text-xl font-bold">Veículo</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Acesse as telas do seu carro. Esta área ainda está sendo montada: os dados do veículo
        aparecem aqui nas próximas etapas.
      </p>

      <ul className="mt-5 space-y-3">
        {atalhos.map((a) => {
          const Icon = a.icon;
          return (
            <li key={a.to}>
              <Link
                to={a.to}
                className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/40"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-bold">{a.titulo}</span>
                  <span className="block text-sm text-muted-foreground">{a.descricao}</span>
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </PageSection>
  );
}
