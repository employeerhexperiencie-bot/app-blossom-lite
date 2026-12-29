// Mapa "tela → área" do motorista (Etapa 2, seção 3; tarefa T1).
// Diz qual aba da navegação principal fica acesa em cada rota.
// Não muda rotas, dados nem regras: só a indicação visual da área.

export type AreaMotorista = "inicio" | "rodar" | "veiculo" | "clube" | "perfil";

// Classificação de cada rota do motorista:
// - { area }: a rota mostra a navegação principal e acende essa aba;
// - { telaCheia: true, area }: no celular (até 640 px), a rota não mostra o cabeçalho
//   nem a navegação principal (operação em tela cheia, Etapa 2); a área continua
//   registrada para o voltar. Em telas maiores (tablet e desktop) a tela continua com as abas.
// T4-A: só o check-in é tela cheia.
export type ClassificacaoRota =
  { area: AreaMotorista; telaCheia?: false } | { area: AreaMotorista; telaCheia: true };

// Chave: caminho da rota como em createFileRoute (com $param).
export const CLASSIFICACAO_ROTAS_MOTORISTA: Record<string, ClassificacaoRota> = {
  "/motorista": { area: "inicio" },
  "/motorista/operacao": { area: "inicio" }, // Ganhos, aberta pela Início
  "/motorista/rodar": { area: "rodar" },
  "/motorista/corridas": { area: "rodar" },
  "/motorista/corridas/$id": { area: "rodar" },
  "/motorista/checkin": { area: "rodar", telaCheia: true }, // AR3: mora na Rodar
  "/motorista/veiculo": { area: "veiculo" },
  "/motorista/vistoria": { area: "veiculo" },
  "/motorista/orcamentos": { area: "veiculo" },
  "/motorista/alugueis": { area: "veiculo" },
  "/motorista/alugueis/$carroId": { area: "veiculo" },
  "/motorista/clube": { area: "clube" },
  "/motorista/jornada": { area: "clube" },
  "/motorista/beneficios": { area: "clube" },
  "/motorista/beneficios/$parceiroId": { area: "clube" },
  "/motorista/perfil": { area: "perfil" },
};

// Caminho de cada aba da navegação principal.
export const ROTA_DA_AREA: Record<AreaMotorista, string> = {
  inicio: "/motorista",
  rodar: "/motorista/rodar",
  veiculo: "/motorista/veiculo",
  clube: "/motorista/clube",
  perfil: "/motorista/perfil",
};

function casa(padrao: string, caminho: string): boolean {
  const a = padrao.split("/");
  const b = caminho.split("/");
  if (a.length !== b.length) return false;
  return a.every((parte, i) => (parte.startsWith("$") ? b[i] !== "" : parte === b[i]));
}

/** Classificação da rota atual, ou null se a rota não estiver no mapa. */
export function classificarRota(pathname: string): ClassificacaoRota | null {
  const caminho = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const exata = CLASSIFICACAO_ROTAS_MOTORISTA[caminho];
  if (exata) return exata;
  for (const [padrao, c] of Object.entries(CLASSIFICACAO_ROTAS_MOTORISTA)) {
    if (padrao.includes("$") && casa(padrao, caminho)) return c;
  }
  return null;
}

/** Caminho da aba que deve ficar acesa, ou null (nenhuma aba acesa). */
export function abaAtivaMotorista(pathname: string): string | null {
  const c = classificarRota(pathname);
  return c ? ROTA_DA_AREA[c.area] : null;
}

/**
 * Tela principal da área da rota: destino do voltar quando não há uma tela anterior do app.
 * Vem do mapa de áreas (T1); rota fora do mapa vai para a Início.
 */
export function destinoSemOrigem(pathname: string): string {
  const classificacao = classificarRota(pathname);
  return classificacao ? ROTA_DA_AREA[classificacao.area] : ROTA_DA_AREA.inicio;
}

/** A rota é uma operação em tela cheia (sem cabeçalho nem abas no celular)? Rota fora do mapa: não. */
export function telaCheiaMotorista(pathname: string): boolean {
  return classificarRota(pathname)?.telaCheia === true;
}
