import {
  Table as UITable,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TransactionProps } from "@/lib/types";
import CategoryIcons from "../category_icons";
import { Edit2 } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { searchMonth } from "@/lib/utils";

function Table({ transactions }: { transactions: TransactionProps[] }) {
  const [searchParams] = useSearchParams();
  const params_month = searchParams.get("month");
  const searchYear = searchParams.get("year");
  const category = searchParams.get("category");
  const month = searchMonth(params_month);
  return (
    <UITable className="overflow-x-hidden">
      <TableCaption>
        Suas movimentações no mês de {month}
        {searchYear && "/" + searchYear.slice(2, 4)}
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center">Cat.</TableHead>
          <TableHead className="w-25">Descrição.</TableHead>
          <TableHead className="text-right">Valor</TableHead>
          <TableHead className="text-right">+</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions
          .filter((t) => {
            if (category) {
              return t.category === category;
            }
            return true;
          })
          .map((transaction: TransactionProps) => {
            return (
              <TableRow key={transaction.id}>
                <TableCell className="w-[5%] place-items-center">
                  <CategoryIcons category={transaction.category} />
                </TableCell>
                <TableCell className="font-medium capitalize">
                  {transaction.description.length >= 20
                    ? transaction.description.slice(0, 15) + "..."
                    : transaction.description}
                </TableCell>
                <TableCell className="text-right">
                  {transaction.amount.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="w-[5%] place-items-end xl:w-fit">
                  <Link
                    to={`/transaction/${transaction.id}`}
                    className="flex w-full place-items-center items-center justify-end"
                  >
                    <Edit2 size={12} />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        <TableRow>
          <TableCell className="w-[5%] place-items-center"></TableCell>
          <TableCell className="font-medium capitalize">
            Total de gastos
          </TableCell>
          <TableCell className="text-right">
            {transactions
              .filter((t) => {
                if (category) {
                  return t.category === category;
                }
                return true;
              })
              .filter((t) => {
                if (t) {
                  return t.operation === "expense";
                }
                return true;
              })
              .reduce((sum, t) => sum + t.amount, 0)
              .toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
          </TableCell>
          <TableCell className="w-[5%] place-items-center"></TableCell>
        </TableRow>
      </TableBody>
    </UITable>
  );
}

export default Table;
