import { ai } from "../lib/ai";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
                const text=res.text?.trim()
                // console.log(`Used model: ${model}`);
                if(!text){
                    throw new Error("Gemini returned Empty response");

                }
                return {text,model};
            } catch (error) {
                // Depending on the SDK version, the status code may be in error.status or error.code
                const status = error.status ?? error.code;

                if (status === 404) {
                    console.warn(`${model} not available for this key, skipping`);
                    break; // next model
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

export const generatereferralMessage=async({
    profileName,
    profileRole,
    profileCompany,
    profileText,
    jobDescription,
    resumeContent,
    messageType
})=>{
    const prompt=`You are an expert Profesonal carrer assistant
    your task is to write a prrsonalize profesonnal message.
    CANDIDATE RESUME:
      ${resumeContent || "not provided"}
      RECIPIENT INFORMATION:
      Name:${profileName || "not provided"}
      Role:${profileRole|| "not provided"}
      Company:${profileCompany || "not provided"}
      
      RECIPIENT PROFILE::
      ${profileText || "Not provided"}
      
      JOB DESCRIPTION:
      ${jobDescription || "Not Provided"}
      MESSAGE TYPE:
      ${messageType}
      INSTRUCTIONS:
1. Write a natural and personalized message.
2. Use the candidate's real skills and experience from the resume.
3. Connect the candidate's background with the recipient or job.
4. Never invent experience, skills, achievements or qualifications.
5. Avoid generic AI-sounding phrases.
6. Keep the message concise and professional.
7. Do not include explanations or commentary.
8. Return only the final message.
`;
 try {
    const result=await generateWithFallback(prompt)
    return{
        generatedText:result.text,
        aiModel:result.model
    }
 } catch (error) {
    console.error("referal generation error",error.message)
     throw new Error("Failed to generate referral message");
    
 }
}