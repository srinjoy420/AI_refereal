import { prisma } from "../lib/db.js"
import { generatereferralMessage } from "../services/ai.service.js"

const VALID_MESSAGE_TYPES = [
    "REFERRAL",
    "HR_OUTREACH",
    "EMAIL",
    "FOLLOW_UP",
]

export const generateReferal = async (req, res) => {
    try {
        const userId = req.user.id
        const {
            profileName,
            profileRole,
            profileCompany,
            profileText,
            jobDescription,
            messageType
        } = req.body
        if (!profileText || !messageType) {
            return res.status(400).json({
                success: false,
                message: "profile information are required"
            })
        }
        if (VALID_MESSAGE_TYPES.includes(messageType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message type"
            })
        }
        // fetch user resume
        const resume = await prisma.resume.findUnique({
            where: { userId }
        })
        if (!resume) {
            return res.status(400).json({
                message: "Please upload your resume",
                success: false
            })
        }
        // generate message using gemini
        const result = await generatereferralMessage({
            profileName,
            profileRole,
            profileCompany,
            profileText,
            jobDescription,
            resumeContent: resume.content,
            messageType
        })
        const { generatedText } = result
        if (!generatedText.trim()) {
            throw new Error("Ai returned an empty response")
        }
        const saveedMessage = await prisma.generatedMessage.create({
            data: {
                userId,
                profileName,
                profileRole,
                profileCompany,
                profileText,
                jobDescription,
                messageType, generatedText
            }
        })
        return res.status(201).json({
            success: true,
            message: "Referal Message generated Succesfully",
            data: saveedMessage
        })
    } catch (error) {
        console.error("Generate referral error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to generate referral message.",
        });

    }
}