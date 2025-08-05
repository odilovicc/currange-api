/*
  Warnings:

  - You are about to drop the column `excute_rate_1` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `excute_rate_2` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `excute_rate_3` on the `company_rates` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "company_rates" DROP COLUMN "excute_rate_1",
DROP COLUMN "excute_rate_2",
DROP COLUMN "excute_rate_3",
ADD COLUMN     "executed_rate_1" SMALLINT DEFAULT 0,
ADD COLUMN     "executed_rate_2" SMALLINT DEFAULT 0,
ADD COLUMN     "executed_rate_3" SMALLINT DEFAULT 0;
