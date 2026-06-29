import mongoose, { isValidObjectId } from "mongoose";
import {Comment} from "../models/comment.model.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import asyncHandler from "../utils/async_handler.js";
import { Video } from "../models/video.model.js";

const getVideoComments = asyncHandler(async (req, res) => {
    const {videoId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!");
    }

    const aggregate = Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup: {
                from: "videos",
                foreignField: "_id",
                localField: "video",
                as: "video",
            }
        },
        {
            $addFields: {
                 video: {
                    $first: "$video"
                }
            }
        },
        {
            $lookup: {
                from: "users",
                foreignField: "_id",
                localField: "owner",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            userName: 1,
                            email: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                owner: {
                    $first: "$owner"
                }
            }
        }
    ]);

    const comments = await Comment.aggregatePaginate(
        aggregate,
        {
            limit: limit,
            page: page,
            customLabels: {
                docs: "comments",
                totalDocs: "totalComments",
                page: "currentPage"
            }
        }
    );

    return res
    .status(200)
    .json(new ApiResponse(200, "Comments fetched successfully!", comments));
})

const addComment = asyncHandler(async (req, res) => {
    const {videoId} = req.params;
    const {content} = req.body;

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    if(!content?.trim()) {
        throw new ApiError(400, "Content is required!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!");
    }

    const comment = await Comment.create(
        {
            content,
            video: videoId,
            owner: req.user._id
        }
    );

    if(!comment) {
        throw new ApiError(500, "Failed to add comment!");
    }

    return res
    .status(201)
    .json(new ApiResponse(201, "Comment added successfully!", comment));
})

const updateComment = asyncHandler(async (req, res) => {
    const {commentId} = req.params;
    const {content} = req.body;

    if(!isValidObjectId(commentId)) {
        throw new ApiError(400, "Comment Id is missing or invalid!");
    }

    if(!content?.trim()) {
        throw new ApiError(400, "Content is required!");
    }

    const updatedContent = await Comment.findOneAndUpdate(
        {
            _id: commentId,
            owner: req.user._id
        },
        {
            $set: {
                content
            }
        },
        {
            new: true
        }
    );

    if(!updatedContent) {
        throw new ApiError(404, "Comment not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Comment updated successfully!", updatedContent));
})

const deleteComment = asyncHandler(async (req, res) => {
    const {commentId} = req.params;

    if(!isValidObjectId(commentId)) {
        throw new ApiError(400, "Comment Id is missing or invalid!");
    }

    const deletedComment = await Comment.findOneAndDelete(
        {
            _id: commentId,
            owner: req.user._id
        }
    );

    if(!deletedComment) {
        throw new ApiError(404, "Comment not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Comment deleted successfully!"));
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
    deleteComment
}
    