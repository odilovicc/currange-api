-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "status" SMALLINT NOT NULL,
    "username" VARCHAR(20),
    "phone" VARCHAR(20),
    "email" VARCHAR(50),
    "first_name" VARCHAR(50) NOT NULL,
    "last_name" VARCHAR(50) NOT NULL,
    "middle_name" VARCHAR(50),
    "password" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users_session" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" SMALLINT NOT NULL,
    "token" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT DEFAULT 1,
    "status" SMALLINT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20),
    "email" VARCHAR(50),
    "address" VARCHAR(500),
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regions" (
    "id" SERIAL NOT NULL,
    "parent_id" SMALLINT,
    "type" INTEGER NOT NULL DEFAULT 1,
    "status" SMALLINT NOT NULL DEFAULT 1,
    "title" VARCHAR(100) NOT NULL,
    "title_ru" VARCHAR(100),
    "title_en" VARCHAR(100),
    "code_iso" VARCHAR(5),
    "code_iso_3" VARCHAR(5),
    "code_numeric" VARCHAR(5),
    "code_phone" VARCHAR(10),
    "position" SMALLINT DEFAULT 0,
    "created_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "regions_title_idx" ON "regions"("title");

-- CreateIndex
CREATE INDEX "regions_title_ru_idx" ON "regions"("title_ru");

-- CreateIndex
CREATE INDEX "regions_title_en_idx" ON "regions"("title_en");

-- CreateIndex
CREATE INDEX "regions_code_iso_idx" ON "regions" USING HASH ("code_iso");

-- AddForeignKey
ALTER TABLE "users_session" ADD CONSTRAINT "users_session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regions" ADD CONSTRAINT "regions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
