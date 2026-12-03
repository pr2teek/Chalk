ALTER TABLE "Comment" ADD COLUMN "editedAt" TIMESTAMP(3), ADD COLUMN "parentId" INTEGER;

CREATE INDEX "Comment_parentId_idx" ON "Comment"("parentId");

ALTER TABLE "Comment" ADD CONSTRAINT "Comment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
