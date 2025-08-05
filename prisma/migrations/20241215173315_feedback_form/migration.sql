-- CreateTable
CREATE TABLE "feedback_form" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT,
    "email" VARCHAR(50),
    "fio" VARCHAR(500),
    "text" TEXT,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_form_pkey" PRIMARY KEY ("id")
);
