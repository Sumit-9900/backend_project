import { Router } from "express";
import { 
    publishAVideo,
    getAllVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
    trackVideoView
} from "../controllers/video.controllers.js";
import { upload } from "../middlewares/multer.middleware.js";
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/upload-video").post(
    verifyJWT,
    upload.fields([
        {
            name: "video",
            maxCount: 1
        },
        {
            name: "thumbnail", 
            maxCount: 1
        }
    ]),
    publishAVideo
);

router.route("/get-videos").get(getAllVideos);

router.route("/get-video-by-id/:videoId").get(getVideoById);

router.route("/update-video/:videoId").patch(
    verifyJWT,
    upload.fields([
        {
            name: "video",
            maxCount: 1
        },
        {
            name: "thumbnail", 
            maxCount: 1
        }
    ]),
    updateVideo
);

router.route("/delete-video/:videoId").delete(verifyJWT, deleteVideo);

router.route("/toggle-publish-status/:videoId").patch(verifyJWT, togglePublishStatus);

router.route("/:videoId/view").post(verifyJWT, trackVideoView);

export default router;
