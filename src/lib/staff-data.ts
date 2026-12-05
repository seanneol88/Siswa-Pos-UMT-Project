import { ParcelStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type StaffParcelRecord = {
  id: string;
  trackingNo: string;
  receiverName: string;
  status: ParcelStatus;
  receivedAt: string;
  updatedAt: string;
  conditionNote: string | null;
  staffNote: string | null;
  registeredBy: string;
  collection: { collectedAt: string; collectedBy: string } | null;
};

export type DashboardActivity = {
  id: string;
  eventType: string;
  occurredAt: string;
  notes: string | null;
  trackingNo: string;
  receiverName: string;
  actor: string | null;
};

function serializeParcel(parcel: {
  id: string;
  trackingNo: string;
  receiverName: string;
  status: ParcelStatus;
  receivedAt: Date;
  updatedAt: Date;
  conditionNote: string | null;
  staffNote: string | null;
  registeredBy: { displayName: string };
  collection: { collectedAt: Date; collectedBy: { displayName: string } } | null;
}): StaffParcelRecord {
  return {
    id: parcel.id,
    trackingNo: parcel.trackingNo,
    receiverName: parcel.receiverName,
    status: parcel.status,
    receivedAt: parcel.receivedAt.toISOString(),
    updatedAt: parcel.updatedAt.toISOString(),
    conditionNote: parcel.conditionNote,
    staffNote: parcel.staffNote,
    registeredBy: parcel.registeredBy.displayName,
    collection: parcel.collection
      ? {
          collectedAt: parcel.collection.collectedAt.toISOString(),
          collectedBy: parcel.collection.collectedBy.displayName,
        }
      : null,
  };
}

export async function getStaffParcels(): Promise<StaffParcelRecord[]> {
  const parcels = await prisma.parcel.findMany({
    orderBy: { receivedAt: "desc" },
    take: 100,
    include: {
      registeredBy: { select: { displayName: true } },
      collection: { select: { collectedAt: true, collectedBy: { select: { displayName: true } } } },
    },
  });

  return parcels.map(serializeParcel);
}

export async function getDashboardData() {
  const [parcels, grouped, recentEvents] = await Promise.all([
    getStaffParcels(),
    prisma.parcel.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.parcelEvent.findMany({
      orderBy: { occurredAt: "desc" },
      take: 6,
      include: {
        parcel: { select: { trackingNo: true, receiverName: true } },
        actor: { select: { displayName: true } },
      },
    }),
  ]);

  const counts = Object.values(ParcelStatus).reduce<Record<ParcelStatus, number>>((result, status) => {
    result[status] = grouped.find((entry) => entry.status === status)?._count._all ?? 0;
    return result;
  }, {} as Record<ParcelStatus, number>);

  return {
    parcels,
    counts,
    recentEvents: recentEvents.map<DashboardActivity>((event) => ({
      id: event.id,
      eventType: event.eventType,
      occurredAt: event.occurredAt.toISOString(),
      notes: event.notes,
      trackingNo: event.parcel.trackingNo,
      receiverName: event.parcel.receiverName,
      actor: event.actor?.displayName ?? null,
    })),
  };
}

export async function getReportData() {
  const [grouped, collections, recentlyRegistered] = await Promise.all([
    prisma.parcel.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.collection.count(),
    prisma.parcel.count({ where: { receivedAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) } } }),
  ]);

  const counts = Object.values(ParcelStatus).reduce<Record<ParcelStatus, number>>((result, status) => {
    result[status] = grouped.find((entry) => entry.status === status)?._count._all ?? 0;
    return result;
  }, {} as Record<ParcelStatus, number>);

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const current = counts.PROCESSING + counts.READY + counts.EXCEPTION + counts.UNCLAIMED;

  return { counts, total, current, collections, recentlyRegistered };
}
