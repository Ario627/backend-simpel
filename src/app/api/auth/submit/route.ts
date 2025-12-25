import prisma from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateRequest, QuizSubmissionSchema } from "@/lib/validation";
import { generatePersonalitySummary, analy } from "@/lib/ai";