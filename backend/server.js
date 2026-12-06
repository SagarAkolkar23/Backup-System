import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import authRouter from "./module/accounts/routes/index.js"
dotenv.config()
const app = express()


app.use(
    cors({

}))

app.use(express.json())

const V1Router = express.Router()
V1Router.use("/auth", authRouter)
app.use("/api/v1", V1Router);

const PORT = process.env.PORT

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started at http://localhost:${PORT}`)
})