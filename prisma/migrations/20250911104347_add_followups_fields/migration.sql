-- AlterTable
ALTER TABLE "public"."contacts" ADD COLUMN     "followUp1SentAt" TIMESTAMP(3),
ADD COLUMN     "followUp2SentAt" TIMESTAMP(3),
ADD COLUMN     "followUpCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "followUpsCompleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastEmailMessageId" TEXT,
ADD COLUMN     "lastEmailThreadId" TEXT,
ADD COLUMN     "lastFollowUpError" TEXT,
ADD COLUMN     "nextFollowUpAt" TIMESTAMP(3),
ADD COLUMN     "originalSentAt" TIMESTAMP(3),
ADD COLUMN     "replyDetectedAt" TIMESTAMP(3),
ADD COLUMN     "stopFollowUpsManually" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "public"."settings" ADD COLUMN     "businessEndHour" INTEGER DEFAULT 17,
ADD COLUMN     "businessStartHour" INTEGER DEFAULT 9,
ADD COLUMN     "businessTimezone" TEXT DEFAULT 'America/Los_Angeles',
ADD COLUMN     "followUpsEnabled" BOOLEAN NOT NULL DEFAULT true;
