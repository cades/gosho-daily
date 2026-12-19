-- Written by hand: Prisma redefines the Gosho table for these columns, which
-- would drop and copy a table other tables point at. SQLite can add them in
-- place, because the new NOT NULL column has a constant default.
ALTER TABLE "ExamQuestion" ADD COLUMN "sourceTitle" TEXT;
ALTER TABLE "ExamQuestion" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "Gosho" ADD COLUMN "notesBy" TEXT;
ALTER TABLE "Gosho" ADD COLUMN "notesSources" JSONB NOT NULL DEFAULT '[]';
