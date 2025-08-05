-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "country_id" INTEGER;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "first_name" DROP NOT NULL,
ALTER COLUMN "last_name" DROP NOT NULL;

-- CreateTable
CREATE TABLE "posts" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT,
    "status" SMALLINT,
    "language" SMALLINT,
    "order_number" INTEGER,
    "image" VARCHAR(500),
    "title" VARCHAR(500),
    "description" VARCHAR(500),
    "url" VARCHAR(500),
    "text" JSONB,
    "params" JSONB,
    "publicDate" TIMESTAMP(3),
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "posts_url_key" ON "posts"("url");

-- CreateIndex
CREATE INDEX "posts_type_idx" ON "posts" USING HASH ("type");

-- CreateIndex
CREATE INDEX "posts_status_idx" ON "posts" USING HASH ("status");

-- CreateIndex
CREATE INDEX "posts_url_idx" ON "posts" USING HASH ("url");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
