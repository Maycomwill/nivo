import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { UploadIcon } from "lucide-react";
import useTransaction from "@/hooks/useTransaction";
import { parseCSV } from "@/lib/utils";

function ImportCSV() {
  const { importTransactions } = useTransaction();

  const [open, setOpen] = useState(false);
  function handleOpenDialog() {
    setOpen((prev) => !prev);
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      // 1. Lê o arquivo
      const csv = await file.text();

      // 2. Interpreta o CSV
      const transactions = parseCSV(csv);

      // 3. Envia as transações ao back-end
      const response = await importTransactions(transactions);
      handleOpenDialog();
      console.log(response);
    } catch (error) {
      handleOpenDialog();
      console.error("Erro na importação:", error);
    }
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
                <UploadIcon className="size-6" />
              </Button>
            );
          }}
        />
        <DialogContent className={"flex w-full flex-col"}>
          <DialogHeader>
            <DialogTitle className={"text-center"}>Importar dados</DialogTitle>
          </DialogHeader>

          <div className="flex min-h-24 w-full flex-col items-center justify-center text-center">
            <span className="flex flex-1">
              Escolha um arquivo (.CSV) para importar suas transições?
            </span>
            <div className="flex w-full items-center justify-center py-4">
              <input
                className="file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 bg-background focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border-0 file:mr-4 file:px-4 file:py-2 file:text-sm file:font-semibold *:file:rounded-full focus-visible:ring-[3px]"
                name="csv_file"
                id="csv_file"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
              />
            </div>
            <div className="flex w-full items-center justify-end px-4">
              <Button onClick={() => setOpen(false)} variant={"destructive"}>
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ImportCSV;
