import mongoose, {isValidObjectId} from "mongoose";
import {Video} from "../models/video.model.js";
import {Subscription} from "../models/subscription.model.js";
import {Like} from "../models/like.model.js";
import asyncHandler from "../utils/async_handler.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import { User } from "../models/user.model.js";

const getChannelStats = asyncHandler(async (req, res) => {
    const { channelId } = req.params;

    if(!isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid or missing channel id!");
    }

    const user = await User.findById(channelId);

    if(!user) {
        throw new ApiError(404, "Channel not found!");
    }

    const [result, subscribersCount] = await Promise.all([
        Video.aggregate([
            {
                $match: {
                    owner: new mongoose.Types.ObjectId(channelId)
                }
            },
            {
                $lookup: {
                    from: "likes",
                    foreignField: "video",
                    localField: "_id",
                    as: "likes"
                }
            },
            {
                $group: {
                    _id: null,
                    videosCount: {
                        $sum: 1
                    },
                    totalVideoViews: {
                        $sum: "$views"
                    },
                    totalVideoLikes: {
                        $sum: {
                            $size: "$likes"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    videosCount: 1,
                    totalVideoViews: 1,
                    totalVideoLikes: 1
                }
            }
        ]),
        Subscription.countDocuments(
            {
                channel: channelId
            }
        )
    ]);

    const channelStats = result[0] || {
        videosCount: 0,
        totalVideoViews: 0,
        totalVideoLikes: 0
    };

    return res
    .status(200)
    .json(new ApiResponse(
        200, 
        "Channel stats fetched successfully!", 
        {
            ...channelStats,
            subscribersCount
        }
    ));
})

const getChannelVideos = asyncHandler(async (req, res) => {
    const { channelId } = req.params;

    if(!isValidObjectId(channelId)) {
        throw new ApiError(400, "Channel Id is missing or invalid!");
    }

    const channel = await User.findById(channelId);

    if(!channel) {
        throw new ApiError(404, "Channel not found!");
    }

    const channelVideos = await Video.find(
        {
            owner: channelId,
            isPublished: true
        }
    ).sort({ createdAt: -1 });

    return res
    .status(200)
    .json(new ApiResponse(200, "Channel Videos fetched successfully!", channelVideos));
})

export {
    getChannelStats, 
    getChannelVideos
}
    