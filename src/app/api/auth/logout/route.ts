import { NextResponse } from "next/server";
import { removeAuthCookie } from "@/lib/auth";
import type { ApiResponse } from "@/types";

export async function POST(): Promise<NextResponse<ApiResponse>> {
    try {
        await removeAuthCookie();

        return NextResponse.json(
            {success: true, message: 'Logged out successfully'},
        );
    } catch (error) {
        console.error('Logout Error:', error);
        return NextResponse.json(
            {success: false, error: 'Internal Server Error'},
            {status: 500}
        );
    }
}