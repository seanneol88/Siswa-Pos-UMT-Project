import { NextResponse } from "next/server";
import { ParcelEventType, ParcelStatus, Prisma } from "@/generated/prisma/client";
import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeTracking } from "@/lib/security";
import { z } from "zod";

const verificationInput = z.object({
  trackingNo: z.string().trim().min(4).max(80),
  attested: z.literal(true),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ message: "Sign in is required." }, { status: 401 });

  const parsed = verificationInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Enter a tracking number and confirm the in-person recipient check." }, { status: 400 });
  }

  const trackingNo = normalizeTracking(parsed.data.trackingNo);
  if (trackingNo.length < 4 || trackingNo.length > 80) {
    return NextResponse.json({ message: "Enter a valid tracking number." }, { status: 400 });
  }

  const now = new Date();
  try {
    const parcel = await prisma.$transaction(async (tx) => {
      const current = await tx.parcel.findUnique({ where: { trackingNo }, select: { id: true, trackingNo: true, receiverName: true, status: true, collection: { select: { id: true } } } });
      if (!current) throw new CollectionError("No parcel is registered with this tracking number.", 404);
      if (current.status !== ParcelStatus.READY) throw new CollectionError("Only parcels marked Ready can be collected.", 409);
      if (current.collection) throw new CollectionError("This parcel has already been collected.", 409);

      await tx.collection.create({
        data: {
          parcelId: current.id,
          collectedById: user.id,
          verificationMethod: "STAFF_ATTESTATION",
          note: parsed.data.note || null,
        },
      });
      await tx.parcel.update({ where: { id: current.id }, data: { status: ParcelStatus.COLLECTED } });
      await tx.parcelEvent.create({
        data: {
          parcelId: current.id,
          actorId: user.id,
          eventType: ParcelEventType.COLLECTED,
          notes: "Collection recorded after staff completed an in-person recipient check.",
        },
      });
      return current;
    });

    return NextResponse.json({
      parcel: {
        trackingNo: parcel.trackingNo,
        receiverName: parcel.receiverName,
        status: ParcelStatus.COLLECTED,
        collectedAt: now.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof CollectionError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ message: "This parcel has already been collected." }, { status: 409 });
    }
    return NextResponse.json({ message: "Unable to record the collection." }, { status: 500 });
  }
}

class CollectionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}
