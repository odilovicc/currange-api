-- CreateTable
CREATE TABLE "company_rates" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT DEFAULT 0,
    "company_id" INTEGER NOT NULL,
    "deal_id" INTEGER,
    "order_id" INTEGER,
    "BaseRate1" SMALLINT DEFAULT 0,
    "BaseRate2" SMALLINT DEFAULT 0,
    "BaseRate3" SMALLINT DEFAULT 0,
    "ExcuteRate1" SMALLINT DEFAULT 0,
    "ExcuteRate2" SMALLINT DEFAULT 0,
    "ExcuteRate3" SMALLINT DEFAULT 0,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "company_rates_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "company_rates" ADD CONSTRAINT "company_rates_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_rates" ADD CONSTRAINT "company_rates_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_rates" ADD CONSTRAINT "company_rates_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
