import { NextRequest, NextResponse } from "next/server";
import { hashPassword, createToken, setAuthCookie, checkRateLimit } from "@/lib/auth";
import type { ApiResponse, User } from "@/types";
import { registerSchema, validateRequest} from "@/lib/validation";
import prisma from "@/lib/db";

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<User>>> {
    try {
        const ip = request.headers.get('x-forwarded-for') || 'unknown';
        if(!checkRateLimit(`register: ${ip}`, 5, 60000)) {
            return NextResponse.json(
                {success: false, error: 'Too many registration attempts. Please try again later.'},
                {status: 429},
            );
        }

        const body = await request.json();

        const validate = validateRequest(registerSchema, body);
        if(!validate.success) {
            return NextResponse.json(
                {success: false, error: validate.error},
                {status: 400}
            );
        }

        const {email, username, password} = validate.data!; 

        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{email}, {username}],
            },
        });

        if(existingUser) {
            const filed = existingUser.email === email ? 'Email' : 'Password';
            return NextResponse.json(
                {success: false, error: `${filed} sudah terdaftar`}
            )
        }

        const passwordHash = await hashPassword(password)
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
                createdAt: true
            },
        });

        const token = await createToken({
            userId: user.id,
            email: user.email,
            username: user.username
        });

        await setAuthCookie(token);

        return NextResponse.json(
            {
                success: true,
                data: user,
                message: 'Registration successful! Welcome'
            }
        );
    } catch (error) {
        console.error('Registration error:  ', error);
        return NextResponse.json(
            {success: false, error: 'Internal server error'},
            {status: 500}
        )
    }
}

export async function GET() {
    return NextResponse.json(
        {error: 'Method Not Allowed'},
        {status: 405}
    )
}