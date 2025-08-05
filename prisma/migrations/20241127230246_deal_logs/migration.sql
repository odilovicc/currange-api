-- CreateTable
CREATE TABLE "deals_logs" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT NOT NULL,
    "deal_id" INTEGER,
    "company_id" INTEGER,
    "user_id" INTEGER,
    "text" TEXT,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "deals_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "deals_logs" ADD CONSTRAINT "deals_logs_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals_logs" ADD CONSTRAINT "deals_logs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals_logs" ADD CONSTRAINT "deals_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
