-- CreateTable
CREATE TABLE "company_accounts" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT DEFAULT 0,
    "company_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "bank_id" INTEGER,
    "title" VARCHAR(100),
    "branch" VARCHAR(100),
    "code" VARCHAR(10),
    "account" VARCHAR(30),
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "company_accounts_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "company_accounts" ADD CONSTRAINT "company_accounts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_accounts" ADD CONSTRAINT "company_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_accounts" ADD CONSTRAINT "company_accounts_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
