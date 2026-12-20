import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Edit2Icon } from "lucide-react";
import type { TransactionProps } from "@/lib/types";
import { capitalizeFirstLetter } from "@/functions/capitlize_first_letter";
import DeleteTransaction from "./delete_transaction";

function EditTransaction({ transaction }: { transaction: TransactionProps }) {
  const [open, setOpen] = useState(false);
  function handleOpenDialog() {
    setOpen((prev) => !prev);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={() => {
            return (
              <Button
                onClick={handleOpenDialog}
                aria-haspopup="true"
                size="icon"
                variant="ghost"
              >
                <Edit2Icon size={12} />
              </Button>
            );
          }}
        />
        <DialogContent className={"flex w-full flex-col"}>
          <DialogHeader>
            <DialogTitle className={"text-center"}>
              {transaction.description}
            </DialogTitle>
          </DialogHeader>

          <div className="flex gap-y-1 w-full flex-col items-start justify-center text-center">
            <span className="">
              Tipo de operação:{" "}
              {transaction.operation === "expense" ? "Despesa" : "Receita"}
            </span>
            <span className="">
              Valor da operação:{" "}
              {transaction.amount.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="">
              Categoria: {capitalizeFirstLetter(transaction.category)}
            </span>
            <span className="">
              Data:{" "}
              {transaction.date.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>
            <span className="">
              Custo fixo: {transaction.fixed ? "Sim" : "Não"}
            </span>

            <div className="flex w-full items-center justify-end px-4">
              <DeleteTransaction transaction={transaction} />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default EditTransaction;
