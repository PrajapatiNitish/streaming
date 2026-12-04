import express from "express";
import {
  videoUpload,
  thumbnail,
  watch,
} from "../controllers/video.controller.js";
import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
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

router.get("/", thumbnail);

router.get("/watch/:id", watch);

export default router;
