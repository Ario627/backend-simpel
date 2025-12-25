import { NextResponse } from "next/server";
import { getCurrentUser, removeAuthCookie } from "@/lib/auth";
import { ApiRes, ApiError, withErrorHandler } from "@/lib/api-utils";
import prisma from "@/lib/db";
import type { ApiResponse, User } from "@/types";

// ============================================
// Types
// ============================================
interface UserProfile extends User {
    personality: unknown;
    _count: {
        generatedPosts: number;
        quizResponses: number;
    };
}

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
// GET /api/auth/profile - Get user profile
// ============================================
export async function GET(): Promise<NextResponse<ApiResponse<UserProfile>>> {
    return withErrorHandler(async () => {
        const currentUser = await requireAuth();

        const user = await prisma.user.findUnique({
            where: { id: currentUser.userId },
            select: {
                id: true,
                email: true,
                username: true,
                createdAt: true,
                personality: true,
                _count: {
                    select: {
                        generatedPosts: true,
                        quizResponses: true,
                    },
                },
            },
        });

        if (!user) {
            throw ApiError.notFound("User tidak ditemukan");
        }

        return ApiRes.success(user as UserProfile);
    }, "GetProfile");
}

// ============================================
// DELETE /api/auth/profile - Delete user account
// ============================================
export async function DELETE(): Promise<NextResponse<ApiResponse>> {
    return withErrorHandler(async () => {
        const currentUser = await requireAuth();

        // Delete user (cascade will handle related records)
        await prisma.user.delete({
            where: { id: currentUser.userId },
        });

        // Clear auth cookie
        await removeAuthCookie();

        return ApiRes.success(undefined, "Akun berhasil dihapus");
    }, "DeleteProfile");
}