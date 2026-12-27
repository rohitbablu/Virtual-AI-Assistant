
import express from "express"
import dotenv from "dotenv"
import connectDB from "./Config/db.js"
import authRouter from "./Routes/auth.routes.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import userRouter from "./Routes/user.routes.js"

dotenv.config()

const app = express()

// CORS configuration
app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://localhost:5174"
    ],
    credentials: true
}))

// Middleware
app.use(express.json())
app.use(cookieParser())

// API routes
app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)

// Health check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Jarvis Backend is running"
    })
})

// Start server
const PORT = process.env.PORT || 8000

const startServer = async () => {
    try {
        await connectDB()

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`)
        })
    } catch (error) {
        console.error("Server startup failed:", error.message)
        process.exit(1)
    }
}

startServer()
