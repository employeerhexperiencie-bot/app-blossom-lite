// T1 — mapa "tela → área" do motorista (Etapa 2, seção 3).
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CLASSIFICACAO_ROTAS_MOTORISTA,
  ROTA_DA_AREA,
  abaAtivaMotorista,
  classificarRota,
  telaCheiaMotorista,
} from "./area-da-rota";

const PASTA_ROTAS = join(process.cwd(), "src", "routes");

/** Caminho declarado em createFileRoute de cada arquivo de rota do motorista (sem o layout). */
function rotasDoMotorista(): string[] {
  return readdirSync(PASTA_ROTAS)
    .filter((f) => f.startsWith("motorista.") && f.endsWith(".tsx"))
    .map((f) => {
      const fonte = readFileSync(join(PASTA_ROTAS, f), "utf8");
      const m = fonte.match(/createFileRoute\("([^"]+)"\)/);
      if (!m) throw new Error(`Sem createFileRoute em ${f}`);
      return m[1];
    })
    .filter((caminho) => caminho !== "/motorista") // layout: motorista.tsx
    .concat(["/motorista"]) // a Início (motorista.index.tsx) declara "/motorista/"
    .map((c) => (c.length > 1 ? c.replace(/\/$/, "") : c));
}

describe("cobertura do mapa", () => {
  it("toda rota do motorista em src/routes tem classificação", () => {
    const semClassificacao = [...new Set(rotasDoMotorista())].filter(
      (r) => !(r in CLASSIFICACAO_ROTAS_MOTORISTA),
    );
    expect(semClassificacao).toEqual([]);
  });

  it("o mapa não tem rota que não existe", () => {
    const existentes = new Set(rotasDoMotorista());
    const sobrando = Object.keys(CLASSIFICACAO_ROTAS_MOTORISTA).filter((r) => !existentes.has(r));
    expect(sobrando).toEqual([]);
  });

  it("toda classificação tem área válida; tela cheia é marcada explicitamente", () => {
    for (const [rota, c] of Object.entries(CLASSIFICACAO_ROTAS_MOTORISTA)) {
      expect(Object.keys(ROTA_DA_AREA), rota).toContain(c.area);
      expect(c.telaCheia === undefined || typeof c.telaCheia === "boolean", rota).toBe(true);
    }
  });
});

describe("área de cada rota (Etapa 2, seção 3)", () => {
  const esperado: [string, string][] = [
    ["/motorista", "/motorista"],
    ["/motorista/operacao", "/motorista"],
    ["/motorista/rodar", "/motorista/rodar"],
    ["/motorista/corridas", "/motorista/rodar"],
    ["/motorista/corridas/abc123", "/motorista/rodar"],
    ["/motorista/checkin", "/motorista/rodar"],
    ["/motorista/veiculo", "/motorista/veiculo"],
    ["/motorista/vistoria", "/motorista/veiculo"],
    ["/motorista/orcamentos", "/motorista/veiculo"],
    ["/motorista/alugueis", "/motorista/veiculo"],
    ["/motorista/alugueis/c3", "/motorista/veiculo"],
    ["/motorista/clube", "/motorista/clube"],
    ["/motorista/jornada", "/motorista/clube"],
    ["/motorista/beneficios", "/motorista/clube"],
    ["/motorista/beneficios/1", "/motorista/clube"],
    ["/motorista/perfil", "/motorista/perfil"],
  ];

  it.each(esperado)("%s acende %s", (rota, aba) => {
    expect(abaAtivaMotorista(rota)).toBe(aba);
  });

  it("barra no fim não muda a área", () => {
    expect(abaAtivaMotorista("/motorista/")).toBe("/motorista");
    expect(abaAtivaMotorista("/motorista/alugueis/")).toBe("/motorista/veiculo");
  });

  it("rota desconhecida não acende nenhuma aba", () => {
    expect(classificarRota("/motorista/inexistente")).toBeNull();
    expect(abaAtivaMotorista("/motorista/inexistente")).toBeNull();
    expect(abaAtivaMotorista("/motorista/alugueis/c3/extra")).toBeNull();
  });
});

describe("navegação principal do motorista", () => {
  const layout = readFileSync(join(PASTA_ROTAS, "motorista.tsx"), "utf8");

  it("tem as cinco abas na ordem aprovada, sem Operação", () => {
    const rotulos = [...layout.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
    expect(rotulos).toEqual(["Início", "Rodar", "Veículo", "Clube", "Perfil"]);
  });

  it("cada aba aponta para a rota da sua área", () => {
    const destinos = [...layout.matchAll(/\{ to: "([^"]+)", label:/g)].map((m) => m[1]);
    expect(destinos).toEqual([
      ROTA_DA_AREA.inicio,
      ROTA_DA_AREA.rodar,
      ROTA_DA_AREA.veiculo,
      ROTA_DA_AREA.clube,
      ROTA_DA_AREA.perfil,
    ]);
  });
});

describe("tela Veículo", () => {
  const fonte = readFileSync(join(PASTA_ROTAS, "motorista.veiculo.tsx"), "utf8");

  it("não lê store, estado do motorista nem dados de exemplo (abre em E1 a E7)", () => {
    expect(fonte).not.toMatch(/@\/lib\/(store|mock|regras|vistorias)/);
    expect(fonte).not.toMatch(/use(Conect|Proprietario|Oficina|Parceiro|Carro)\b/);
    expect(fonte).not.toMatch(/redirect|beforeLoad/);
  });

  it("tem só os três atalhos, para rotas que existem", () => {
    const destinos = [...fonte.matchAll(/to: "([^"]+)"/g)].map((m) => m[1]);
    expect(destinos).toEqual([
      "/motorista/alugueis",
      "/motorista/vistoria",
      "/motorista/orcamentos",
    ]);
    for (const d of destinos) expect(CLASSIFICACAO_ROTAS_MOTORISTA[d]).toBeDefined();
  });
});

// T4-A — operações em tela cheia: nesta rodada só o check-in (AR3: mora na Rodar).
describe("tela cheia (T4-A)", () => {
  it("só o check-in é tela cheia no mapa", () => {
    const cheias = Object.entries(CLASSIFICACAO_ROTAS_MOTORISTA)
      .filter(([, c]) => c.telaCheia === true)
      .map(([r]) => r);
    expect(cheias).toEqual(["/motorista/checkin"]);
  });

  it("o check-in continua na área Rodar", () => {
    expect(classificarRota("/motorista/checkin")).toEqual({ area: "rodar", telaCheia: true });
    expect(abaAtivaMotorista("/motorista/checkin")).toBe("/motorista/rodar");
  });

  it.each([
    ["/motorista/checkin", true],
    ["/motorista/checkin/", true],
    ["/motorista", false],
    ["/motorista/rodar", false],
    ["/motorista/corridas", false],
    ["/motorista/corridas/co1", false],
    ["/motorista/vistoria", false],
    ["/motorista/nao-existe", false],
    ["/loja/catalogo", false],
  ])("%s → tela cheia %s", (rota, esperado) => {
    expect(telaCheiaMotorista(rota)).toBe(esperado);
  });
});
