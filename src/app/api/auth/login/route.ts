import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, createToken, setAuthCookie, checkRateLimit } from "@/lib/auth";
import { ApiRes, ApiError, withErrorHandler, getClientIp, parseJsonBody } from "@/lib/api-utils";
import { validateRequest, logicSchema } from "@/lib/validation";
import prisma from "@/lib/db";
import type { ApiResponse, User } from "@/types";

// ============================================
// Constants
// ============================================
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;
const DUMMY_HASH = "$2a$12$dummy.hash.to.prevent.timing.attacks";

// ============================================
// POST /api/auth/login - User Login
// ============================================
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<User>>> {
    return withErrorHandler(async () => {
        // Rate limiting
        const ip = getClientIp(request.headers);
        if (!checkRateLimit(`login:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS)) {
            throw ApiError.tooManyRequests(
                "Terlalu banyak percobaan login. Silakan coba lagi nanti."
            );
        }

        // Parse & validate request body
        const body = await parseJsonBody(request);
        if (!body) {
            throw ApiError.badRequest("Invalid JSON body");
        }

        const validation = validateRequest(logicSchema, body);
        if (!validation.success) {
            throw ApiError.badRequest(validation.error!);
        }

        const { email, password } = validation.data!;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        // Prevent timing attacks - always verify password
        if (!user) {
            await verifyPassword(password, DUMMY_HASH);
            throw ApiError.unauthorized("Email atau password salah");
        }

        // Verify password
        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) {
            throw ApiError.unauthorized("Email atau password salah");
        }

        // Generate & set auth token
        const token = await createToken({
            userId: user.id,
            email: user.email,
            username: user.username,
        });

        await setAuthCookie(token);

        const userData: User = {
            id: user.id,
            email: user.email,
            username: user.username,
            createdAt: user.createdAt,
        };

        return ApiRes.success(userData, "Login berhasil");
    }, "Login");
}
