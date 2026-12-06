import express from "express"
import folderRoute from "./folderRoutes.js"
const router = express.Router()

router.use('/folder', folderRoute)


export default router