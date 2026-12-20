ALTER TABLE "transactions"
ADD COLUMN "external_id" text;

--> statement-breakpoint

UPDATE "transactions"
SET "external_id" = 'legacy_' || "id"
WHERE "external_id" IS NULL;

--> statement-breakpoint

ALTER TABLE "transactions"
ALTER COLUMN "external_id" SET NOT NULL;

--> statement-breakpoint

CREATE UNIQUE INDEX "transaction_owner_external_id_unique"
ON "transactions" ("owner_id", "external_id");