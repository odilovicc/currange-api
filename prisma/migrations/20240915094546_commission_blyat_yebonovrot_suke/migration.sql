/*
  Warnings:

  - You are about to drop the column `comission_amount` on the `orders` table. All the data in the column will be lost.
  - You are about to drop the column `comission_id` on the `orders` table. All the data in the column will be lost.
  - You are about to drop the `comission` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_comission_id_fkey";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "comission_amount",
DROP COLUMN "comission_id",
ADD COLUMN     "commission_amount" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "commission_id" INTEGER;

-- DropTable
DROP TABLE "comission";

-- CreateTable
CREATE TABLE "commission" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT DEFAULT 0,
    "user_id" INTEGER NOT NULL,
    "commission_from" DECIMAL(20,6) DEFAULT 0,
    "commission_to" DECIMAL(20,6) DEFAULT 0,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commission_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "commission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
