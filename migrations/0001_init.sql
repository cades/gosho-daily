-- CreateTable
CREATE TABLE "Gosho" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT,
    "title" TEXT NOT NULL,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "volume" INTEGER NOT NULL,
    "firstPage" INTEGER NOT NULL,
    "lastPage" INTEGER NOT NULL,
    "writtenText" TEXT NOT NULL,
    "writtenSortDate" TEXT,
    "writtenPrecision" TEXT NOT NULL,
    "writtenLeapMonth" BOOLEAN NOT NULL,
    "age" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "background" TEXT NOT NULL,
    "outline" JSONB NOT NULL,
    "terms" JSONB NOT NULL,
    "sutraQuotes" JSONB NOT NULL,
    "links" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "reviewedAt" TEXT,
    "writtenAtPlace" TEXT,
    "writtenAtSource" TEXT,
    "recipientPeople" JSONB NOT NULL DEFAULT '[]',
    "figures" JSONB,
    "figureChars" INTEGER,
    "retiredAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Place" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "lon" REAL NOT NULL,
    "lat" REAL NOT NULL,
    "scale" TEXT NOT NULL,
    "stays" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "Event" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "dateEnd" TEXT NOT NULL,
    "place" TEXT,
    "withDaishonin" BOOLEAN NOT NULL,
    "source" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Person" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "homes" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "EntityPage" (
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "headword" TEXT,
    "line" TEXT NOT NULL DEFAULT '',
    "facts" TEXT NOT NULL DEFAULT '',
    "received" JSONB NOT NULL DEFAULT '[]',
    "mentioned" JSONB NOT NULL DEFAULT '[]',
    "related" JSONB NOT NULL DEFAULT '[]',
    "blocks" JSONB NOT NULL DEFAULT '[]',
    "underReview" BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY ("kind", "name")
);

-- CreateTable
CREATE TABLE "Paragraph" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "goshoId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "volume" INTEGER NOT NULL,
    "page" INTEGER NOT NULL,
    "pages" JSONB NOT NULL DEFAULT '[]',
    "classical" TEXT NOT NULL,
    "vernacular" TEXT NOT NULL,
    CONSTRAINT "Paragraph_goshoId_fkey" FOREIGN KEY ("goshoId") REFERENCES "Gosho" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reading" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "goshoId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "title" TEXT,
    "firstParagraphId" TEXT NOT NULL,
    "lastParagraphId" TEXT NOT NULL,
    "paragraphIds" JSONB NOT NULL DEFAULT '[]',
    "pageCount" INTEGER NOT NULL,
    "figureChars" INTEGER,
    "retiredAt" DATETIME,
    CONSTRAINT "Reading_goshoId_fkey" FOREIGN KEY ("goshoId") REFERENCES "Gosho" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DictionaryEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "headword" TEXT NOT NULL,
    "entryHeadword" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "url" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Route" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "retiredAt" DATETIME
);

-- CreateTable
CREATE TABLE "RouteItem" (
    "routeId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "readingId" TEXT NOT NULL,

    PRIMARY KEY ("routeId", "position"),
    CONSTRAINT "RouteItem_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RouteItem_readingId_fkey" FOREIGN KEY ("readingId") REFERENCES "Reading" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BadgeDefinition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "criteria" JSONB NOT NULL,
    "retiredAt" DATETIME
);

-- CreateTable
CREATE TABLE "ContentRelease" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "schemaVersion" INTEGER NOT NULL,
    "generatedAt" DATETIME NOT NULL,
    "importedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "allowUnapproved" BOOLEAN NOT NULL,
    "includeReview" BOOLEAN NOT NULL DEFAULT false,
    "counts" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "Subscriber" (
    "memberId" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "intervalDays" INTEGER NOT NULL DEFAULT 1,
    "sendMinute" INTEGER NOT NULL DEFAULT 420,
    "currentRouteId" TEXT,
    "readyAt" DATETIME,
    "lastSentAt" DATETIME,
    "onboardedAt" DATETIME,
    "lastVerifiedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ContactChannel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "displayName" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "disabledReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ChannelLinkToken" (
    "tokenHash" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME
);

