import {GoogleGenAI} from "@google/genai"
import dotenv from "dotenv"
dotenv.config()

if(!process.env.GEMINI_API_KEY){
    throw new Error("Message cant find or invalid api key")
}

export const ai=new GoogleGenAI({
    apiKey:process.env.GEMINI_API_KEY
})