-- AlterTable
ALTER TABLE "public"."contacts" ADD COLUMN     "draftBody" TEXT,
ADD COLUMN     "draftError" TEXT,
ADD COLUMN     "draftGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "draftStatus" TEXT DEFAULT 'Not Generated',
ADD COLUMN     "draftSubject" TEXT;
