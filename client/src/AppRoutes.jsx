import {Route, Routes} from "react-router";

// All pages

import GetVideos from "./pages/GetVideos/GetVideos.jsx";
import Upload from "./pages/Upload/Upload.jsx";
import PlayVideo from "./pages/PlayVideo/PlayVideo.jsx";



export default function AppRoutes() {
    return (
      <Routes>
        <Route path="/" element={<GetVideos />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/watch/:id" element={<PlayVideo />} />
      </Routes>
    );
}
