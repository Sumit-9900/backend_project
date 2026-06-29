import { Router } from "express";
import { 
    addComment,
    deleteComment,
    getVideoComments, 
    updateComment
} from "../controllers/comment.controllers.js";
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/:videoId").get(getVideoComments);

router.route("/:videoId").post(verifyJWT, addComment);

router.route("/:commentId")
.patch(verifyJWT, updateComment)
.delete(verifyJWT, deleteComment);

export default router;
