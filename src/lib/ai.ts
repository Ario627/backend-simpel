import OpenAI from "openai";
import { Personality, GeneratePostRequest } from "@/types";

if(!process.env.OPENAI_API_KEY) {
    throw new Error("Error API AI");
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const platformConfigs = {
    twitter: { maxLength: 280, style: 'concise and punchy' },
    instagram: { maxLength: 2200, style: 'visual and engaging with emojis' },
    linkedin: { maxLength: 3000, style: 'professional yet personable' },
    facebook: { maxLength: 500, style: 'friendly and conversational' },
    threads: { maxLength: 500, style: 'casual and trendy' },
}

export async function generatePersonalitySummary(personality: Personality): Promise<string> {
    const prompt = `Based on these personality traits, create a brief personality summary for content generation: 
  
    - Formality Level: ${personality.formalityLevel}/10 (1=casual, 10=formal)
    - Humor Level: ${personality.humorLevel}/10
    - Sarcasm Level: ${personality.sarcasmLevel}/10
    - Emoji Usage:  ${personality.emojiUsage}/10
    - Verbosity:  ${personality.verbosityLevel}/10
    - Writing Style: ${personality. writingStyle}
    - Interests:  ${personality.interests. join(', ') || 'Not specified'}
  
    Create a 2-3 sentence summary describing this person's writing voice and style.`;
    
    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-5',
            messages: [{role: 'user', content: prompt}],
            max_tokens: 350,
            temperature: 1,
        });
        return response.choices[0]?.message?.content || 'A balance communicator with versatile style';
    } catch(error) {
        console.log('Error generating personality summary:', error);
        return 'A balanced communicator with versatile style';
    }
}

