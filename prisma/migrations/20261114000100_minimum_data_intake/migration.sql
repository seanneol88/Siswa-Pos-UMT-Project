-- This migration removes matric-number and courier requirements from the parcel workflow.
-- It keeps the receiver display name needed for existing parcel records, but removes the
-- Student and ClaimToken data models. Review and back up any non-local database before use.

CREATE TYPE "CollectionVerificationMethod" AS ENUM ('STAFF_ATTESTATION');

ALTER TABLE "Parcel" ADD COLUMN "receiverName" TEXT;

UPDATE "Parcel" AS parcel
SET "receiverName" = student."displayName"
FROM "Student" AS student
WHERE parcel."studentId" = student."id";

ALTER TABLE "Parcel" ALTER COLUMN "receiverName" SET NOT NULL;

ALTER TABLE "Collection"
  ADD COLUMN "verificationMethod" "CollectionVerificationMethod" NOT NULL DEFAULT 'STAFF_ATTESTATION';

-- Existing claim events are retained as general notes before the obsolete enum values are removed.
UPDATE "ParcelEvent"
SET "eventType" = 'NOTE_ADDED'
WHERE "eventType" IN ('CLAIM_ISSUED', 'CLAIM_REGENERATED');

CREATE TYPE "ParcelEventType_new" AS ENUM (
  'REGISTERED',
  'STATUS_CHANGED',
  'COLLECTED',
  'EXCEPTION_RECORDED',
  'NOTE_ADDED'
);

ALTER TABLE "ParcelEvent"
  ALTER COLUMN "eventType" TYPE "ParcelEventType_new"
  USING ("eventType"::text::"ParcelEventType_new");

ALTER TYPE "ParcelEventType" RENAME TO "ParcelEventType_old";
ALTER TYPE "ParcelEventType_new" RENAME TO "ParcelEventType";
DROP TYPE "ParcelEventType_old";

ALTER TABLE "Collection" DROP CONSTRAINT "Collection_claimTokenId_fkey";
ALTER TABLE "Collection" DROP CONSTRAINT "Collection_verifiedStudentId_fkey";
ALTER TABLE "Parcel" DROP CONSTRAINT "Parcel_studentId_fkey";

DROP INDEX "Collection_claimTokenId_key";
DROP INDEX "Parcel_studentId_status_idx";

ALTER TABLE "Collection"
  DROP COLUMN "claimTokenId",
  DROP COLUMN "verifiedStudentId";

ALTER TABLE "Parcel"
  DROP COLUMN "courier",
  DROP COLUMN "studentId";

DROP TABLE "ClaimToken";
DROP TABLE "Student";

CREATE INDEX "Parcel_receiverName_idx" ON "Parcel"("receiverName");
