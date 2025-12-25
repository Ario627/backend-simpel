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

export async function generatePost (
    personality: Personality,
    request: GeneratePostRequest,
): Promise<string> {
    const config = platformConfigs[request.platform];
    const maxLength = request.maxLength || config.maxLength;

    const personalityContext = `
    Writing Style Context:
    - Formality: ${personality.formalityLevel <= 3 ? 'Very casual, uses slang' : personality.formalityLevel <= 7 ? 'Moderately formal' : 'Very formal, professional tone'}
    - Humor: ${personality.humorLevel <= 3 ? 'Minimal humor' : personality.humorLevel <= 7 ? 'Some humor' : 'Highly humorous'}
    - Sarcasm: ${personality.sarcasmLevel <= 3 ? 'Rarely uses sarcasm' : personality.sarcasmLevel <= 7 ? 'Occasionally sarcastic' : 'Frequently sarcastic'}
    - Emoji: ${personality.emojiUsage <= 3 ? 'Rarely uses emojis' : personality.emojiUsage <= 7 ? 'Uses emojis moderately' : 'Frequently uses emojis'}
    - Length: ${personality.verbosityLevel <= 3 ? 'Short and to the point' : personality.verbosityLevel <= 7 ? 'Balanced length' : 'Detailed and elaborate'}
    - General Style: ${personality.writingStyle}
    - Interests: ${personality.interests.join(', ') || 'General topics'}
    ${personality.personalitySummary ? `- Personality Summary: ${personality.personalitySummary}` : ''}

    Topic to avoid: ${personality.avoidTopics.join(', ') || 'None specified'}
    `.trim();

    const prompt = `You are a social media content creator who writes EXACTLY like this person:
    ${personalityContext}

    Create a ${request.platform} post with these requirements:
    - Platform style: ${config.style}
    - Maximum length: ${maxLength} characters
    ${request.topic ? `- Topic: ${request.topic}` : '- Topic: Choose something relevant to their interests'}
    ${request.mood ? `- Mood: ${request.mood}` : ''}

    IMPORTANT: 
    - Write as if YOU are this person, not about them
    - Match their exact communication style
    - Stay within character limit
    - Make it feel authentic and natural, not AI-generated
    - Don't include hashtags unless they match the person's style
    Output ONLY the post content, nothing else.
    `;

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-5',
            messages: [{role: 'user', content: prompt}],
            max_tokens: 500,
            temperature: 1,
        });
        let content = response.choices[0]?.message?.content || '';

        if(content.length > maxLength) {
            content = content.substring(0, maxLength - 3) + '...';
        }

        return content;
    } catch(error) {
        console.error('Error generating post:', error);
        throw new Error('Failed to generate post');
    }
}

export async function analyzeWritingSample(sample: string): Promise<Partial<Personality>> {
    const prompt = `Analyze this writing sample and rate the following on a scale of 1-10:
  
    "${sample}"

    Respond in this exact JSON format:
    {
    "formalityLevel": <1-10>,
    "humorLevel": <1-10>,
    "sarcasmLevel":  <1-10>,
    "emojiUsage": <1-10>,
    "verbosityLevel": <1-10>,
    "writingStyle": "<brief description>",
    "detectedInterests": ["<interest1>", "<interest2>"]
    }`;

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-5',
            messages: [{role: 'user', content: prompt}],
            max_tokens: 400,
            temperature: 0.7,
        });

        const content = response.choices[0]?.message?.content || '{}';
        return JSON.parse(content)
    } catch(error) {
        console.error('Error analyzing writing sample:', error);
        throw new Error('Failed to analyze writing sample');
    }
}