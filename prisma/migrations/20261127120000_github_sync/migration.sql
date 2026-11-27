-- CreateEnum
CREATE TYPE "ProjectContext" AS ENUM ('personal', 'professional', 'collaborative', 'open_source', 'associative', 'scout', 'academic', 'other');

-- CreateEnum
CREATE TYPE "ProjectParticipation" AS ENUM ('solo', 'team', 'contribution');

-- CreateEnum
CREATE TYPE "ProjectOrigin" AS ENUM ('manual', 'github');

-- CreateEnum
CREATE TYPE "GitHubAuthType" AS ENUM ('app_user', 'personal_token');

-- CreateEnum
CREATE TYPE "GitHubAccountStatus" AS ENUM ('active', 'expired', 'revoked', 'error');

-- CreateEnum
CREATE TYPE "RepoAccessState" AS ENUM ('accessible', 'lost', 'deleted');

-- CreateEnum
CREATE TYPE "ContributionKind" AS ENUM ('owner', 'commit', 'pull_request_merged', 'pull_request_open', 'pull_request_closed', 'review', 'issue', 'access');

-- CreateEnum
CREATE TYPE "DiscoveryState" AS ENUM ('new', 'candidate', 'ignored', 'linked');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('running', 'success', 'partial', 'failed');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "contexts" "ProjectContext"[] DEFAULT ARRAY[]::"ProjectContext"[],
ADD COLUMN     "disclosureConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "heroRank" INTEGER,
ADD COLUMN     "organization" TEXT,
ADD COLUMN     "origin" "ProjectOrigin" NOT NULL DEFAULT 'manual',
ADD COLUMN     "participation" "ProjectParticipation",
ADD COLUMN     "pendingRevision" JSONB,
ADD COLUMN     "pendingRevisionAt" TIMESTAMP(3),
ADD COLUMN     "periodEnd" TIMESTAMP(3),
ADD COLUMN     "periodStart" TIMESTAMP(3),
ADD COLUMN     "previousRevision" JSONB,
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "reviewReason" TEXT,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "showOrganization" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showScreenshots" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "ProjectImage" ADD COLUMN     "caption" TEXT,
ADD COLUMN     "device" TEXT,
ADD COLUMN     "height" INTEGER,
ADD COLUMN     "private" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "width" INTEGER;

