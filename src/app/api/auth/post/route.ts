import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser, checkRateLimit } from "@/lib/auth";
import { validateRequest, generatedPostSchema } from "@/lib/validation";
import type { ApiResponse, GeneratedPost, GeneratePostRequest, Personality } from "@/types";
import { generatePost } from "@/lib/ai";

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<GeneratedPost>>> {
    try {
        const currentUser = await getCurrentUser();

        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        if(!checkRateLimit(`generate: ${currentUser.userId}`, 10, 60000)) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        const body = await request.json();
        const validation = validateRequest(generatedPostSchema, body);

        if(!validation.success) {
            return  NextResponse.json(
                {success: false, error: validation.error},
                {status: 400}
            );
        }

        const postRequest = validation.data as GeneratePostRequest;

        if(!postRequest) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            )
        }

        const personality = await prisma.personality.findUnique({
            where: {userId: currentUser.userId},
        });

        if(!personality) {
            return NextResponse.json(
                {success: false, error: 'Pleade complete the personality first'},
                {status: 400}
            );
        }

        const hasCompletedQuiz = personality.interests.length > 0 || personality.personalitySummary !== null;

        if(!hasCompletedQuiz) {
            return NextResponse.json(
                {success: false, error: 'Please complete the personality quiz to train your AI twin.'},
                {status: 400}
            );
        }

        const content = await generatePost(
            personality as Personality,
            postRequest
        );

        const post = await prisma.generatedPost.create({
            data: {
                userId: currentUser.userId,
                content,
                platform: validation.data!.platform,
                topic: validation.data!.topic || null,
                mood: validation.data!.mood || null,
            },
        });

        return NextResponse.json(
            {success: true, data: post as GeneratedPost, message: 'Post generated successfully'},
        );
    } catch(error) {
        console.error('Generated post error: ', error);
        return NextResponse.json(
            {success: false, error: 'Failed to generate post. Please try again'},
            {status: 500}
        );
    }
}