import playvideostyle from "./PlayVideo.module.css";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Hls from "hls.js";
import api from "../../api/axios.js";

export default function PlayVideo() {
  const [searchParams] = useSearchParams();
  const { id: paramId } = useParams();
  const id = searchParams.get("v") || paramId;

  const videoRef = useRef(null);
  const [videoState, setVideoState] = useState({
    id: null,
    data: null,
    error: "",
  });

  useEffect(() => {
    if (!id) return;

    let active = true;

    api
      .get("/watch", { params: { v: id } })
      .then(({ data }) => {
        if (active) setVideoState({ id, data, error: "" });
      })
      .catch(() => {
        if (active) {
          setVideoState({
            id,
            data: null,
            error: "This video could not be loaded.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isCurrent = videoState.id === id;
  const video = isCurrent ? videoState.data : null;
  const error = !id ? "No video selected." : isCurrent ? videoState.error : "";

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !video?.streamUrl) return;

    const isHls = video.streamUrl.includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(video.streamUrl);
      hls.attachMedia(videoEl);
      return () => hls.destroy();
    }

    videoEl.src = video.streamUrl;
  }, [video?.streamUrl]);

  return (
    <div id={playvideostyle.playvideo_container}>
      <div id={playvideostyle.video_container}>
        {error ? (
          <p>{error}</p>
        ) : video ? (
          <>
            <video ref={videoRef} poster={video.thumbnail} controls />
            <h1 id={playvideostyle.video_title}>{video.title}</h1>
            {video.description && (
              <p id={playvideostyle.video_description}>{video.description}</p>
            )}
          </>
        ) : (
          <p>Loading video...</p>
        )}
      </div>
      <div id={playvideostyle.video_suggestion_container}>
        <div id={playvideostyle.suggestion}>Suggest more videos</div>
      </div>
    </div>
  );
}