-- CreateTable
CREATE TABLE "GitHubAccount" (
    "id" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT,
    "avatarUrl" TEXT,
    "authType" "GitHubAuthType" NOT NULL,
    "status" "GitHubAccountStatus" NOT NULL DEFAULT 'active',
    "accessTokenEnc" TEXT,
    "refreshTokenEnc" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "refreshExpiresAt" TIMESTAMP(3),
    "permissions" JSONB,
    "organizations" JSONB,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "lastSyncAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitHubAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GitHubRepository" (
    "id" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "nodeId" TEXT,
    "name" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "ownerLogin" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "ownerGithubId" TEXT,
    "description" TEXT,
    "homepage" TEXT,
    "htmlUrl" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL,
    "isFork" BOOLEAN NOT NULL DEFAULT false,
    "parentFullName" TEXT,
    "parentGithubId" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "defaultBranch" TEXT,
    "primaryLanguage" TEXT,
    "languages" JSONB,
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "license" TEXT,
    "ghCreatedAt" TIMESTAMP(3),
    "ghUpdatedAt" TIMESTAMP(3),
    "ghPushedAt" TIMESTAMP(3),
    "readmeExcerpt" TEXT,
    "readmeFeatures" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "readmeLanguage" TEXT,
    "detectedStack" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "stackLayers" JSONB,
    "contributorsCount" INTEGER,
    "forkAheadBy" INTEGER,
    "previousNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "accessState" "RepoAccessState" NOT NULL DEFAULT 'accessible',
    "needsEnrich" BOOLEAN NOT NULL DEFAULT true,
    "enrichedAt" TIMESTAMP(3),
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "etags" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitHubRepository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GitHubContribution" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "kind" "ContributionKind" NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "firstAt" TIMESTAMP(3),
    "lastAt" TIMESTAMP(3),
    "evidence" JSONB,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GitHubContribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectDiscovery" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "state" "DiscoveryState" NOT NULL DEFAULT 'new',
    "qualification" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "reasons" JSONB NOT NULL,
    "forkKind" TEXT,
    "suggestedProjectId" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "ignoredAt" TIMESTAMP(3),
    "ignoreReason" TEXT,
    "changes" JSONB,
    "dismissedFields" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectDiscovery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectRepository" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'other',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "linkedBy" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectRepository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncRun" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "trigger" TEXT NOT NULL,
    "status" "SyncStatus" NOT NULL DEFAULT 'running',
    "phase" TEXT NOT NULL DEFAULT 'identity',
    "cursor" JSONB,
    "counters" JSONB,
    "errors" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "SyncRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GitHubSyncState" (
    "id" TEXT NOT NULL,
    "autoSync" BOOLEAN NOT NULL DEFAULT true,
    "includeForks" BOOLEAN NOT NULL DEFAULT false,
    "lockedUntil" TIMESTAMP(3),
    "lockOwner" TEXT,
    "lastSuccessAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitHubSyncState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookDelivery" (
    "id" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "action" TEXT,
    "status" TEXT NOT NULL DEFAULT 'received',
    "error" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "WebhookDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GitHubAccount_githubId_key" ON "GitHubAccount"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "GitHubRepository_githubId_key" ON "GitHubRepository"("githubId");

-- CreateIndex
CREATE INDEX "GitHubRepository_ownerLogin_idx" ON "GitHubRepository"("ownerLogin");

-- CreateIndex
CREATE INDEX "GitHubRepository_fullName_idx" ON "GitHubRepository"("fullName");

-- CreateIndex
CREATE INDEX "GitHubContribution_repositoryId_idx" ON "GitHubContribution"("repositoryId");

-- CreateIndex
CREATE UNIQUE INDEX "GitHubContribution_accountId_repositoryId_kind_key" ON "GitHubContribution"("accountId", "repositoryId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectDiscovery_repositoryId_key" ON "ProjectDiscovery"("repositoryId");

-- CreateIndex
CREATE INDEX "ProjectDiscovery_state_idx" ON "ProjectDiscovery"("state");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRepository_repositoryId_key" ON "ProjectRepository"("repositoryId");

-- CreateIndex
CREATE INDEX "ProjectRepository_projectId_idx" ON "ProjectRepository"("projectId");

-- CreateIndex
CREATE INDEX "SyncRun_startedAt_idx" ON "SyncRun"("startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookDelivery_deliveryId_key" ON "WebhookDelivery"("deliveryId");

-- CreateIndex
CREATE INDEX "Project_status_order_idx" ON "Project"("status", "order");

-- CreateIndex
CREATE INDEX "Project_heroRank_idx" ON "Project"("heroRank");

-- CreateIndex
CREATE INDEX "ProjectImage_projectId_order_idx" ON "ProjectImage"("projectId", "order");

-- AddForeignKey
ALTER TABLE "GitHubContribution" ADD CONSTRAINT "GitHubContribution_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "GitHubAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GitHubContribution" ADD CONSTRAINT "GitHubContribution_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "GitHubRepository"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectDiscovery" ADD CONSTRAINT "ProjectDiscovery_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "GitHubRepository"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectDiscovery" ADD CONSTRAINT "ProjectDiscovery_suggestedProjectId_fkey" FOREIGN KEY ("suggestedProjectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRepository" ADD CONSTRAINT "ProjectRepository_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRepository" ADD CONSTRAINT "ProjectRepository_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "GitHubRepository"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncRun" ADD CONSTRAINT "SyncRun_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "GitHubAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Backfill (non destructive): keeps the public site strictly identical.
-- ---------------------------------------------------------------------------

-- Hero: the slugs formerly hard-coded in lib/projects.js (HERO_SHOWCASE), in the same order.
UPDATE "Project" SET "heroRank" = 1 WHERE "slug" = 'intranet' AND "featured" = true;
UPDATE "Project" SET "heroRank" = 2 WHERE "slug" = 'scout-ascci' AND "featured" = true;
UPDATE "Project" SET "heroRank" = 3 WHERE "slug" = 'vedem-ticket' AND "featured" = true;

-- Projects already online were presented by their owner: their publication counts
-- as the disclosure confirmation, and their publication date is their last update.
UPDATE "Project" SET "publishedAt" = "updatedAt", "disclosureConfirmedAt" = "updatedAt" WHERE "status" = 'published';

-- Sync settings singleton.
INSERT INTO "GitHubSyncState" ("id", "autoSync", "includeForks", "updatedAt") VALUES ('github', true, false, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
