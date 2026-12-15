import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../dbconfig/dbconfig.js";
import videoModel from "../models/video.model.js";
import userModel from "../models/user.model.js";

const SAMPLE_STREAMS = [
  "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  "https://test-streams.mux.dev/tos_ism/tos.m3u8",
  "https://bitmovin-a-akamaihd.net/content/MI201109210084_1/m3u8s/f08e80da-bf1d-4eef-889f-f7f57eae39af.m3u8",
];

const TOPICS = [
  "Node.js & Express Backend",
  "FFmpeg Video Transcoding",
  "React Hooks Deep Dive",
  "MongoDB Aggregation Pipelines",
  "HLS Adaptive Streaming",
  "System Design Basics",
  "JavaScript Async Patterns",
  "CSS Grid & Flexbox Layouts",
  "Linux & Terminal Productivity",
  "Docker for Beginners",
];

const FORMATS = [
  "Full Crash Course",
  "Step-by-Step Tutorial",
  "Real-World Project Build",
  "Common Mistakes Explained",
  "Under the Hood",
  "Quick Tips & Tricks",
  "Production Best Practices",
  "Live Debugging Session",
  "Architecture Walkthrough",
  "Complete Guide",
];

async function seedVideos() {
  await connectDB();

  const existingUser = await userModel.findOne();
  const userId = existingUser?._id ?? new mongoose.Types.ObjectId();

  const videos = [];
  for (let i = 1; i <= 200; i++) {
    const topic = TOPICS[(i - 1) % TOPICS.length];
    const format = FORMATS[Math.floor((i - 1) / TOPICS.length) % FORMATS.length];
    const episode = Math.floor((i - 1) / 100) + 1;

    videos.push({
      userId,
      title: `${topic} — ${format} #${i}`,
      description: `Episode ${episode} · ${topic}: ${format}. Sample HLS stream for testing infinite scroll and adaptive playback.`,
      thumbnail: `https://picsum.photos/seed/stream-video-${i}/640/360`,
      video: SAMPLE_STREAMS[(i - 1) % SAMPLE_STREAMS.length],
    });
  }

  const inserted = await videoModel.insertMany(videos);
  console.log(`Inserted ${inserted.length} sample videos.`);

  await mongoose.disconnect();
}

seedVideos().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
