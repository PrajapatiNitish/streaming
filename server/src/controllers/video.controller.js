import jwt from "jsonwebtoken";
import videoModel from "../models/video.model.js";
import userModel from "../models/user.model.js";
import { randomUUID } from "node:crypto";
import uploadFile from "../services/imagekit.service.js";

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

async function thumbnail(req, res) {
  let token = req.cookies.token;
  const randomId = randomUUID();

  if (!token) {
    token = jwt.sign(
      {
        id: randomId,
        role: "user",
        msg: "unknown",
      },
      secretKey,
    );

    res.cookie("ROLLOUT_TOKEN", token);
  }

  const randomVideos = await videoModel.aggregate([{ $sample: { size: 9 } }]);

  res.status(200).json(randomVideos);
}

async function watch(req, res) {
  res.status(200).json({
    link: "https://youtube.com",
    name: "panchayat S01 E01",
    description:
      "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Consequuntur facere enim voluptas nesciunt unde quos ut blanditiis ipsum temporibus impedit quisquam eveniet in minima, nam nulla? Quam eum voluptas ipsa.",
  });
}

export { videoUpload, thumbnail, watch };
