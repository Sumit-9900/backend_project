import mongoose, { mongo, Schema } from "mongoose";
import ApiError from "../utils/api_error.js";

const likeSchema = new Schema({
    comment: {
        type: Schema.Types.ObjectId,
        ref: "Comment",
        default: null
    },
    video: {
        type: Schema.Types.ObjectId,
        ref: "Video",
        default: null
    },
    likedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    tweet: {
        type: Schema.Types.ObjectId,
        ref: "Tweet",
        default: null
    }
}, {timestamps: true});

likeSchema.pre("validate", function () {
    const targets = [this.video, this.comment, this.tweet].filter((item) => Boolean(item));

    if(targets.length !== 1) {
        throw new ApiError(400, "A like must belong to exactly one of video, comment, or tweet!");
    }
});

likeSchema.index(
    { video: 1, likedBy: 1 },
    { 
        unique: true,
        partialFilterExpression: {
            video: { $type: "objectId" }
        }
    }
);

likeSchema.index(
    { comment: 1, likedBy: 1 },
    {
        unique: true,
        partialFilterExpression: {
            comment: { $type: "objectId" }
        }
    }
);

likeSchema.index(
    { tweet: 1, likedBy: 1 },
    {
        unique: true,
        partialFilterExpression: {
            tweet: { $type: "objectId" }
        }
    }
);

export const Like = mongoose.model("Like", likeSchema); 
