import { useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { destinoSemOrigem } from "@/lib/area-da-rota";

/**
 * Voltar das telas fora das abas (Etapa 2): volta para a tela de onde o motorista veio.
 * Sem uma tela anterior do app nesta página (link direto, nova aba, vindo de outro site),
 * vai para a tela principal da área, substituindo a entrada atual do histórico.
 * A decisão é tomada no toque, e não na montagem, para valer o histórico real do aparelho.
 */
export function BotaoVoltar({
  variante = "texto",
  className = "",
}: {
  /** "texto": ícone e a palavra Voltar. "foto": só o ícone, sobre a foto do topo. */
  variante?: "texto" | "foto";
  className?: string;
}) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  function voltar() {
    if (router.history.canGoBack()) {
      router.history.back();
      return;
    }
    void router.navigate({ to: destinoSemOrigem(pathname), replace: true });
  }

  if (variante === "foto") {
    return (
      <button
        type="button"
        onClick={voltar}
        aria-label="Voltar"
        className={`grid h-11 w-11 place-items-center rounded-full bg-card/90 shadow-soft backdrop-blur ${className}`}
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={voltar}
      className={`-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 pr-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground ${className}`}
    >
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Voltar
    </button>
  );
}
