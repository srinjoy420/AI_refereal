import {GoogleGenAI} from "@google/genai"
import dotenv from "dotenv"
dotenv.config()

if(!process.env.GEMINI_API_KEY){
    throw new Error("Message cant find or invalid api key")
}

export const ai=new GoogleGenAI({
    apiKey:process.env.GEMINI_API_KEY
})

const MODELS = [
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
];

async function generateWithFallback(prompt, retries = 2) {
    for (const model of MODELS) {
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                const res = await ai.models.generateContent({
                    model,
                    contents: prompt,
                });
                console.log(`Used model: ${model}`);
                return res.text;
            } catch (error) {
                // Depending on the SDK version, the status code may be in error.status or error.code
                const status = error.status ?? error.code;

                if (status === 404) {
                    console.warn(`${model} not available for this key, skipping`);
                    break; 
                }

                if (status === 503 || status === 429) {
                    if (attempt === retries) {
                        console.warn(`${model} still busy, trying next model`);
                        break;
                    }
                    const delay = 1000 * 2 ** attempt + Math.random() * 500;
                    console.warn(`${model} busy, retrying in ${Math.round(delay)}ms`);
                    await sleep(delay);
                    continue;
                }

                throw error; // auth errors, bad requests, etc.
            }
        }
    }
    throw new Error("No model was available");
}

