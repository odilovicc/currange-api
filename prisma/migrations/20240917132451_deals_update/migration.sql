-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "commission_amount" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "commission_id" INTEGER;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "commission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
