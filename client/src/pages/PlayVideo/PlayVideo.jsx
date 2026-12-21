import playvideostyle from "./PlayVideo.module.css";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api from "../../api/axios.js";

export default function PlayVideo() {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setVideo(null);
    setError("");
    api.get(`/watch/${id}`)
      .then(({ data }) => { if (active) setVideo(data); })
      .catch(() => { if (active) setError("This video could not be loaded."); });
    return () => { active = false; };
  }, [id]);

  return (
    <div id={playvideostyle.playvideo_container}>
      <div id={playvideostyle.video_container}>
        {error ? <p>{error}</p> : video ? (
          <>
            <video src={video.streamUrl} poster={video.thumbnail} controls />
            <h1>{video.title}</h1>
            {video.description && <p>{video.description}</p>}
          </>
        ) : <p>Loading video...</p>}
      </div>
      <div id={playvideostyle.video_suggestion_container}>
        <div id={playvideostyle.suggestion}>Suggest more videos</div>
      </div>
    </div>
  );
}
