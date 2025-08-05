-- AlterTable
ALTER TABLE "deals_chat" ADD COLUMN     "appeal_id" INTEGER;

-- CreateTable
CREATE TABLE "deals_appeals" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL,
    "deal_id" INTEGER,
    "company_id" INTEGER,
    "user_id" INTEGER,
    "text" TEXT,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "deals_appeals_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "deals_chat" ADD CONSTRAINT "deals_chat_appeal_id_fkey" FOREIGN KEY ("appeal_id") REFERENCES "deals_appeals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals_appeals" ADD CONSTRAINT "deals_appeals_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals_appeals" ADD CONSTRAINT "deals_appeals_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals_appeals" ADD CONSTRAINT "deals_appeals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
