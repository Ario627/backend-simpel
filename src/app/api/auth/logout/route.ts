import { NextResponse } from "next/server";
import { removeAuthCookie } from "@/lib/auth";
import { ApiRes, withErrorHandler } from "@/lib/api-utils";
import type { ApiResponse } from "@/types";

// ============================================
// POST /api/auth/logout - User Logout
// ============================================
export async function POST(): Promise<NextResponse<ApiResponse>> {
    return withErrorHandler(async () => {
        await removeAuthCookie();
        return ApiRes.success(undefined, "Logout berhasil");
    }, "Logout");
}