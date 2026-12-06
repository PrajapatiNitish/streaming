import jwt from "jsonwebtoken";
import videoModel from "../models/video.model.js";
// import userModel from "../models/user.model.js";
import uploadFile from "../services/imagekit.service.js";
import mongoose, { Mongoose } from "mongoose";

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
    const videoFile = req.files?.video?.[0];
    const thumbnailFile = req.files?.thumbnail?.[0]; // get file from user using multer

    if (!videoFile) {
      return res.status(400).json({ msg: "Video file is required" });
    }

    //ffmpeg -> transcoding (144p, 240p, 360p, ..., 8k)

    const [videoResult, thumbResult] = await Promise.all([
      uploadFile(
        videoFile.buffer.toString("base64"),
        "files/videos",
        `video_${Date.now()}`,
      ),
      thumbnailFile
        ? uploadFile(
            thumbnailFile.buffer.toString("base64"),
            "files/thumbnails",
            `thumb_${Date.now()}`,
          )
        : Promise.resolve(null),
    ]);

    const thumbnail = thumbResult?.url ?? `${videoResult.url}/ik-thumbnail.jpg`;

    const video = await videoModel.create({
      //upload data into db
      userId,
      title,
      description,
      thumbnail: thumbnail,
      video: videoResult.url,
    });

    console.log(video);

    res.status(201).json({ msg: "Video uploaded" });
  } catch (err) {
    console.log(err);
    return res.status(504).json({ msg: "oops" });
  }
}

async function getVideo(req, res) {
  const getVideos = await videoModel.aggregate([
    { $sample: { size: 9 } },
    { $project: { _id: 1, title: 1, thumbnail: 1 } },
  ]);

  res.status(200).json(getVideos);
}

async function watch(req, res) {
  try {
    const { id } = req.param;
    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ msg: "Invalid video id" });
    }

    const video = await videoModel.findById(id);
    if (!video) {
      res.status(404).json({ msg: "Video not found" });
    }

    return res.status(200).json({
      _id: video._id,
      title: video.title,
      description: video.description,
      video: video.video,
      streamUrl: `${video.video}/ik-master.m3u8?tr=sr-360_480_720`,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ msg: "Failed to laod video" });
  }
}

export { videoUpload, getVideo, watch };
