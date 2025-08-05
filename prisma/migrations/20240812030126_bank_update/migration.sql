/*
  Warnings:

  - You are about to drop the column `inn` on the `banks` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "banks" DROP COLUMN "inn",
ADD COLUMN     "tin" VARCHAR(15);
