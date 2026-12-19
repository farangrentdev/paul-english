-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN "homework" TEXT;

-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN "meetingUrl" TEXT;

-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN "aboutPhotoUrl" TEXT;

-- AlterTable
ALTER TABLE "TeamMember" ADD COLUMN "meetingUrl" TEXT;

-- CreateIndex
CREATE INDEX "Lesson_userId_date_idx" ON "Lesson"("userId", "date");

-- CreateIndex
CREATE INDEX "Payment_userId_status_idx" ON "Payment"("userId", "status");
