import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { ApiResponse, Personality } from "@/types";
import { validateRequest, personalityUpdateSchema } from "@/lib/validation";
import { generatePersonalitySummary } from "@/lib/ai";
import { NextResponse, NextRequest } from "next/server";

export async function GET(): Promise<NextResponse<ApiResponse<Personality>>> {
    try {
        const currentUser = await getCurrentUser();
        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        const personality = await prisma.personality.findUnique({
            where: {userId: currentUser.userId},
        });

        if(!personality) {
            return NextResponse.json(
                {success: false, error: 'Personality not found'},
                {status: 404}
            );
        }

        return NextResponse.json(
            {success: true, data: personality as Personality},
        );
    } catch (error) {
        console.error('Personality Fetch Error:', error);
        return NextResponse.json(
            {success: false, error: 'Internal Server Error'},
            {status: 500}
        );
    }
}

export async function PATCH(request: NextRequest): Promise<NextResponse<ApiResponse<Personality>>> {
    try {
        const currentUser = await getCurrentUser();

        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        const body = await request.json();
        const validate = validateRequest(personalityUpdateSchema, body);

        if(!validate.success) {
            return NextResponse.json(
                {success: false, error: validate.error},
                {status: 400}
            );
        }

        const personality = await prisma.personality.update({
            where: {userId: currentUser.userId},
            data: validate.data,
        });
    }
}