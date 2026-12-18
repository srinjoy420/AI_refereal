import { prisma } from "../lib/db.js";
import streamifier from "streamifier";
import cloudinary from "../config/cloudinary.config.js";
import { extractResumeText } from "../services/resumePerser.service.js";

// ---------- helpers ----------

const uploadCloudinary = (fileBuffer, folder = "resumes") => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: "auto" },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );
        streamifier.createReadStream(fileBuffer).pipe(stream);
    });
};

const deleteCloudinary = async (publicId, resourceType) => {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType || "image",
    });
};

const logError = (error) => {
    console.error("ERROR NAME:", error.name);
    console.error("ERROR MESSAGE:", error.message);
    console.error("ERROR STACK:", error.stack);
};

// ---------- controllers ----------

export const uploadResume = async (req, res) => {
    let uploadResult; // declared outside try so the catch block can clean up
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "You are not authenticated, please login first" });
        }
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const resumeContent = await extractResumeText(req.file);

        uploadResult = await uploadCloudinary(req.file.buffer);

        const resume = await prisma.resume.create({
            data: {
                fileUrl: uploadResult.secure_url,
                fileName: req.file.originalname,
                userId,
                publicId: uploadResult.public_id,
                resourceType: uploadResult.resource_type,
                content: resumeContent,
            },
        });

        res.status(201).json({ message: "Resume uploaded successfully", resume });
    } catch (error) {
        // remove the orphaned Cloudinary file if the DB save failed
        if (uploadResult?.public_id) {
            try {
                await deleteCloudinary(uploadResult.public_id, uploadResult.resource_type);
            } catch (cleanupError) {
                console.error("Cloudinary cleanup failed:", cleanupError.message);
            }
        }
        logError(error);
        res.status(500).json({ message: "Failed to upload resume" });
    }
};

export const getResume = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "You are not authenticated, please login first" });
        }

        const resume = await prisma.resume.findUnique({ where: { userId } });
        if (!resume) {
            return res.status(404).json({ message: "Resume not found" });
        }

        res.status(200).json({ message: "Resume fetched successfully", resume });
    } catch (error) {
        logError(error);
        res.status(500).json({ message: "Failed to fetch resume" });
    }
};

export const replaceResume = async (req, res) => {
    let uploadResult; // declared outside try so the catch block can clean up
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "You are not authenticated, please login first" });
        }
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        // 1. extract text from the new file
        const resumeContent = await extractResumeText(req.file);

        // 2. get the existing resume (needed to delete the old Cloudinary file later)
        const existingResume = await prisma.resume.findUnique({ where: { userId } });

        // 3. upload the new file
        uploadResult = await uploadCloudinary(req.file.buffer);

        const data = {
            fileUrl: uploadResult.secure_url,
            fileName: req.file.originalname,
            publicId: uploadResult.public_id,
            resourceType: uploadResult.resource_type,
            content: resumeContent,
        };

        // 4. save to DB (update if it exists, create otherwise)
        const resume = await prisma.resume.upsert({
            where: { userId },
            update: data,
            create: { ...data, userId },
        });

        // 5. only after the DB is updated, delete the old file from Cloudinary
        if (existingResume?.publicId && existingResume.publicId !== uploadResult.public_id) {
            try {
                await deleteCloudinary(existingResume.publicId, existingResume.resourceType);
            } catch (cleanupError) {
                console.error("Old resume cleanup failed:", cleanupError.message);
            }
        }

        res.status(200).json({ message: "Resume replaced successfully", resume });
    } catch (error) {
        // DB save failed after the new file was uploaded -> remove the new file
        if (uploadResult?.public_id) {
            try {
                await deleteCloudinary(uploadResult.public_id, uploadResult.resource_type);
            } catch (cleanupError) {
                console.error("Cloudinary cleanup failed:", cleanupError.message);
            }
        }
        logError(error); // full stack now, so the real cause is visible
        res.status(500).json({ message: "Failed to replace resume" });
    }
};

export const deleteResume = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "You are not authenticated, please login first" });
        }

        const existing = await prisma.resume.findUnique({ where: { userId } });
        if (!existing) {
            // `return` was missing before, which caused a crash on existing.publicId
            return res.status(404).json({ message: "Can't find the resume" });
        }

        if (existing.publicId) {
            await deleteCloudinary(existing.publicId, existing.resourceType);
        }
        await prisma.resume.delete({ where: { userId } });

        res.status(200).json({ message: "Resume deleted successfully" });
    } catch (error) {
        logError(error);
        res.status(500).json({ message: "Failed to delete resume" });
    }
};