-- CreateTable
CREATE TABLE "Delivery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "readingId" TEXT NOT NULL,
    "routeId" TEXT,
    "paragraphIds" JSONB NOT NULL DEFAULT '[]',
    "sentAt" DATETIME NOT NULL,
    "reminderBaseAt" DATETIME NOT NULL,
    "remindersSent" INTEGER NOT NULL DEFAULT 0,
    "lastReminderAt" DATETIME,
    "outcome" TEXT NOT NULL DEFAULT 'OPEN',
    "closedAt" DATETIME,
    CONSTRAINT "Delivery_readingId_fkey" FOREIGN KEY ("readingId") REFERENCES "Reading" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Completion" (
    "memberId" TEXT NOT NULL,
    "readingId" TEXT NOT NULL,
    "paragraphIds" JSONB NOT NULL DEFAULT '[]',
    "completedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("memberId", "readingId"),
    CONSTRAINT "Completion_readingId_fkey" FOREIGN KEY ("readingId") REFERENCES "Reading" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "readingId" TEXT NOT NULL,
    "paragraphId" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    CONSTRAINT "Note_readingId_fkey" FOREIGN KEY ("readingId") REFERENCES "Reading" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BadgeAward" (
    "memberId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "awardedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "announcedAt" DATETIME,
    "backfilled" BOOLEAN NOT NULL DEFAULT false,
    "backfillSeenAt" DATETIME,

    PRIMARY KEY ("memberId", "badgeId"),
    CONSTRAINT "BadgeAward_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "BadgeDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NotificationEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "NotificationDelivery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "channelType" TEXT NOT NULL,
    "channelAddress" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "providerMessageId" TEXT,
    "error" TEXT,
    "permanent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "NotificationDelivery_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NotificationEvent" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailyPractice" (
    "memberId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "gongyoAt" DATETIME,
    "goal" TEXT,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("memberId", "day")
);

-- CreateTable
CREATE TABLE "ExamQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "exam" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "passage" TEXT,
    "stem" TEXT NOT NULL,
    "options" JSONB NOT NULL DEFAULT '[]',
    "answerIndex" INTEGER,
    "answers" JSONB NOT NULL DEFAULT '[]'
);

-- CreateTable
CREATE TABLE "ExamQuestionReading" (
    "questionId" TEXT NOT NULL,
    "readingId" TEXT NOT NULL,

    PRIMARY KEY ("questionId", "readingId"),
    CONSTRAINT "ExamQuestionReading_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ExamQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamQuestionReading_readingId_fkey" FOREIGN KEY ("readingId") REFERENCES "Reading" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Lease" (
    "name" TEXT NOT NULL PRIMARY KEY,
    "holder" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Paragraph_goshoId_order_idx" ON "Paragraph"("goshoId", "order");

-- CreateIndex
CREATE INDEX "Reading_goshoId_seq_idx" ON "Reading"("goshoId", "seq");

-- CreateIndex
CREATE INDEX "DictionaryEntry_headword_idx" ON "DictionaryEntry"("headword");

-- CreateIndex
CREATE UNIQUE INDEX "ContactChannel_memberId_type_key" ON "ContactChannel"("memberId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "ContactChannel_type_address_key" ON "ContactChannel"("type", "address");

-- CreateIndex
CREATE INDEX "Delivery_memberId_outcome_idx" ON "Delivery"("memberId", "outcome");

-- CreateIndex
CREATE INDEX "Note_memberId_deletedAt_idx" ON "Note"("memberId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationEvent_dedupeKey_key" ON "NotificationEvent"("dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDelivery_eventId_channelType_key" ON "NotificationDelivery"("eventId", "channelType");

-- CreateIndex
CREATE INDEX "ExamQuestionReading_readingId_idx" ON "ExamQuestionReading"("readingId");


-- Prisma cannot model a partial unique index: at most one OPEN delivery per
-- member. Check generated migrations for a DROP INDEX of it.
CREATE UNIQUE INDEX "Delivery_one_open_per_member" ON "Delivery"("memberId") WHERE "outcome" = 'OPEN';
