import express from "express"
import folderRoute from "./folderRoutes.js"
import fileRoute from "./fileRoutes.js";

const router = express.Router()

router.use('/folder', folderRoute)
router.use('/file', fileRoute)


export default router