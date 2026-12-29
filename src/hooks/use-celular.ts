import { useSyncExternalStore } from "react";

// Celular: até 640 px, inclusive (Etapa 2, seção 8). É a mesma faixa da variante "celular"
// do CSS (src/styles.css), que o AppShell usa nas operações em tela cheia.
// D12: operações como o check-in são exclusivas do celular. Tablet (641 a 1023 px) não tem
// regra própria aprovada; enquanto não tiver, fica fora do celular, como o desktop.
export const CONSULTA_CELULAR = "(max-width: 640px)";

function assinar(avisar: () => void) {
  const mql = window.matchMedia(CONSULTA_CELULAR);
  mql.addEventListener("change", avisar);
  return () => mql.removeEventListener("change", avisar);
}

/**
 * true na tela de celular. No servidor, e na hidratação, vale false (bloqueado); só depois que o
 * navegador lê a largura real, e ela está dentro de 640 px, passa a true.
 */
export function useEhCelular(): boolean {
  return useSyncExternalStore(
    assinar,
    () => window.matchMedia(CONSULTA_CELULAR).matches,
    () => false,
  );
}

const nada = () => () => {};

/**
 * false no servidor e durante a hidratação; true depois que o navegador já leu a largura real.
 * Serve para não mostrar avisos que dependem da largura antes de ela ser conhecida.
 */
export function useLarguraConfirmada(): boolean {
  return useSyncExternalStore(
    nada,
    () => true,
    () => false,
  );
}
