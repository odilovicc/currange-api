-- AlterTable
ALTER TABLE "deals" ALTER COLUMN "rate" SET DATA TYPE DECIMAL(20,6),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,6);

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "comission_amount" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "comission_id" INTEGER,
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,6),
ALTER COLUMN "amountMax" SET DATA TYPE DECIMAL(20,6),
ALTER COLUMN "amountMin" SET DATA TYPE DECIMAL(20,6),
ALTER COLUMN "rate" SET DATA TYPE DECIMAL(20,6);

-- CreateTable
CREATE TABLE "comission" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT DEFAULT 0,
    "user_id" INTEGER NOT NULL,
    "comission_from" DECIMAL(20,6) DEFAULT 0,
    "comission_to" DECIMAL(20,6) DEFAULT 0,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_balance" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT DEFAULT 0,
    "company_id" INTEGER NOT NULL,
    "amount" DECIMAL(20,6) NOT NULL,
    "currency_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "company_balance_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_comission_id_fkey" FOREIGN KEY ("comission_id") REFERENCES "comission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
