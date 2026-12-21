import api from "../../api/axios.js";
import videosstyle from "./GetVideos.module.css";
import Banner from "../../components/Banner/Banner.jsx";
import Error from "../../components/Error/Error.jsx";
import { useState, useEffect, useRef, useCallback } from "react";

let cachedVideos = [];
let cachedHasMore = true;
let cachedScrollY = 0;

export default function GetVideos() {
  const [thumbnails, setThumbnail] = useState(cachedVideos);
  const [errorStatus, setErrorStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(cachedHasMore);

  const bottomRef = useRef(null);
  const isFetchingRef = useRef(false);
  const idsRef = useRef(cachedVideos.map((v) => v._id));
  const mountedRef = useRef(true);

  const fetchVideos = useCallback(() => {
    if (isFetchingRef.current || !hasMore) return;
    isFetchingRef.current = true;
    setLoading(true);
    setErrorMessage("");

    const exclude = idsRef.current.join(",");
    api
      .get("/", {
        params: exclude ? { exclude } : undefined,
        timeout: 10000,
      })
      .then((res) => {
        if (!mountedRef.current) return;
        const incoming = res.data;
        if (!incoming.length) {
          cachedHasMore = false;
          setHasMore(false);
          return;
        }

        setThumbnail((prev) => {
          const existingIds = new Set(prev.map((v) => v._id));
          const uniqueNew = incoming.filter((v) => !existingIds.has(v._id));
          const next = [...prev, ...uniqueNew];
          cachedVideos = next;
          idsRef.current = next.map((v) => v._id);
          return next;
        });
      })
      .catch((err) => {
        console.error("Video request failed", {
          message: err.message,
          code: err.code,
          url: err.config?.url,
          baseURL: err.config?.baseURL,
          status: err.response?.status,
        });
        if (!mountedRef.current) return;
        if (err.code === "ECONNABORTED") {
          setErrorMessage("Your internet is slow. Please try again.");
        } else if (idsRef.current.length === 0) {
          setErrorStatus(err.response?.status ?? 500);
        } else {
          setErrorMessage("Something went wrong while loading more videos.");
        }
      })
      .finally(() => {
        isFetchingRef.current = false;
        if (mountedRef.current) setLoading(false);
      });
  }, [hasMore]);

  useEffect(() => {
    mountedRef.current = true;
    if (cachedVideos.length === 0) {
      fetchVideos();
    } else if (cachedScrollY > 0) {
      window.scrollTo(0, cachedScrollY);
    }

    const handleScroll = () => {
      cachedScrollY = window.scrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      mountedRef.current = false;
      isFetchingRef.current = false;
      window.removeEventListener("scroll", handleScroll);
    };
  }, [fetchVideos]);

  useEffect(() => {
    const sentinel = bottomRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchVideos();
        }
      },
      { rootMargin: "100px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchVideos, hasMore, thumbnails.length]);

  if (errorStatus && thumbnails.length === 0) {
    return <Error status={errorStatus} />;
  }

  return (
    <div id={videosstyle.videos_container}>
      <div id={videosstyle.videos_subcontainer}>
        {thumbnails.map(({ _id, title, thumbnail }) => {
          return <Banner key={_id} videoId={_id} videoname={title} thumbnail={thumbnail} />;
        })}
      </div>
      <div id={videosstyle.loading_container} ref={bottomRef}/>
      {loading && (
        <p id={videosstyle.loading_msg}>
          Loading more videos...
        </p>
      )}
      {errorMessage && (
        <div id={videosstyle.error_msg}>
          <p>{errorMessage}</p>
          <button onClick={fetchVideos}>Retry</button>
        </div>
      )}
    </div>
  );
}
