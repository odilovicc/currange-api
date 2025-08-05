-- AlterTable
ALTER TABLE "company_balance" ADD COLUMN     "account_id" INTEGER;

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "company_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
