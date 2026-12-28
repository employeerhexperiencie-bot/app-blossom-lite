import { FlaskConical } from "lucide-react";

/**
 * Selo "Simulação" (diretriz A6): identifica o conteúdo demonstrativo de uma tela.
 * O texto em `detalhe` deve dizer exatamente o que é de exemplo, sem afirmar que
 * outros elementos da tela também são fictícios.
 */
export function SeloSimulacao({
  detalhe,
  className = "",
}: {
  detalhe: string;
  className?: string;
}) {
  return (
    <p
      role="note"
      className={`flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground ${className}`}
    >
      <FlaskConical aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      <span>
        <span className="font-bold uppercase tracking-wider text-warning">Simulação</span>
        <span className="text-muted-foreground"> · {detalhe}</span>
      </span>
    </p>
  );
}
