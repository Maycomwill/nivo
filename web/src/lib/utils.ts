import Papa from "papaparse";
import type { AddTransactionProps, CSVTransaction } from "./types";
export { cn } from "cn";
import { isValid, parse } from "date-fns";

export function parseCSV(csv: string): AddTransactionProps[] {
  const result = Papa.parse<CSVTransaction>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  if (result.errors.length > 0) {
    throw new Error(`Erro ao interpretar CSV: ${result.errors[0].message}`);
  }

  // console.log(result.data);

  return result.data.map((item, index) => {
    if (!["Entrada", "Saída"].includes(item.movimentação)) {
      throw new Error(`Movimentação inválida na linha ${index + 2}`);
    }
    if (
      ![
        "salário",
        "contas",
        "investimentos",
        "cartão",
        "alimentação",
        "compras",
        "carro",
        "moto",
        "outros",
        "financiamento",
      ].includes(item.categoria.toLowerCase())
    ) {
      throw new Error(`Categoria inválida na linha ${index + 2}`);
    }

    const category =
      item.categoria.toLowerCase() as AddTransactionProps["category"];

    const operation =
      item.movimentação.toLowerCase() === "entrada" ? "income" : "expense";

    function parseBRL(valor: string): number {
      const limpo = valor.replace(/[^\d,-]/g, "").replace(",", ".");
      return Math.abs(Number(limpo));
    }

    const amount = parseBRL(item.valor);
    const date = parse(item.data, "dd/MM/yyyy", new Date());

    if (!isValid(date)) {
      throw new Error(`Data inválida: ${item.data}`);
    }

    if (!["Sim", "Não", ""].includes(item.fixo)) {
      throw new Error(`Valor inválido para fixo na linha ${index + 2}`);
    }
    const fixed = item.fixo !== "Sim" ? false : true;

    return {
      date,
      operation,
      category,
      description: item.descrição,
      amount: amount,
      fixed,
      external_id: item.external_id,
    };
  });
}

export function searchMonth(entry: string | null): string {
  let month;
  if (entry === "1") {
    month = "janeiro";
    return month;
  } else if (entry === "2") {
    month = "fevereiro";
    return month;
  } else if (entry === "3") {
    month = "março";
    return month;
  } else if (entry === "4") {
    month = "abril";
    return month;
  } else if (entry === "5") {
    month = "maio";
    return month;
  } else if (entry === "6") {
    month = "junho";
    return month;
  } else if (entry === "7") {
    month = "julho";
    return month;
  } else if (entry === "8") {
    month = "agosto";
    return month;
  } else if (entry === "9") {
    month = "setembro";
    return month;
  } else if (entry === "10") {
    month = "outubro";
    return month;
  } else if (entry === "11") {
    month = "novembro";
    return month;
  } else if (entry === "12") {
    month = "dezembro";
    return month;
  }
  month = "";
  return month;
}
