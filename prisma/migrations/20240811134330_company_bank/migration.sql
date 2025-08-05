-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "bank_account" VARCHAR(30),
ADD COLUMN     "bank_branch" VARCHAR(100),
ADD COLUMN     "bank_code" VARCHAR(10),
ADD COLUMN     "bank_id" INTEGER,
ADD COLUMN     "business_form" SMALLINT DEFAULT 1,
ADD COLUMN     "director_name" VARCHAR(100),
ADD COLUMN     "inn" VARCHAR(15),
ADD COLUMN     "oked" VARCHAR(10);

-- CreateTable
CREATE TABLE "banks" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL DEFAULT 1,
    "code" VARCHAR(10) NOT NULL,
    "inn" VARCHAR(15) NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "title_uz" VARCHAR(500),
    "address" VARCHAR(500),
    "location" VARCHAR(100),
    "created_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "banks_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
