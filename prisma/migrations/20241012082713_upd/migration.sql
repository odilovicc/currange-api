-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "is_private" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "buyer_private_off" BOOLEAN DEFAULT false,
ADD COLUMN     "seller_private_off" BOOLEAN DEFAULT false;
