import prisma from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateRequest, QuizSubmissionSchema } from "@/lib/validation";
import { generatePersonalitySummary, analyzeWritingSample } from "@/lib/ai";
import { ApiResponse } from "@/types";
import { Personality } from "@prisma/client";

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<Personality>>> {
    try {
        const currentUser = await getCurrentUser();

        if(!currentUser) {
            return NextResponse.json(
                {success: false, error: 'Unauthorized'},
                {status: 401}
            );
        }

        const body = await request.json();
        const validate = validateRequest(QuizSubmissionSchema, body);

        if(!validate.success || !validate.data) {
            return NextResponse.json(
                {success: false, error: validate.error},
                {status: 400}
            );
        }

        const {response: responses} = validate.data;

        const personalityData: Record<string, number | string | string[]> = {};
        let writingSample: string | null = null;

        for(const response of responses) {
            const {questionId, answer} = response

            await prisma.quizResponse.upsert({
                where: {
                    userId_questionId: {
                        userId: currentUser.userId,
                        questionId
                    },
                },
                create: {
                    userId: currentUser.userId,
                    questionId,
                    answer: String(answer),
                },
                update: {
                    answer: String(answer),
                },
            });

            if(questionId.startsWith('formality')) {
                personalityData.formalityLevel = typeof answer === 'number' ? answer : 5;
            } else if(questionId.startsWith('humor')) {
                personalityData.humorLevel = typeof answer === 'number' ? answer : 5;
            } else if(questionId.startsWith('sarcasm')) {
                personalityData.sarcasmLevel = typeof answer === 'number' ? answer : 5;
            } else if(questionId.startsWith('emoji')) {
                personalityData.emojiUsage = typeof answer === 'number' ? answer : 5;
            } else if(questionId.startsWith('verbosity')) {
                personalityData.verbosityLevel = typeof answer === 'number' ? answer : 5;
            } else if(questionId === 'interests_1') {
                personalityData.interests = Array.isArray(answer) ? answer : [String(answer)];
            } else if(questionId === 'writingStyle') {
                personalityData.writingStyle = String(answer);
            } else if(questionId === 'style_1') {
                writingSample = String(answer);
            }

        }   

        if(writingSample) {
            const analysis = await analyzeWritingSample(writingSample);

            Object.keys(analysis).forEach(key => {
                if(personalityData[key] === undefined) {
                    personalityData[key] = analysis[key as keyof typeof analysis] as string | number | string[];
                }
            });
        }

        const personality = await prisma.personality.update({
            where: {userId: currentUser.userId},
            data: personalityData as Record<string, number | string | string[]>,
        });

        const summary = await generatePersonalitySummary(personality);
        const updatedPersonality = await prisma.personality.update({
            where: {userId: currentUser.userId},
            data: {personalitySummary: summary}
        });

        return NextResponse.json(
            {success: true, data: updatedPersonality as Personality, message: 'Quiz completed'},
        );
    } catch(error) {
        console.error('Quiz submit error: ', error);
        return NextResponse.json(
            {success: false, error: 'Internal server error'},
            {status: 500}
        );
    }
}