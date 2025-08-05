-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "confirm_buyer" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "confirm_seller" BOOLEAN NOT NULL DEFAULT false;
