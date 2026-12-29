import { useSyncExternalStore } from "react";

// Desktop a partir de 1024 px (Etapa 2, seção 8, D12). É o mesmo limite do "lg" do Tailwind,
// usado pelo AppShell para mostrar o cabeçalho e as abas nas operações em tela cheia.
export const CONSULTA_DESKTOP = "(min-width: 1024px)";

function assinar(avisar: () => void) {
  const mql = window.matchMedia(CONSULTA_DESKTOP);
  mql.addEventListener("change", avisar);
  return () => mql.removeEventListener("change", avisar);
}

/**
 * true na tela de desktop. No servidor, e na hidratação, vale false; logo depois o navegador
 * passa o valor real. Antes da hidratação nenhum botão funciona, então não há janela para operar.
 */
export function useEhDesktop(): boolean {
  return useSyncExternalStore(
    assinar,
    () => window.matchMedia(CONSULTA_DESKTOP).matches,
    () => false,
  );
}
