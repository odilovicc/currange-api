-- AlterTable
ALTER TABLE "commission" ADD COLUMN     "company_id" INTEGER;

-- AddForeignKey
ALTER TABLE "commission" ADD CONSTRAINT "commission_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
