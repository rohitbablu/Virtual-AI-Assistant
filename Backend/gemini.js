
import { GoogleGenAI } from "@google/genai"

const defaultModel = "gemini-3.5-flash-lite"

const supportedIntents = [
    "general",
    "google_search",
    "youtube_search",
    "youtube_play",
    "get_time",
    "get_date",
    "get_day",
    "get_month",
    "calculator_open",
    "instagram_open",
    "facebook_open",
    "weather-show",
    "open_app",
    "close_app"
    
]

const supportedApps = [
    "whatsapp",
    "spotify",
    "vscode",
    "chrome",
    "notepad",
    "calculator",
    "camera_open"
]

const getAI = () => {
    const apiKey = process.env.GEMINI_API_KEY?.trim()

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured")
    }

    return new GoogleGenAI({ apiKey })
}

// 1. ASSISTANT COMMAND PROCESSING
const geminiResponse = async (command, assistantName, userName) => {

    if (typeof command !== "string" || !command.trim()) {
        throw new TypeError("A non-empty voice command is required")
    }

    const name = typeof assistantName === "string" && assistantName.trim()
        ? assistantName.trim()
        : "your virtual assistant"

    const creator = typeof userName === "string" && userName.trim()
        ? userName.trim()
        : "the user"

    const ai = getAI()

    const result = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL?.trim() || defaultModel,

        contents: command.trim(),

        config: {
            responseMimeType: "application/json",

            systemInstruction: `
You are ${name}, a helpful voice assistant created by ${creator}.

Classify the user's command using exactly one of these intent types:
${supportedIntents.join(", ")}.

Supported desktop applications:
${supportedApps.join(", ")}.

Return only valid JSON.

For normal commands, return exactly:
"type", "userInput", "response".

For desktop application commands, return exactly:
"type", "appName", "userInput", "response".

DESKTOP APPLICATION RULES:

1. Opening an application means type "open_app".
2. Closing an application means type "close_app".
3. appName must be exactly one of:
   ${supportedApps.join(", ")}.
4. Never invent an application name.
5. Unsupported applications must use type "general".
6. Never claim an application has opened or closed before execution.

CAMERA COMMAND RULES:

1. If the user says:
   - Open camera.
   - Start camera.
   - Turn on camera.
   - Launch camera.
   - I want to use my camera.
   - Show my webcam.

   Return type "camera_open".

2. Camera is an internal page of this assistant.
3. Do not classify camera as "open_app".
4. Do not return an external desktop application name.
5. Return exactly this JSON structure:

{
    "type": "camera_open",
    "userInput": "",
    "response": "Opening your camera."
}

CAMERA EXAMPLES:

User: Open camera
{
    "type": "camera_open",
    "userInput": "",
    "response": "Opening your camera."
}

User: Jarvis, start my webcam
{
    "type": "camera_open",
    "userInput": "",
    "response": "Starting your camera."
}

User: Turn on camera
{
    "type": "camera_open",
    "userInput": "",
    "response": "Opening your camera."
}

DESKTOP APPLICATION EXAMPLES:

User: Open Spotify
{
    "type": "open_app",
    "appName": "spotify",
    "userInput": "Spotify",
    "response": "Opening Spotify for you."
}

User: Open WhatsApp
{
    "type": "open_app",
    "appName": "whatsapp",
    "userInput": "WhatsApp",
    "response": "Opening WhatsApp for you."
}

User: Open VS Code
{
    "type": "open_app",
    "appName": "vscode",
    "userInput": "VS Code",
    "response": "Opening Visual Studio Code for you."
}

User: Close Chrome
{
    "type": "close_app",
    "appName": "chrome",
    "userInput": "Chrome",
    "response": "Closing Chrome for you."
}

OTHER COMMAND RULES:

- Remove the assistant's name from userInput.
- For searches, include only search terms in userInput.
- Give a short, natural spoken response.
- Answer general questions directly.
- Never claim an action was performed if it was not.
`
        }
    })

    const responseText = result.text?.trim()

    if (!responseText) {
        throw new Error("Gemini returned an empty response")
    }

    return responseText
}


// 2. AUDIO TRANSCRIPTION
export const transcribeAudio = async (audioBase64, mimeType) => {

    if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
        throw new TypeError("Audio data is required")
    }

    if (typeof mimeType !== "string" || !mimeType.startsWith("audio/")) {
        throw new TypeError("A valid audio MIME type is required")
    }

    const ai = getAI()

    const result = await ai.models.generateContent({
        model: process.env.GEMINI_AUDIO_MODEL?.trim() ||
            process.env.GEMINI_MODEL?.trim() ||
            "gemini-2.5-flash",

        contents: [
            {
                role: "user",
                parts: [
                    {
                        text: `
Transcribe the user's speech accurately.

Rules:
1. Return only the spoken words.
2. Do not answer the spoken question.
3. Do not add explanations.
4. Preserve the language spoken by the user.
5. Do not invent words if the audio is unclear.
`
                    },
                    {
                        inlineData: {
                            mimeType,
                            data: audioBase64
                        }
                    }
                ]
            }
        ]
    })

    const transcript = result.text?.trim()

    if (!transcript) {
        throw new Error("Gemini could not transcribe the audio")
    }

    return transcript
}

export default geminiResponse
