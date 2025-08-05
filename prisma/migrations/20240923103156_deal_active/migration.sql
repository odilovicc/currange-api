-- AlterTable
ALTER TABLE "company_balance" ADD COLUMN     "deal_id" INTEGER;

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
