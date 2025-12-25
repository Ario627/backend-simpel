import {z} from 'zod';

export const registerSchema = z.object({
    email: z
        .string()
        .max(255, 'Email terlalu panjang'),
    username: z
        .string()
        .min(3, 'Username minimal 3 karakter')
        .max(30, 'Username maksimal 30 karakter')
        .regex(/^[a-zA-Z0-9_]+$/, 'Username hanya boleh huruf, angka, dan underscore'),
    password: z
        .string()
        .min(8, 'Password minimal 8 karakter')
        .max(100, 'Password terlalu panjang')
        .regex(/[A-Z]/, 'Password harus mengandung huruf besar')
        .regex(/[a-z]/, 'Password harus mengandung huruf kecil')
        .regex(/[0-9]/, 'Password harus mengandung angka'),
});

export const logicSchema = z.object({
    email: z.string(),
    password: z.string().min(3, 'Password minimal 3 karakter')
});


export const personalityUpdateSchema = z.object({
    formalityLevel: z.number().min(1).max(10).optional(),
    humorLevel: z.number().min(1).max(10).optional(),
    sarcasmLevel: z.number().min(1).max(10).optional(),
    emojiUsage: z.number().min(1).max(10).optional(),
    verbosityLevel: z.number().min(1).max(10).optional(),
    interests: z.array(z.string().max(50)).max(20).optional(),
    writingStyle: z.string().max(100).optional(),
    preferredTopics: z.array(z.string().max(50)).max(20).optional(),
});

export const QuizSubmissionSchema = z.object({
    response: z.array(z.object({
        questionId: z.string(),
        answer: z.union([z.string(), z.number()]),
    })).min(1, 'Response tidak boleh kosong'),
});

export const generatedPostSchema = z.object({
    platform: z.enum(['twitter', 'instagram', 'linkedin', 'facebook', 'threads']),
    topic: z.string().max(100).optional(),
    mood: z.enum(['happy', 'professional', 'casual', 'excited', 'thoughtful']).optional(),
    maxLength: z.number().min(10).max(5000).optional(),
});

export function validateRequest<T>(schema: z.ZodSchema<T>, data:  unknown): {
  success: boolean;
  data?: T;
  error?: string;
} {
  try {
    const validated = schema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(e => e.message).join(', ');
      return { success: false, error:  messages };
    }
    return { success: false, error:  'Validation error' };
  }
}