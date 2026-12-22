import jwt from "jsonwebtoken";
import videoModel from "../models/video.model.js";
// import userModel from "../models/user.model.js";
// import uploadFile from "../services/imagekit.service.js";
import {
  generateThumbnail,
  transcodeToHLS,
} from "../services/ffmpeg.service.js";
import mongoose from "mongoose";
import path from "node:path";

const secretKey = process.env.JWT_SECRET;

async function videoUpload(req, res) {
  const logToken = req.cookies._SECURE_LOGIN;
  let decode = {};

  if (!logToken) {
    return res.status(401).json({ msg: "Please, Login your account" });
  }

  try {
    decode = jwt.verify(logToken, secretKey);
  } catch (err) {
    return res.status(401).json({ msg: "Unauthorized" });
  }

  try {
    const { title, description } = req.body;
    const userId = decode.id;
    const videoId = new mongoose.Types.ObjectId();
    const videoFile = req.files?.video?.[0];
    const thumbnailFile = req.files?.thumbnail?.[0]; // get file from user using multer
    const streamDir = path.join("uploads", "streams", videoId.toString());

    if (!videoFile) {
      return res.status(400).json({ msg: "Video file is required" });
    }

    await transcodeToHLS(videoFile.path, streamDir);

    let thumbnailUrl;
    if (thumbnailFile) {
      thumbnailUrl = `/uploads/thumbnails/${thumbnailFile.filename}`;
    } else {
      const thumbFilename = `thumbnail_${Date.now()}.jpg`;
      const thumbPath = path.join("uploads", "thumbnails", thumbFilename);
      await generateThumbnail(videoFile.path, thumbPath);
      thumbnailUrl = `/uploads/thumbnails/${thumbFilename}`;
    }

    const videoUrl = `/uploads/streams/${videoId.toString()}/master.m3u8`;

    const video = await videoModel.create({
      //upload data into db
      _id: videoId,
      userId,
      title,
      description,
      thumbnail: thumbnailUrl,
      video: videoUrl,
    });

    console.log(video);

    res.status(201).json({ msg: "Video uploaded", video });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ msg: "Video processing failed" });
  }
}

function toAbsoluteUrl(req, url) {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${req.protocol}://${req.get("host")}${url}`;
}

async function getVideo(req, res) {
  try {
    const rawExclude = req.query.exclude;
    const excludeIds = rawExclude
      ? String(rawExclude)
          .split(",")
          .filter((id) => mongoose.isValidObjectId(id))
          .map((id) => new mongoose.Types.ObjectId(id))
      : [];

    const pipeline = [];
    if (excludeIds.length > 0) {
      pipeline.push({ $match: { _id: { $nin: excludeIds } } });
    }
    pipeline.push(
      { $sample: { size: 6 } },
      { $project: { _id: 1, title: 1, thumbnail: 1 } },
    );

    const videos = await videoModel.aggregate(pipeline);

    const formatted = videos.map((v) => ({
      ...v,
      thumbnail: toAbsoluteUrl(req, v.thumbnail),
    }));

    res.status(200).json(formatted);
  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Failed to fetch videos" });
  }
}

async function watch(req, res) {
  try {
    const { v: id } = req.query;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ msg: "Invalid video id" });
    }

    const video = await videoModel.findById(id);
    if (!video) {
      return res.status(404).json({ msg: "Video not found" });
    }

    return res.status(200).json({
      _id: video._id,
      title: video.title,
      description: video.description,
      thumbnail: toAbsoluteUrl(req, video.thumbnail),
      video: toAbsoluteUrl(req, video.video),
      streamUrl: toAbsoluteUrl(req, video.video),
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ msg: "Failed to load video" });
  }
}

export { videoUpload, getVideo, watch };
