import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyPassword, createToken, setAuthCookie, checkRateLimit, } from "@/lib/auth";
import { validateRequest, logicSchema } from "@/lib/validation";
import type { ApiResponse, User } from "@/types";

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<User>>> {
    try {
        const ip = request.headers.get('x-forwarded-for') || 'unknown';
        if(!checkRateLimit(`login: ${ip}`, 5, 60000)){
            return NextResponse.json(
                {success: false, error: 'Terlalu banyak percobaan login. Silakan coba lagi nanti.'},
                {status: 429}
            );
        }

        const body = await request.json();

        const validate = validateRequest(logicSchema, body)
        if(!validate.success) {
            return NextResponse.json(
                {success: false, error: validate.error},
                {status: 400}
            );
        }

        const {email, password} = validate.data!;

        const user = await prisma.user.findUnique({
            where: {email},
        });

        if(!user) {
            await verifyPassword(password, '$2a$12$dummy.hash.to.prevent.timing');
            return NextResponse.json(
                {success: false, error: 'Email atau password salah'},
                {status: 401}
            );
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if(!isValid) {
            return NextResponse.json(
                {success: false, error: 'Email atau password salah'},
                {status: 401}
            );
        }

        const token = await createToken({
            userId: user.id,
            email: user.email,
            username: user.username,
        });

        await setAuthCookie(token);

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: user.id,
                    email: user.email,
                    username: user.username,
                    createdAt: user.createdAt
                },
                message: 'Login berhasil'
            }
        )
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json(
            {success: false, error: 'Terjadi kesalahan pada server'},
            {status: 500}
        );
    }
}
