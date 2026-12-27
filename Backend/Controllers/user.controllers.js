
import geminiResponse, { transcribeAudio } from "../gemini.js"
import User from "../models/user.model.js"
import { v2 as cloudinary } from "cloudinary"
import moment from "moment"


// Get current user
export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password")

        if (!user) {
            return res.status(404).json({
                message: "user not found"
            })
        }

        return res.status(200).json(user)

    } catch (error) {
        console.error("Get current user error:", error)

        return res.status(500).json({
            message: "get current user error"
        })
    }
}


// Update assistant name and image
export const updateAssistant = async (req, res) => {
    try {
        const { assistantName, assistantImage } = req.body

        if (
            typeof assistantName !== "string" ||
            !assistantName.trim() ||
            typeof assistantImage !== "string" ||
            !assistantImage.trim()
        ) {
            return res.status(400).json({
                message: "assistant name and image are required"
            })
        }

        const user = await User.findByIdAndUpdate(
            req.userId,
            {
                $set: {
                    assistantName: assistantName.trim(),
                    assistantImage: assistantImage.trim()
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password")

        if (!user) {
            return res.status(404).json({
                message: "user not found"
            })
        }

        return res.status(200).json(user)

    } catch (error) {
        console.error("Update assistant error:", error)

        return res.status(500).json({
            message: "update assistant error"
        })
    }
}


// Upload assistant image
export const uploadAssistantImage = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            message: "image file is required"
        })
    }

    try {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET
        })

        const uploadedImage = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
                {
                    folder: "virtual-assistant",
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) return reject(error)

                    if (!result?.secure_url) {
                        return reject(
                            new Error("Image upload returned no URL")
                        )
                    }

                    resolve(result.secure_url)
                }
            ).end(req.file.buffer)
        })

        return res.status(201).json({
            assistantImage: uploadedImage
        })

    } catch (error) {
        console.error("Image upload error:", error)

        return res.status(502).json({
            message: "assistant image upload error"
        })
    }
}


// NEW: Transcribe recorded audio using Gemini

// Transcribe recorded audio using Gemini
export const transcribeVoice = async (req, res) => {
    try {
        // Check uploaded audio file
        if (!req.file) {
            return res.status(400).json({
                message: "Audio file is required"
            })
        }

        // Validate audio MIME type
        if (!req.file.mimetype.startsWith("audio/")) {
            return res.status(400).json({
                message: "Invalid audio file format"
            })
        }

        // Convert audio buffer into Base64
        const audioBase64 = req.file.buffer.toString("base64")

        // Remove codec information from MIME type
        const mimeType = req.file.mimetype.split(";")[0]

        // Send audio to Gemini
        const transcript = await transcribeAudio(
            audioBase64,
            mimeType
        )

        if (!transcript) {
            return res.status(502).json({
                message: "Gemini could not transcribe the audio"
            })
        }

        return res.status(200).json({
            success: true,
            transcript
        })

    } catch (error) {
        console.error("Audio transcription error:", error)

        return res.status(500).json({
            message: error.message || "Audio transcription failed"
        })
    }
}



// Ask Jarvis Assistant
export const askToAssistant = async (req, res) => {
    try {
        const { command } = req.body

        if (typeof command !== "string" || !command.trim()) {
            return res.status(400).json({
                message: "A voice command is required"
            })
        }

        const user = await User.findById(req.userId)

        if (!user) {
            return res.status(404).json({
                message: "user not found"
            })
        }

        const userName = user.name
        const assistantName = user.assistantName

        // Generate Gemini response
        const result = await geminiResponse(
            command.trim(),
            assistantName,
            userName
        )

        if (typeof result !== "string") {
            return res.status(502).json({
                message: "Gemini returned an invalid response"
            })
        }

        const jsonMatch = result.match(/{[\s\S]*}/)

        if (!jsonMatch) {
            return res.status(502).json({
                message: "Gemini returned an invalid response"
            })
        }

        const gemResult = JSON.parse(jsonMatch[0])
        const type = gemResult.type

        if (
            typeof gemResult.response !== "string" ||
            !gemResult.response.trim()
        ) {
            return res.status(502).json({
                message: "Invalid assistant response"
            })
        }

        // Save actual user command in history
        user.history.push(command.trim())
        await user.save()

        switch (type) {

            case "get_date":
            case "get-date":
                return res.status(200).json({
                    type,
                    userInput: gemResult.userInput,
                    response: `Current date is ${moment().format("YYYY-MM-DD")}`
                })


            case "get_time":
            case "get-time":
                return res.status(200).json({
                    type,
                    userInput: gemResult.userInput,
                    response: `Current time is ${moment().format("hh:mm A")}`
                })


            case "get_day":
            case "get-day":
                return res.status(200).json({
                    type,
                    userInput: gemResult.userInput,
                    response: `Today is ${moment().format("dddd")}`
                })


            case "get_month":
            case "get-month":
                return res.status(200).json({
                    type,
                    userInput: gemResult.userInput,
                    response: `This month is ${moment().format("MMMM")}`
                })


            // Open and close Windows applications
            case "open_app":
            case "close_app": {
                const allowedApps = [
                    "whatsapp",
                    "spotify",
                    "vscode",
                    "chrome",
                    "notepad",
                    "calculator"
                ]

                const appName = gemResult.appName?.toLowerCase()

                if (!allowedApps.includes(appName)) {
                    return res.status(400).json({
                        message: "Invalid application name"
                    })
                }

                return res.status(200).json({
                    type,
                    appName,
                    userInput: gemResult.userInput,
                    response: gemResult.response
                })
            }


            case "google_search":
            case "youtube_search":
            case "youtube_play":
            case "general":
            case "calculator_open":
            case "instagram_open":
            case "facebook_open":
            case "weather-show":
                return res.status(200).json({
                    type,
                    userInput: gemResult.userInput,
                    response: gemResult.response
                })


            default:
                return res.status(400).json({
                    response: "I didn't understand that command."
                })
        }

    } catch (error) {
        console.error("Ask assistant error:", error)

        return res.status(500).json({
            message: "ask assistant error"
        })
    }
}
