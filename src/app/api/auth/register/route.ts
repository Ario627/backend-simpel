import { NextRequest, NextResponse } from "next/server";
import { hashPassword, createToken, setAuthCookie, checkRateLimit } from "@/lib/auth";
import { ApiRes, ApiError, withErrorHandler, getClientIp, parseJsonBody } from "@/lib/api-utils";
import { registerSchema, validateRequest } from "@/lib/validation";
import prisma from "@/lib/db";
import type { ApiResponse, User } from "@/types";

// ============================================
// Constants
// ============================================
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;

// ============================================
// POST /api/auth/register - User Registration
// ============================================
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<User>>> {
    return withErrorHandler(async () => {
        // Rate limiting
        const ip = getClientIp(request.headers);
        if (!checkRateLimit(`register:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS)) {
            throw ApiError.tooManyRequests(
                "Terlalu banyak percobaan registrasi. Silakan coba lagi nanti."
            );
        }

        // Parse & validate request body
        const body = await parseJsonBody(request);
        if (!body) {
            throw ApiError.badRequest("Invalid JSON body");
        }

        const validation = validateRequest(registerSchema, body);
        if (!validation.success) {
            throw ApiError.badRequest(validation.error!);
        }

        const { email, username, password } = validation.data!;

        // Check existing user
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ email }, { username }],
            },
        });

        if (existingUser) {
            const field = existingUser.email === email ? "Email" : "Username";
            throw ApiError.conflict(`${field} sudah terdaftar`);
        }

        // Create user with personality
        const passwordHash = await hashPassword(password);
        const user = await prisma.user.create({
            data: {
                email,
                username,
                passwordHash,
                personality: {
                    create: {},
                },
            },
            select: {
                id: true,
                email: true,
                username: true,
                createdAt: true,
            },
        });

        // Generate & set auth token
        const token = await createToken({
            userId: user.id,
            email: user.email,
            username: user.username,
        });

        await setAuthCookie(token);

        return ApiRes.created(user as User, "Registrasi berhasil! Selamat datang");
    }, "Register");
}