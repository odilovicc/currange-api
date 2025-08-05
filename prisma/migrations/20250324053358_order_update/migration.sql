-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "company_account_id" INTEGER;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_company_account_id_fkey" FOREIGN KEY ("company_account_id") REFERENCES "company_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
