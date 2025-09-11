-- AlterTable
ALTER TABLE "public"."settings" ADD COLUMN     "emailDisplayName" TEXT,
ADD COLUMN     "followUp1Minutes" INTEGER DEFAULT 1440,
ADD COLUMN     "followUp2Minutes" INTEGER DEFAULT 4320;
