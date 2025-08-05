-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "confirm_code" VARCHAR(10),
ADD COLUMN     "confirm_hash" VARCHAR(100);
