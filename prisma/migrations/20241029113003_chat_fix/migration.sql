/*
  Warnings:

  - You are about to drop the column `file_id` on the `deals_chat` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "deals_chat" DROP CONSTRAINT "deals_chat_file_id_fkey";

-- AlterTable
ALTER TABLE "deals_chat" DROP COLUMN "file_id",
ADD COLUMN     "file_url" VARCHAR(500);
