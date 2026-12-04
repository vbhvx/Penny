import { NextRequest } from "next/server";
import { z } from "zod";
import { getSessionFromRequest } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { successResponse, errorResponse, handleApiError } from "@/lib/api/response";

const profileSelect = {
  id: true,
  email: true,
  name: true,
  defaultCurrency: true,
  locale: true,
  timezone: true,
  isDemo: true,
  onboardedAt: true,
  createdAt: true,
} as const;

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100).optional(),
  defaultCurrency: z.string().length(3).transform((c) => c.toUpperCase()).optional(),
  timezone: z.string().min(1).max(64).optional(),
  onboarded: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session || !session.userId) {
      return errorResponse("Not authenticated", 401, "UNAUTHORIZED");
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: profileSelect,
    });

    if (!user) {
      return errorResponse("User not found", 404, "NOT_FOUND");
    }

    return successResponse({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session || !session.userId) {
      return errorResponse("Not authenticated", 401, "UNAUTHORIZED");
    }

    const input = updateProfileSchema.parse(await req.json());
    const current = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { onboardedAt: true },
    });
    if (!current) return errorResponse("User not found", 404, "NOT_FOUND");

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.defaultCurrency ? { defaultCurrency: input.defaultCurrency } : {}),
        ...(input.timezone ? { timezone: input.timezone } : {}),
        ...(input.onboarded && !current.onboardedAt ? { onboardedAt: new Date() } : {}),
      },
      select: profileSelect,
    });

    return successResponse({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
