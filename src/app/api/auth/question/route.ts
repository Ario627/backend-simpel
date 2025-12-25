import { NextResponse } from "next/server";
import type { ApiResponse, QuizQuestion } from "@/types";

const quizQuestions: QuizQuestion[] = [
    {
        id: 'formality_1',
        question: 'Gimana cara lu biasanya ngomong sama orang baru?',
        type: 'scale',
        options:  ['Super santai, kayak udah kenal lama', 'Formal banget, sopan'],
        dimension: 'formalityLevel',
    },
    {
        id: 'formality_2',
        question: 'Kalau nulis caption, lu prefer yang mana?',
        type: 'multiple',
        options:  [
            'gue lagi healing nih guys',
            'Sedang menikmati waktu untuk diri sendiri',
            'Currently recharging ✨',
            'Lagi me time dulu~',
        ],
        dimension: 'formalityLevel',
    },
  // Humor
    {
        id: 'humor_1',
        question: 'Seberapa sering lu masukin jokes di postingan?',
        type: 'scale',
        options: ['Hampir ga pernah', 'Selalu ada joke-nya'],
        dimension: 'humorLevel',
    },
    {
        id:  'humor_2',
        question:  'Kalau ada berita serius, respons lu biasanya?',
        type: 'multiple',
        options: [
        'Komen serius dan thoughtful',
        'Cari sisi lucu-nya dulu',
        'Bikin meme',
        'Diem aja, scroll lewat',
        ],
        dimension: 'humorLevel',
    },
  // Sarcasm
    {
        id: 'sarcasm_1',
        question: 'Seberapa sering lu pake sarkasme?',
        type: 'scale',
        options: ['Ga pernah, takut disalahpahami', 'Hampir semua tweet gue sarkastik'],
        dimension:  'sarcasmLevel',
    },
  // Emoji
    {
        id: 'emoji_1',
        question: 'Emoji usage lu gimana?',
        type: 'scale',
        options:  ['Ga pake emoji sama sekali', 'Emoji everywhere 🎉✨🔥'],
        dimension: 'emojiUsage',
    },
    {
        id: 'emoji_2',
        question: 'Kalau seneng, lu express gimana?',
        type: 'multiple',
        options:  [
        'Happy.',
        'Happy! ',
        'HAPPYYYY',
        '😊😊😊🎉🎉🎉',
        ],
        dimension:  'emojiUsage',
    },
    // Verbosity
    {
        id: 'verbosity_1',
        question:  'Tweet/post lu biasanya sepanjang apa?',
        type: 'scale',
        options: ['Pendek, straight to the point', 'Panjang, detail, thread kalau perlu'],
        dimension: 'verbosityLevel',
    },
    // Interests
    {
        id: 'interests_1',
        question: 'Topik apa yang paling sering lu post tentangnya?',
        type: 'multiple',
        options:  [
        'Tech & Startup',
        'Entertainment & Pop Culture',
        'Personal Life & Daily',
        'Politik & Current Affairs',
        'Hobbies & Gaming',
        'Food & Travel',
        'Fitness & Health',
        'Art & Creative',
        ],
        dimension: 'interests',
    },
    // Writing style
    {
        id: 'style_1',
        question: 'Pilih yang paling mirip gaya nulis lu: ',
        type:  'multiple',
        options:  [
        'Storyteller - suka cerita panjang',
        'Minimalist - singkat padat jelas',
        'Hype beast - excited dan energetic',
        'Philosopher - deep dan thoughtful',
        'Comedian - semua dibuat lucu',
        'Reporter - informatif dan factual',
        ],
        dimension: 'writingStyle',
    },
    // Writing sample
    {
        id: 'sample_1',
        question: 'Coba tulis contoh tweet/post tentang hari Senin: ',
        type:  'text',
    },
];

export async function GET(): Promise<NextResponse<ApiResponse<QuizQuestion[]>>> {
    return NextResponse.json(
        {success: true, data: quizQuestions},
    );
}