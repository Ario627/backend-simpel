import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types";

// ============================================
// HTTP Status Codes
// ============================================
export const HttpStatus = {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatusCode = (typeof HttpStatus)[keyof typeof HttpStatus];

// ============================================
// API Response Builder
// ============================================
export class ApiResponseBuilder<T = unknown> {
    private response: ApiResponse<T> = { success: false };
    private statusCode: HttpStatusCode = HttpStatus.OK;
    private headers: Record<string, string> = {};

    static success<T>(data?: T, message?: string): ApiResponseBuilder<T> {
        const builder = new ApiResponseBuilder<T>();
        builder.response = { success: true, data, message };
        builder.statusCode = HttpStatus.OK;
        return builder;
    }

    static created<T>(data?: T, message?: string): ApiResponseBuilder<T> {
        const builder = new ApiResponseBuilder<T>();
        builder.response = { success: true, data, message };
        builder.statusCode = HttpStatus.CREATED;
        return builder;
    }

    static error(error: string, statusCode: HttpStatusCode = HttpStatus.BAD_REQUEST): ApiResponseBuilder {
        const builder = new ApiResponseBuilder();
        builder.response = { success: false, error };
        builder.statusCode = statusCode;
        return builder;
    }

    static badRequest(error: string): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.BAD_REQUEST);
    }

    static unauthorized(error: string = "Unauthorized"): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.UNAUTHORIZED);
    }

    static forbidden(error: string = "Forbidden"): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.FORBIDDEN);
    }

    static notFound(error: string = "Resource not found"): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.NOT_FOUND);
    }

    static conflict(error: string): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.CONFLICT);
    }

    static tooManyRequests(error: string = "Too many requests"): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.TOO_MANY_REQUESTS);
    }

    static serverError(error: string = "Internal server error"): ApiResponseBuilder {
        return ApiResponseBuilder.error(error, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    withStatus(status: HttpStatusCode): this {
        this.statusCode = status;
        return this;
    }

    withHeader(key: string, value: string): this {
        this.headers[key] = value;
        return this;
    }

    withHeaders(headers: Record<string, string>): this {
        this.headers = { ...this.headers, ...headers };
        return this;
    }

    build(): NextResponse<ApiResponse<T>> {
        return NextResponse.json(this.response, {
            status: this.statusCode,
            headers: this.headers,
        });
    }
}

// ============================================
// Shorthand functions untuk response cepat
// ============================================
export const ApiRes = {
    success: <T>(data?: T, message?: string) => 
        ApiResponseBuilder.success(data, message).build(),
    
    created: <T>(data?: T, message?: string) => 
        ApiResponseBuilder.created(data, message).build(),
    
    badRequest: (error: string) => 
        ApiResponseBuilder.badRequest(error).build(),
    
    unauthorized: (error?: string) => 
        ApiResponseBuilder.unauthorized(error).build(),
    
    forbidden: (error?: string) => 
        ApiResponseBuilder.forbidden(error).build(),
    
    notFound: (error?: string) => 
        ApiResponseBuilder.notFound(error).build(),
    
    conflict: (error: string) => 
        ApiResponseBuilder.conflict(error).build(),
    
    tooManyRequests: (error?: string, retryAfter?: number) => {
        const builder = ApiResponseBuilder.tooManyRequests(error);
        if (retryAfter) {
            builder.withHeader("Retry-After", String(retryAfter));
        }
        return builder.build();
    },
    
    serverError: (error?: string) => 
        ApiResponseBuilder.serverError(error).build(),
};

// ============================================
// Error Types untuk better error handling
// ============================================
export class ApiError extends Error {
    constructor(
        public readonly statusCode: HttpStatusCode,
        message: string,
        public readonly code?: string
    ) {
        super(message);
        this.name = "ApiError";
    }

    static badRequest(message: string, code?: string): ApiError {
        return new ApiError(HttpStatus.BAD_REQUEST, message, code);
    }

    static unauthorized(message: string = "Unauthorized", code?: string): ApiError {
        return new ApiError(HttpStatus.UNAUTHORIZED, message, code);
    }

    static forbidden(message: string = "Forbidden", code?: string): ApiError {
        return new ApiError(HttpStatus.FORBIDDEN, message, code);
    }

    static notFound(message: string = "Resource not found", code?: string): ApiError {
        return new ApiError(HttpStatus.NOT_FOUND, message, code);
    }

    static conflict(message: string, code?: string): ApiError {
        return new ApiError(HttpStatus.CONFLICT, message, code);
    }

    static tooManyRequests(message: string = "Too many requests", code?: string): ApiError {
        return new ApiError(HttpStatus.TOO_MANY_REQUESTS, message, code);
    }

    static serverError(message: string = "Internal server error", code?: string): ApiError {
        return new ApiError(HttpStatus.INTERNAL_SERVER_ERROR, message, code);
    }

    toResponse(): NextResponse<ApiResponse> {
        return ApiResponseBuilder.error(this.message, this.statusCode).build();
    }
}

// ============================================
// Request Handler Wrapper dengan error handling otomatis
// ============================================
type RouteHandler<T = unknown> = () => Promise<NextResponse<ApiResponse<T>>>;

export async function withErrorHandler<T>(
    handler: RouteHandler<T>,
    context?: string
): Promise<NextResponse<ApiResponse<T>>> {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof ApiError) {
            return error.toResponse() as NextResponse<ApiResponse<T>>;
        }

        console.error(`${context ? `[${context}] ` : ""}Error:`, error);
        return ApiRes.serverError() as NextResponse<ApiResponse<T>>;
    }
}

// ============================================
// Utility untuk mengambil client IP
// ============================================
export function getClientIp(headers: Headers): string {
    return (
        headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        headers.get("x-real-ip") ||
        headers.get("x-vercel-ip") ||
        "unknown"
    );
}

// ============================================
// Utility untuk parsing request body dengan safety
// ============================================
export async function parseJsonBody<T>(request: Request): Promise<T | null> {
    try {
        return await request.json();
    } catch {
        return null;
    }
}
