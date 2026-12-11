-- CreateTable
CREATE TABLE "AppearanceSettings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Abidjan',
    "mode" TEXT NOT NULL DEFAULT 'auto',
    "overrideTheme" TEXT,
    "overrideEventId" TEXT,
    "overrideUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppearanceSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppearanceEvent" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "theme" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "rule" JSONB NOT NULL,
    "timezone" TEXT,
    "messageFr" TEXT,
    "messageEn" TEXT,
    "options" JSONB,
    "media" JSONB,
    "intensity" TEXT NOT NULL DEFAULT 'normal',
    "scope" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppearanceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AppearanceEvent_slug_key" ON "AppearanceEvent"("slug");

-- CreateIndex
CREATE INDEX "AppearanceEvent_status_idx" ON "AppearanceEvent"("status");

-- Default settings and events (drafts: the public site does not change until
-- an event is activated in Admin → Apparence → Événements).
INSERT INTO "AppearanceSettings" ("id", "timezone", "mode", "updatedAt")
VALUES ('site', 'Africa/Abidjan', 'auto', NOW())
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "AppearanceEvent" ("id", "slug", "title", "status", "theme", "priority", "rule", "intensity", "createdAt", "updatedAt") VALUES
  ('appearance_christmas', 'noel', 'Noël', 'draft', 'christmas', 10, '{"kind":"annual","start":"12-15","end":"12-27"}', 'subtle', NOW(), NOW()),
  ('appearance_new_year', 'nouvel-an', 'Nouvel An', 'draft', 'new-year', 20, '{"kind":"annual","start":"12-31","end":"01-03"}', 'normal', NOW(), NOW()),
  ('appearance_easter', 'paques', 'Pâques', 'draft', 'easter', 10, '{"kind":"easter","startOffset":-2,"endOffset":2,"adjustments":{}}', 'subtle', NOW(), NOW())
ON CONFLICT ("slug") DO NOTHING;
