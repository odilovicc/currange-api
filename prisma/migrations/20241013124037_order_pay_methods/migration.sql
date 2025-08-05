-- AlterTable
ALTER TABLE "banks" ADD COLUMN     "country_id" INTEGER;

-- CreateTable
CREATE TABLE "orders_pay_methods" (
    "orders_id" INTEGER NOT NULL,
    "bank_id" INTEGER NOT NULL,
    "country_id" INTEGER,

    CONSTRAINT "orders_pay_methods_pkey" PRIMARY KEY ("orders_id","bank_id")
);

-- AddForeignKey
ALTER TABLE "orders_pay_methods" ADD CONSTRAINT "orders_pay_methods_orders_id_fkey" FOREIGN KEY ("orders_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders_pay_methods" ADD CONSTRAINT "orders_pay_methods_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders_pay_methods" ADD CONSTRAINT "orders_pay_methods_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banks" ADD CONSTRAINT "banks_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
