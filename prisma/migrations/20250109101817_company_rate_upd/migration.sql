/*
  Warnings:

  - You are about to drop the column `BaseRate1` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `BaseRate2` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `BaseRate3` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `ExcuteRate1` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `ExcuteRate2` on the `company_rates` table. All the data in the column will be lost.
  - You are about to drop the column `ExcuteRate3` on the `company_rates` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "company_rates" DROP COLUMN "BaseRate1",
DROP COLUMN "BaseRate2",
DROP COLUMN "BaseRate3",
DROP COLUMN "ExcuteRate1",
DROP COLUMN "ExcuteRate2",
DROP COLUMN "ExcuteRate3",
ADD COLUMN     "base_rate_1" SMALLINT DEFAULT 0,
ADD COLUMN     "base_rate_2" SMALLINT DEFAULT 0,
ADD COLUMN     "base_rate_3" SMALLINT DEFAULT 0,
ADD COLUMN     "excute_rate_1" SMALLINT DEFAULT 0,
ADD COLUMN     "excute_rate_2" SMALLINT DEFAULT 0,
ADD COLUMN     "excute_rate_3" SMALLINT DEFAULT 0;
