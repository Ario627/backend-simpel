export interface User {
    id: string;
    email: string;
    username: string;
    createdAt: Date;
}

export interface UserWithPassword extends User {
    hashPassword: string;
}

export interface Personality {
    id: string;
    userId: string;
    formalityLevel: number;
    humorLevel: number;
    sarcasmLevel: number;
    emojiUsage: number;
    verbosityLevel:  number;
    interests: string[];
    writingStyle: string;
    preferredTopics: string[];
    avoidTopics: string[];
    personalitySummary: string | null;
}

export interface QuizQuestion {
    id: string;
    question: string;
    type: 'sclae' | 'multiple' | 'text';
    options?: string[];
    dimension?: keyof Personality; 
}

export interface QuizSubmission {
    questionId: string;
    answer: string | number;
}

export interface GeneratePostRequest {
    platform: 'twitter' | 'instagram' | 'linkedin' | 'facebook' | 'threads';
    topic?: string;
    mood?: 'happy' | 'professional' | 'casual' | 'exited' | 'thoughtful';
    maxLength?: number;
}

export interface GeneratedPost {
    id: string;
    content: string;
    platform: string;
    topic: string | null;
    mood: string | null;
    createdAt: Date;
}

export interface JWTPayload {
    userId: string;
    email: string;
    username: string;
    iat: number;
    exp: number;
}

export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T,
    error?: string;
    message?: string;
}