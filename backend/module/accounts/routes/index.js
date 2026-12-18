import express from "express"
import validate from "../../../middleware/validation.js"
import loginValidation from "../validation/loginValidation.js"
import { login, logout, register } from "../controller/authController.js"
import registerValidation from "../validation/registerValidation.js"

const router = express.Router()

router.post("/login", validate(loginValidation), login);

router.post("/register", validate(registerValidation), register)

router.post("/logout", logout)

export default router