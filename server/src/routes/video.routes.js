import express from "express";
import {
  videoUpload,
  watch,
  getVideo,
} from "../controllers/video.controller.js";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder =
      file.fieldname === "thumbnail"
        ? "uploads/thumbnails"
        : "uploads/originals";

    fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
});

const router = express.Router();

//create video routes
router.post(
  "/upload",
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]), //req.file
  videoUpload,
);

router.get("/", getVideo);

router.get("/watch/:id", watch);

export default router;
