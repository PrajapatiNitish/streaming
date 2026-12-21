import thumbnailstyle from "./Thumbnail.module.css"

export default function Thumbnail({thumbnail}) {
  return <img id={thumbnailstyle.thumbnail} src={thumbnail} alt="" />;
}
