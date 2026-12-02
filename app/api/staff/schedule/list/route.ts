import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { Role } from "@prisma/client";
import * as scheduleService from "@/services/staffSchedule.service";

const DEFAULT_RANGE_DAYS = 30;

function parseLocalDate(dateParam: string): Date {
  // Parse client-provided local date (YYYY-MM-DD) as UTC midnight, same as /staff/schedule/today
  return new Date(`${dateParam}T00:00:00.000Z`);
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== Role.STAFF) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    const startDate = startDateParam
      ? parseLocalDate(startDateParam)
      : parseLocalDate(new Date().toISOString().slice(0, 10));

    const endDate = endDateParam
      ? parseLocalDate(endDateParam)
      : new Date(startDate.getTime() + DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid startDate or endDate" },
        { status: 400 }
      );
    }

    if (endDate < startDate) {
      return NextResponse.json(
        { error: "endDate must not be before startDate" },
        { status: 400 }
      );
    }

    // Force staffId from session — never accept it from query/body, so a staff
    // member can't view another staff member's schedule by editing the query string.
    const schedules = await scheduleService.getSchedules({
      staffId: session.user.id,
      startDate,
      endDate,
    });

    const trimmed = schedules.map(({ staff, creator, ...rest }) => rest);

    return NextResponse.json({ schedules: trimmed });
  } catch (error: any) {
    console.error("Error fetching staff schedule list:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch schedule" },
      { status: 500 }
    );
  }
}
