-- AlterTable
ALTER TABLE "company_balance" ADD COLUMN     "documentUrl" VARCHAR(500),
ADD COLUMN     "moderator_id" INTEGER,
ADD COLUMN     "user_id" INTEGER;

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
