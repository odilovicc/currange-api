-- AlterTable
ALTER TABLE "company_accounts" ADD COLUMN     "iban" VARCHAR(40),
ADD COLUMN     "swift" VARCHAR(40),
ALTER COLUMN "account" SET DATA TYPE VARCHAR(40);
