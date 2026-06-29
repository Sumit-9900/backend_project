import mongoose, {isValidObjectId} from "mongoose";
import {Like} from "../models/like.model.js";
import {Video} from "../models/video.model.js";
import {Comment} from "../models/comment.model.js";
import {Tweet} from "../models/tweet.model.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import asyncHandler from "../utils/async_handler.js";

const toggleVideoLike = asyncHandler(async (req, res) => {
    const {videoId} = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!");
    }

    const isVideoLiked = await Like.findOne(
        {
            video: videoId,
            likedBy: req.user._id
        }
    );

    if(isVideoLiked) {
        const disLiked = await Like.findOneAndDelete(
            {
                video: videoId,
                likedBy: req.user._id
            }
        );

        if(!disLiked) {
            throw new ApiError(500, "Failed to dislike the video!");
        }

        return res
        .status(200)
        .json(new ApiResponse(200, "Video disliked successfully!", disLiked));
    } else {
        const liked = await Like.create(
            {
                comment: null,
                video: videoId,
                likedBy: req.user._id,
                tweet: null
            }
        );

        if(!liked) {
            throw new ApiError(500, "Failed to like the video!");
        }

        return res
        .status(201)
        .json(new ApiResponse(201, "Video liked successfully!", liked));
    }
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const {commentId} = req.params

    if(!isValidObjectId(commentId)) {
        throw new ApiError(400, "Comment Id is missing or invalid!");
    }

    const comment = await Comment.findById(commentId);

    if(!comment) {
        throw new ApiError(404, "Comment not found!");
    } 

    const isCommentLiked = await Like.findOne(
        {
            comment: commentId,
            likedBy: req.user._id
        }
    );

    if(isCommentLiked) {
        const disLiked = await Like.findOneAndDelete(
            {
                comment: commentId,
                likedBy: req.user._id
            }
        );

        if(!disLiked) {
            throw new ApiError(500, "Failed to dislike the comment!");
        }

        return res
        .status(200)
        .json(new ApiResponse(200, "Comment disliked successfully!", disLiked));
    } else {
        const liked = await Like.create(
            {
                comment: commentId,
                video: null,
                likedBy: req.user._id,
                tweet: null
            }
        );

        if(!liked) {
            throw new ApiError(500, "Failed to like the comment!");
        }

        return res
        .status(201)
        .json(new ApiResponse(201, "Comment liked successfully!", liked));
    }
})

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params

    if(!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Tweet Id is missing or invalid!");
    }

    const tweet = await Tweet.findById(tweetId);

    if(!tweet) {
        throw new ApiError(404, "Tweet not found!");
    } 

    const isTweetLiked = await Like.findOne(
        {
            tweet: tweetId,
            likedBy: req.user._id
        }
    );

    if(isTweetLiked) {
        const disLiked = await Like.findOneAndDelete(
            {
                tweet: tweetId,
                likedBy: req.user._id
            }
        );

        if(!disLiked) {
            throw new ApiError(500, "Failed to dislike the tweet!");
        }

        return res
        .status(200)
        .json(new ApiResponse(200, "Tweet disliked successfully!", disLiked));
    } else {
        const liked = await Like.create(
            {
                comment: null,
                video: null,
                likedBy: req.user._id,
                tweet: tweetId
            }
        );

        if(!liked) {
            throw new ApiError(500, "Failed to like the tweet!");
        }

        return res
        .status(201)
        .json(new ApiResponse(201, "Tweet liked successfully!", liked));
    }
})

const getLikedVideos = asyncHandler(async (req, res) => {
    const {videoId} = req.query;

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!")
    }

    const videoLikes = await Like.find(
        {
            likedBy: req.user._id,
            video: videoId
        }
    );

    return res
    .status(200)
    .json(new ApiResponse(200, "Video likes fetched successfully!", videoLikes));
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}
