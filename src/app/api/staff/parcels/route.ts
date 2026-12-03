import { NextResponse } from "next/server";
import { ParcelEventType, ParcelStatus } from "@/generated/prisma/client";
import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeTracking } from "@/lib/security";
import { getStaffParcels } from "@/lib/staff-data";
import { z } from "zod";

const intakeStatus = z.enum(["PROCESSING", "READY", "EXCEPTION", "UNCLAIMED"]);
const parcelInput = z.object({
  trackingNo: z.string().trim().min(4).max(80),
  receiverName: z.string().trim().min(2).max(120),
  status: intakeStatus,
});

export async function GET(request: Request) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ message: "Sign in is required." }, { status: 401 });

  const requestedTrackingNo = new URL(request.url).searchParams.get("trackingNo");
  if (requestedTrackingNo) {
    const trackingNo = normalizeTracking(requestedTrackingNo);
    if (trackingNo.length < 4 || trackingNo.length > 80) {
      return NextResponse.json({ message: "Enter a valid tracking number." }, { status: 400 });
    }

    const parcel = await prisma.parcel.findUnique({
      where: { trackingNo },
      select: { id: true, trackingNo: true, receiverName: true, status: true },
    });

    if (!parcel) {
      return NextResponse.json({ message: "No parcel is registered with this tracking number." }, { status: 404 });
    }

    // This compact response is used only by the authenticated scanner workspace.
    return NextResponse.json({ parcel });
  }

  return NextResponse.json({ parcels: await getStaffParcels() });
}

export async function POST(request: Request) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ message: "Sign in is required." }, { status: 401 });

  const parsed = parcelInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Provide a tracking number, receiver name, and operational status." }, { status: 400 });
  }

  const trackingNo = normalizeTracking(parsed.data.trackingNo);
  if (trackingNo.length < 4 || trackingNo.length > 80) {
    return NextResponse.json({ message: "Enter a valid tracking number." }, { status: 400 });
  }

  try {
    const parcel = await prisma.$transaction(async (tx) => {
      const created = await tx.parcel.create({
        data: {
          trackingNo,
          receiverName: parsed.data.receiverName,
          status: parsed.data.status as ParcelStatus,
          registeredById: user.id,
        },
      });

      await tx.parcelEvent.create({
        data: {
          parcelId: created.id,
          actorId: user.id,
          eventType: ParcelEventType.REGISTERED,
          notes: "Parcel registered through the staff intake workflow.",
        },
      });
      return created;
    });

    return NextResponse.json({ parcel: { id: parcel.id, trackingNo: parcel.trackingNo, receiverName: parcel.receiverName, status: parcel.status } }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "This tracking number has already been registered." }, { status: 409 });
    }
    return NextResponse.json({ message: "Unable to register the parcel." }, { status: 500 });
  }
}
