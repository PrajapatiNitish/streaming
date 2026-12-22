import bannerstyle from "./Banner.module.css";
import Description from "../Description/Description.jsx";
import Thumbnail from "../Thumbnail/Thumbnail.jsx";
import { Link } from "react-router";

export default function Banner({ videoId, videoname, thumbnail }) {
  return (
    <Link to={`/watch?v=${videoId}`} id={bannerstyle.banner_container}>
      <Thumbnail thumbnail={thumbnail} />

      <Description videoname={videoname} />
    </Link>
  );
}
