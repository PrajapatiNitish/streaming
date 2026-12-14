import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const RENDITIONS = [
  { name: "144p", height: 144, bitrate: "250k", maxrate: "280k", bufsize: "400k", bandwidth: 280000 },
  { name: "240p", height: 240, bitrate: "450k", maxrate: "500k", bufsize: "750k", bandwidth: 500000 },
  { name: "360p", height: 360, bitrate: "800k", maxrate: "856k", bufsize: "1200k", bandwidth: 856000 },
  { name: "720p", height: 720, bitrate: "2500k", maxrate: "2675k", bufsize: "3750k", bandwidth: 2675000 },
  { name: "1080p", height: 1080, bitrate: "5000k", maxrate: "5350k", bufsize: "7500k", bandwidth: 5350000 },
];

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args);
    let stderr = "";

    ffmpeg.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    ffmpeg.on("error", (err) => {
      if (err.code === "ENOENT") {
        return reject(new Error("FFmpeg is not installed or not found in PATH"));
      }
      reject(err);
    });

    ffmpeg.on("close", (code) => {
      if (code === 0) return resolve();
      reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-500)}`));
    });
  });
}

async function generateThumbnail(inputPath, outputPath) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  try {
    await runFfmpeg([
      "-y",
      "-ss", "00:00:01",
      "-i", inputPath,
      "-frames:v", "1",
      "-q:v", "2",
      outputPath,
    ]);
    await fs.access(outputPath);
  } catch {
    // Fallback to the very first frame for videos shorter than 1 second
    await runFfmpeg([
      "-y",
      "-i", inputPath,
      "-frames:v", "1",
      "-q:v", "2",
      outputPath,
    ]);
  }
}

async function transcodeToHLS(inputPath, streamDir) {
  const masterLines = ["#EXTM3U", "#EXT-X-VERSION:3"];

  for (const r of RENDITIONS) {
    const outDir = path.join(streamDir, r.name);
    await fs.mkdir(outDir, { recursive: true });

    await runFfmpeg([
      "-y",
      "-i", inputPath,
      "-vf", `scale=-2:${r.height}`,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-b:v", r.bitrate,
      "-maxrate", r.maxrate,
      "-bufsize", r.bufsize,
      "-c:a", "aac",
      "-b:a", "128k",
      "-hls_time", "4",
      "-hls_playlist_type", "vod",
      "-hls_segment_filename", path.join(outDir, "segment_%03d.ts"),
      "-f", "hls",
      path.join(outDir, "playlist.m3u8"),
    ]);

    masterLines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${r.bandwidth}`);
    masterLines.push(`${r.name}/playlist.m3u8`);
  }

  const masterPath = path.join(streamDir, "master.m3u8");
  await fs.writeFile(masterPath, `${masterLines.join("\n")}\n`, "utf8");
  return masterPath;
}

export { generateThumbnail, transcodeToHLS };
