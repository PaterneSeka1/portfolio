-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "fingerprint" TEXT;

-- AlterTable
ALTER TABLE "GitHubSyncState" ADD COLUMN     "lockGeneration" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "pendingImages" JSONB;

-- AlterTable
ALTER TABLE "ProjectImage" ADD COLUMN     "isLive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "SyncRun" ADD COLUMN     "cancelRequestedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "WebhookDelivery" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "leaseUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "RateLimitBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "ContactMessage_fingerprint_createdAt_idx" ON "ContactMessage"("fingerprint", "createdAt");
