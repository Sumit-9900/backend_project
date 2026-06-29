import { Router } from "express";
import { 
    getSubscribedChannels,
    getUserChannelSubscribers,
    toggleSubscription 
} from "../controllers/subscription.controllers.js";
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.route("/channel/:channelId")
.post(toggleSubscription)
.get(getUserChannelSubscribers);

router.route("/subscribed-channels").get(getSubscribedChannels);

export default router;
