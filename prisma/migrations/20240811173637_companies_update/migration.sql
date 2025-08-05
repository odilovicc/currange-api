/*
  Warnings:

  - You are about to drop the column `inn` on the `companies` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "companies" DROP COLUMN "inn",
ADD COLUMN     "tin" VARCHAR(15);
