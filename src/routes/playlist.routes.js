import { Router } from "express";
import { 
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
} from "../controllers/playlist.controllers.js";
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/create-playlist").post(verifyJWT, createPlaylist);

router.route("/user/:userId").get(getUserPlaylists);

router.route("/:playlistId")
.get(getPlaylistById)
.delete(verifyJWT, deletePlaylist)
.patch(verifyJWT, updatePlaylist);

router.route("/add/:playlistId/:videoId").patch(verifyJWT, addVideoToPlaylist);

router.route("/remove/:playlistId/:videoId").patch(verifyJWT, removeVideoFromPlaylist);

export default router;
