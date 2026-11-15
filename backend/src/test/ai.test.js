import { ai } from "../lib/ai-service.js";

async function testGemini(){
    try {
        const res=await ai.models.generateContent({
            model:"gemini-3.8-flash",
             contents: "Write a short hello message.",
        })
        console.log("generated message:",res.text)
    } catch (error) {
         console.error("Gemini error:", error.message);
    }
}

testGemini()