import express from "express"
import {signup, Login, Logout} from "../Controllers/auth.controllers.js"

const authRouter = express.Router()

authRouter.post("/signup",signup)
authRouter.post("/signin",Login)
authRouter.get("/logout",Logout)
export default authRouter