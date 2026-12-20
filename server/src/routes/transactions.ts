import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  categoriesEnum,
  operationEnum,
  transactionTable,
  usersTable,
} from "../db/schema";
import { db } from "..";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

export default async function TransactionsRoutes(app: FastifyInstance) {
  const zodEnumOperation = z.enum(operationEnum.enumValues);
  const zodEnumCategories = z.enum(categoriesEnum.enumValues);
  const createSchema = z.object({
    description: z.string(),
    amount: z.number(),
    category: zodEnumCategories,
    owner_id: z.uuid(),
    operation: zodEnumOperation,
    date: z.coerce.date(),
    fixed: z.boolean().default(false),
  });
  const deleteSchema = z.object({
    transaction_id: z.cuid2(),
  });
  const putSchema = z.object({
    id: z.cuid2(),
    description: z.string(),
    amount: z.number(),
    category: zodEnumCategories,
    owner_id: z.uuid(),
    operation: zodEnumOperation,
    date: z.coerce.date(),
    fixed: z.boolean().default(false),
  });
  const getSchema = z.object({
    id: z.uuid(),
  });

  const getMonthSchema = z.object({
    month: z.number(),
    year: z.number(),
    id: z.uuid(),
  });

  const getOneSchema = z.object({
    transaction_id: z.cuid2(),
  });

  const importTransactionsSchema = z.object({
    transactions: z.array(
      z.object({
        external_id: z.string().optional(),
        description: z.string(),
        amount: z.number(),
        category: zodEnumCategories,
        owner_id: z.uuid(),
        operation: zodEnumOperation,
        date: z.coerce.date(),
        fixed: z.boolean(),
      }),
    ),
  });

  const externalIdSchema = z.string().refine(
    (value) => {
      if (value.startsWith("legacy_")) {
        const legacyId = value.slice("legacy_".length);

        return legacyId.length > 0;
      }

      return z.cuid2().safeParse(value).success;
    },
    {
      message: "Invalid external_id",
    },
  );

  app.post(
    "/create",
    {
      schema: {
        tags: ["transaction"],
        description: "Rota de criação de uma transação",
        body: createSchema,
        response: {
          201: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
            data: z
              .array(
                z.object({
                  field: z.string(),
                  message: z.string(),
                }),
              )
              .nullable(),
          }),
          500: z.object({
            message: z.string(),
            data: z
              .object({
                field: z.string(),
                message: z.string(),
              })
              .nullable(),
          }),
        },
      },
    },
    async (req, res) => {
      type NewTansaction = typeof transactionTable.$inferInsert;
      try {
        console.log("pré parse: ", req.body);
        const result = createSchema.safeParse(req.body);
        console.log("pós parse: ", result);

        if (!result.success) {
          return res.status(400).send({
            message: "Dados inválidos",
            data: result.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          });
        }
        console.log(result.data);

        const {
          amount,
          category,
          date,
          description,
          fixed,
          operation,
          owner_id,
        } = result.data;

        const new_transaction: NewTansaction = {
          amount,
          category,
          date,
          description,
          fixed,
          operation,
          owner_id,
        };

        const create_new_transaction = async (transaction: NewTansaction) => {
          return db
            .insert(transactionTable)
            .values(transaction)
            .onConflictDoNothing({
              target: [transactionTable.owner_id, transactionTable.external_id],
            })
            .returning({ transaction_in: transactionTable.id });
        };

        await create_new_transaction(new_transaction);

        return res.status(201).send({
          message: "Transação cadastrada",
        });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  app.post(
    "/import",
    {
      schema: {
        tags: ["transaction"],
        description: "Importação de transações em lote",
        body: importTransactionsSchema,
        response: {
          201: z.object({
            message: z.string(),
            imported: z.number(),
          }),
          400: z.object({
            message: z.string(),
            data: z
              .array(
                z.object({
                  field: z.string(),
                  message: z.string(),
                }),
              )
              .nullable(),
          }),
          500: z.object({
            message: z.string(),
            data: z
              .object({
                field: z.string(),
                message: z.string(),
              })
              .nullable(),
          }),
        },
      },
    },
    async (req, res) => {
      console.log("Importação de transações em lote iniciada");
      try {
        const result = importTransactionsSchema.safeParse(req.body);
        console.log("Parse", result);
        if (!result.success) {
          return res.status(400).send({
            message: "Dados inválidos",
            data: result.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          });
        }

        const { transactions } = result.data;

        const new_transactions = transactions.map(
          (transaction) => (
            console.log(transaction.external_id),
            {
              amount: transaction.amount,
              category: transaction.category,
              date: transaction.date,
              description: transaction.description,
              fixed: transaction.fixed,
              operation: transaction.operation,
              owner_id: transaction.owner_id,
              external_id: transaction.external_id || createId(),
            }
          ),
        );

        const importedTransactions = await db
          .insert(transactionTable)
          .values(new_transactions)
          .onConflictDoNothing({
            target: [transactionTable.owner_id, transactionTable.external_id],
          })
          .returning({
            external_id: transactionTable.external_id,
          });

        return res.status(201).send({
          message:
            importedTransactions.length !== 0
              ? `${importedTransactions.length} transações importadas com sucesso`
              : "Transações duplicadas não foram importadas.",
          imported: importedTransactions.length,
        });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  app.delete(
    "/",
    {
      schema: {
        tags: ["transaction"],
        description: "Rota de deletar uma transação",
        body: deleteSchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
            data: z
              .object({
                field: z.string(),
                message: z.string(),
              })
              .nullable(),
          }),
          500: z.object({
            message: z.string(),
            data: z
              .object({
                field: z.string(),
                message: z.string(),
              })
              .nullable(),
          }),
        },
      },
    },
    async (req, res) => {
      try {
        const result = deleteSchema.safeParse(req.body);

        if (!result.success) {
          return res.status(400).send({
            message: "Dados inválidos",
            data: result.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          });
        }

        const { transaction_id } = result.data;

        await db
          .delete(transactionTable)
          .where(eq(transactionTable.id, transaction_id));

        return res.status(200).send({
          message: "Transação deletada",
        });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  app.get(
    "/",
    {
      schema: {
        tags: ["transaction"],
        description: "Rota de buscar todas as transações do usuário",
        querystring: z.object({
          id: z.uuid(),
        }),
        response: {
          200: z.object({
            message: z.string(),
            data: z.array(
              z.object({
                id: z.cuid2(),
                amount: z.number(),
                category: zodEnumCategories,
                owner_id: z.uuid(),
                description: z.string(),
                date: z.date(),
                operation: zodEnumOperation,
                fixed: z.boolean(),
              }),
            ),
          }),
          400: z.object({
            message: z.string(),
            data: z.null(),
          }),
          500: z.object({
            message: z.string(),
            data: z.null(),
          }),
        },
      },
    },
    async (req, res) => {
      const { id } = getSchema.parse(req.query);
      if (id === null || id === undefined) {
        return res.status(400).send({
          message: "Id inválido",
          data: null,
        });
      }
      try {
        const db_user = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, id))
          .limit(1);

        if (!db_user[0]) {
          return res.status(400).send({
            message: "Id inválido",
            data: null,
          });
        }
        const transactions = await db
          .select()
          .from(transactionTable)
          .where(eq(transactionTable.owner_id, db_user[0].id))
          .orderBy(asc(transactionTable.date));

        return res.status(200).send({
          message:
            transactions.length === 0
              ? "Nenhuma transação cadastrada"
              : "Transações encontradas",
          data: transactions,
        });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  app.get(
    "/month",
    {
      schema: {
        tags: ["transaction"],
        description: "Rota de buscar todas as transações do usuário",
        querystring: z.object({
          id: z.uuid(),
          month: z.coerce.number().int().min(1).max(12),
          year: z.coerce.number().int().min(2000).max(2100),
        }),
        response: {
          200: z.object({
            message: z.string(),
            data: z.array(
              z.object({
                id: z.cuid2(),
                amount: z.number(),
                category: zodEnumCategories,
                owner_id: z.uuid(),
                description: z.string(),
                date: z.date(),
                operation: zodEnumOperation,
                fixed: z.boolean(),
                external_id: externalIdSchema,
              }),
            ),
          }),
          400: z.object({
            message: z.string(),
            data: z.null(),
          }),
          500: z.object({
            message: z.string(),
            data: z.null(),
          }),
        },
      },
    },
    async (req, res) => {
      const { id, month, year } = getMonthSchema.parse(req.query);
      if (id === null || id === undefined) {
        return res.status(400).send({
          message: "Id inválido",
          data: null,
        });
      }

      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 1);
      try {
        const db_user = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, id))
          .limit(1);

        if (!db_user[0]) {
          return res.status(400).send({
            message: "Id inválido",
            data: null,
          });
        }
        const transactions = await db
          .select()
          .from(transactionTable)
          .where(
            and(
              eq(transactionTable.owner_id, id),
              gte(transactionTable.date, startDate),
              lt(transactionTable.date, endDate),
            ),
          )
          .orderBy(asc(transactionTable.date));

        // console.log(transactions);

        const invalidTransactions = transactions.filter(
          (transaction) =>
            !externalIdSchema.safeParse(transaction.external_id).success,
        );

        if (invalidTransactions.length > 0) {
          console.log("Transações com external_id inválido:");

          console.log(
            invalidTransactions.map((transaction) => ({
              id: transaction.id,
              external_id: transaction.external_id,
            })),
          );
        }

        return res.status(200).send({
          message:
            transactions.length === 0
              ? "Nenhuma transação cadastrada"
              : "Transações encontradas",
          data: transactions,
        });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  app.get(
    "/unique_transaction",
    {
      schema: {
        tags: ["transaction"],
        description: "Rota de buscar uma transação",
        querystring: z.object({
          transaction_id: z.cuid2(),
        }),
        response: {
          200: z.object({
            message: z.string(),
            data: z.array(
              z.object({
                id: z.cuid2(),
                amount: z.number(),
                category: z.string(),
                owner_id: z.uuid(),
                description: z.string(),
                date: z.date(),
                operation: zodEnumOperation,
                fixed: z.boolean(),
                external_id: externalIdSchema,
              }),
            ),
          }),
          400: z.object({
            message: z.string(),
            data: z.null(),
          }),
          500: z.object({
            message: z.string(),
            data: z.null(),
          }),
        },
      },
    },
    async (req, res) => {
      const { transaction_id } = getOneSchema.parse(req.query);
      console.log(transaction_id);
      if (transaction_id === null || transaction_id === undefined) {
        return res.status(400).send({
          message: "Transaction Id inválido",
          data: null,
        });
      }
      try {
        const transaction = await db
          .select()
          .from(transactionTable)
          .where(eq(transactionTable.id, transaction_id));
        if (!transaction[0]) {
          return res.status(400).send({
            message: "Transação não encontrada",
            data: null,
          });
        }

        return res
          .status(200)
          .send({ message: "Transação encontrada", data: transaction });
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof Error) {
          return res.status(500).send({
            message: error.message,
            data: null,
          });
        }
        req.log.error(error);

        return res.status(500).send({
          message: "Erro interno do servidor",
          data: null,
        });
      }
    },
  );

  // app.put("/", {}, async (req, res) => {
  //   try {
  //     const result = putSchema.safeParse(req.body);

  //     if (!result.success) {
  //       return res.status(400).send({
  //         message: "Dados inválidos",
  //         data: result.error.issues.map((issue) => ({
  //           field: issue.path.join("."),
  //           message: issue.message,
  //         })),
  //       });
  //     }
  //   } catch (error) {
  //     if (error instanceof z.ZodError || error instanceof Error) {
  //       return res.status(500).send({
  //         message: error.message,
  //         data: null,
  //       });
  //     }
  //     req.log.error(error);

  //     return res.status(500).send({
  //       message: "Erro interno do servidor",
  //       data: null,
  //     });
  //   }
  // });
}
