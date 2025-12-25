import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { ApiResponse, User } from "@/types";

export async function GET(): Promise<NextResponse<ApiResponse<User>>> {
    try {
        const currentUser = await getCurrentUser();
        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        const user = await prisma.user.findUnique({
            where: {id: currentUser.userId},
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
                    }
                }
            }
        });

        if(!user) {
            return NextResponse.json(
                {success: false, error: 'User not found'},
                {status: 404}
            )
        }

        return NextResponse.json(
            {success:  true, data: user as unknown as User},
        );
    } catch(error) {
        console.error('Profile Fetch Error:', error);
        return NextResponse.json(
            {success: false, error: 'Internal Server Error'},
            {status: 500}
        );
    }
}


export async function DELETE(): Promise<NextResponse<ApiResponse>> {
    try {
        const currentUser = await getCurrentUser();

        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        await prisma.user.delete({
            where: {id: currentUser.userId}
        });

        return NextResponse.json(
            {success: true, message: 'User profile deleted successfully'},
        );
    } catch(error) {
        console.error('Profile Deletion Error:', error);
        return NextResponse.json(
            {success: false, error: 'Internal Server Error'},
            {status: 500}
        );
    }
}