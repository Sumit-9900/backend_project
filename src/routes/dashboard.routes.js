import { Router } from "express";
import { 
    getChannelStats, 
    getChannelVideos
} from "../controllers/dashboard.controllers.js";

const router = Router();

router.route("/get-channel-stats/:channelId").get(getChannelStats);

router.route("/get-channel-videos/:channelId").get(getChannelVideos);

export default router;
