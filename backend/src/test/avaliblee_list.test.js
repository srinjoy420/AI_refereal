import { ai } from "../lib/ai.js";



async function listModels() {
    const pager = await ai.models.list();
    for await (const model of pager) {
        // Only show models that support generateContent
        if (model.supportedActions?.includes("generateContent")) {
            console.log(model.name, "-", model.displayName);
        }
    }
}

listModels();