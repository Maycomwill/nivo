import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import type { TransactionProps } from "@/lib/types";
import useTransaction from "@/hooks/useTransaction";
import { sleep } from "@/functions/sleep";

function DeleteTransaction({ transaction }: { transaction: TransactionProps }) {
  const [open, setOpen] = useState(false);
  const { deleteOneTransaction } = useTransaction();
  function handleOpenDialog() {
    setOpen((prev) => !prev);
  }

  async function handleDelete(id: string) {
    deleteOneTransaction(id);
    await sleep(2000);
    setOpen((prev) => !prev);
    return;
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

                variant="outline"
              >
                Deletar
              </Button>
            );
          }}
        />
        <DialogPortal>
          <DialogContent className={"flex w-full flex-col"}>
            <DialogHeader>
              <DialogTitle className={"text-center"}>
                Deletar transação
              </DialogTitle>
            </DialogHeader>

            <div className="flex w-full items-center justify-between px-4">
              <Button
                onClick={() => handleDelete(transaction.id)}
                variant={"default"}
              >
                Confirmar
              </Button>
              <Button onClick={() => setOpen(false)} variant={"destructive"}>
                Cancelar
              </Button>
            </div>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </>
  );
}

export default DeleteTransaction;
