import { Router } from "express";
import { 
    registerUser, 
    loginUser, 
    logoutUser, 
    regenerateRefreshAndAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
} from "../controllers/user.controllers.js";
import { upload } from '../middlewares/multer.middleware.js';
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/register").post(
    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }
    ]),
    registerUser
);

router.route("/login").post(loginUser);

// secured routes ---
//                  |
//                  v
router.route("/logout").post(verifyJWT, logoutUser);

router.route("/refresh-token").post(regenerateRefreshAndAccessToken);

router.route("/change-password").patch(verifyJWT, changeCurrentPassword);

router.route("/get-user").get(verifyJWT, getCurrentUser);

router.route("/update-account").patch(verifyJWT, updateAccountDetails);

router.route("/update-avatar").patch(verifyJWT, upload.single("avatar"), updateUserAvatar);

router.route("/update-cover-image").patch(verifyJWT, upload.single("coverImage"), updateUserCoverImage)

router.route("/get-channel-details/:userName").get(verifyJWT, getUserChannelProfile);

router.route("/get-watch-history").get(verifyJWT, getWatchHistory);

export default router;
