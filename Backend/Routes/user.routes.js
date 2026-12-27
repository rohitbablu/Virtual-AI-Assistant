
import express from "express"
import multer from "multer"
import isAuth from "../middlewares/isAuth.js"

import {
    askToAssistant,
    getCurrentUser,
    updateAssistant,
    uploadAssistantImage,
    transcribeVoice
} from "../Controllers/user.controllers.js"

const userRouter = express.Router()

// Image upload configuration
const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
            return callback(new Error("Only image files are allowed"))
        }

        callback(null, true)
    }
})

// Audio upload configuration
const audioUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 15 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith("audio/")) {
            return callback(new Error("Only audio files are allowed"))
        }

        callback(null, true)
    }
})

// Handle image upload errors
const parseAssistantImage = (req, res, next) => {
    imageUpload.single("image")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                message: error.message
            })
        }

        next()
    })
}

// Handle audio upload errors
const parseAudio = (req, res, next) => {
    audioUpload.single("audio")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                message: error.message
            })
        }

        next()
    })
}

// User routes
userRouter.get("/current", isAuth, getCurrentUser)

userRouter.put("/customize", isAuth, updateAssistant)

userRouter.post(
    "/customize/image",
    isAuth,
    parseAssistantImage,
    uploadAssistantImage
)

// Existing Gemini assistant route
userRouter.post("/asktoassistant", isAuth, askToAssistant)

// NEW: Gemini audio transcription route
userRouter.post(
    "/transcribe-audio",
    isAuth,
    parseAudio,
    transcribeVoice
)

export default userRouter
