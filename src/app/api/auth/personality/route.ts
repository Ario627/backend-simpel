import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ApiRes, ApiError, withErrorHandler, parseJsonBody } from "@/lib/api-utils";
import { validateRequest, personalityUpdateSchema } from "@/lib/validation";
import { generatePersonalitySummary } from "@/lib/ai";
import prisma from "@/lib/db";
import type { ApiResponse, Personality } from "@/types";

// ============================================
// Helper: Ensure user is authenticated
// ============================================
async function requireAuth() {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        throw ApiError.unauthorized("Silakan login terlebih dahulu");
    }
    return currentUser;
}

// ============================================
// GET /api/auth/personality - Get user personality
// ============================================
export async function GET(): Promise<NextResponse<ApiResponse<Personality>>> {
    return withErrorHandler(async () => {
        const currentUser = await requireAuth();

        const personality = await prisma.personality.findUnique({
            where: { userId: currentUser.userId },
        });

        if (!personality) {
            throw ApiError.notFound("Personality tidak ditemukan");
        }

        return ApiRes.success(personality as Personality);
    }, "GetPersonality");
}

// ============================================
// PATCH /api/auth/personality - Update user personality
// ============================================
export async function PATCH(request: NextRequest): Promise<NextResponse<ApiResponse<Personality>>> {
    return withErrorHandler(async () => {
        const currentUser = await requireAuth();

        // Parse & validate request body
        const body = await parseJsonBody(request);
        if (!body) {
            throw ApiError.badRequest("Invalid JSON body");
        }

        const validation = validateRequest(personalityUpdateSchema, body);
        if (!validation.success) {
            throw ApiError.badRequest(validation.error!);
        }

        // Update personality
        const personality = await prisma.personality.update({
            where: { userId: currentUser.userId },
            data: validation.data!,
        });

        // Generate AI summary if relevant fields changed
        const shouldRegenerateSummary =
            validation.data?.formalityLevel !== undefined ||
            validation.data?.writingStyle !== undefined ||
            validation.data?.humorLevel !== undefined;

        if (shouldRegenerateSummary) {
            try {
                const summary = await generatePersonalitySummary(personality as Personality);
                
                // Update personality with new summary if generated
                if (summary) {
                    await prisma.personality.update({
                        where: { userId: currentUser.userId },
                        data: { personalitySummary: summary },
                    });
                }
            } catch (error) {
                // Log but don't fail the request if AI summary fails
                console.warn("Failed to generate personality summary:", error);
            }
        }

        return ApiRes.success(personality as Personality, "Personality berhasil diperbarui");
    }, "UpdatePersonality");
}