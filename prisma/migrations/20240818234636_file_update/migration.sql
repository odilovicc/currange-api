-- AlterTable
ALTER TABLE "files" ADD COLUMN     "size" INTEGER,
ALTER COLUMN "extension" DROP NOT NULL;
