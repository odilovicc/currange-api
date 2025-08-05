-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "documents" JSONB,
ADD COLUMN     "hash" VARCHAR(200);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "company_id" INTEGER;

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT NOT NULL,
    "company_id" INTEGER,
    "user_id" INTEGER,
    "currency_from_id" INTEGER NOT NULL,
    "currency_to_id" INTEGER NOT NULL,
    "amount" DECIMAL(15,4),
    "amountMax" DECIMAL(15,4),
    "amountMin" DECIMAL(15,4),
    "deal_terms_text" TEXT,
    "auto_reply_text" TEXT,
    "pay_due_date" TIMESTAMP(3),
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "currencies" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL DEFAULT 1,
    "country_id" INTEGER,
    "code" VARCHAR(5) NOT NULL,
    "codeNumber" VARCHAR(5) NOT NULL,
    "title" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_currency_from_id_fkey" FOREIGN KEY ("currency_from_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_currency_to_id_fkey" FOREIGN KEY ("currency_to_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "currencies" ADD CONSTRAINT "currencies_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
