import mongoose, {isValidObjectId} from "mongoose";
import {User} from "../models/user.model.js";
import { Subscription } from "../models/subscription.model.js";
import asyncHandler from "../utils/async_handler.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";

const toggleSubscription = asyncHandler(async (req, res) => {
    const {channelId} = req.params

    if(!isValidObjectId(channelId)) {
        throw new ApiError(400, "Channel Id is missing or invalid!");
    }

    if(channelId === req.user._id) {
        throw new ApiError(400, "You cannot subscribe to yourself!");
    }

    const channel = await User.findById(channelId);

    if(!channel) {
        throw new ApiError(404, "Channel not found!");
    }

    const alreadySubscribed = await Subscription.findOne(
        {
            channel: channelId,
            subscriber: req.user._id
        }
    );

    if(alreadySubscribed) {
        const unSubscribed = await Subscription.findOneAndDelete(
            {
                channel: channelId,
                subscriber: req.user._id
            }
        );

        if(!unSubscribed) {
            throw new ApiError(500, "Failed to unsubscribe channel!");
        }

        return res
        .status(200)
        .json(new ApiResponse(200, "Channel unsubscribed successfully!"));
    } else {
        const subscribed = await Subscription.create(
            {
                channel: channelId,
                subscriber: req.user._id
            }
        );

        if(!subscribed) {
            throw new ApiError(500, "Failed to subscribe channel!");
        }

        return res
        .status(201)
        .json(new ApiResponse(201, "Channel subscribed successfully!", subscribed));
    }
})

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const {channelId} = req.params

    if(!isValidObjectId(channelId)) {
        throw new ApiError(400, "Channel Id is missing or invalid!");
    }

    const channelSubscribers = await Subscription.aggregate(
        [
            {
                $match: {
                    channel: new mongoose.Types.ObjectId(channelId)
                }
            },
            {
                $lookup: {
                    from: "users",
                    foreignField: "_id",
                    localField: "subscriber",
                    as: "subscriber",
                    pipeline: [
                        {
                            $project: {
                                _id: 1,
                                userName: 1,
                                fullName: 1,
                                email: 1,
                                avatar: 1,

                            }
                        }
                    ]
                }
            },
            {
                $addFields: {
                    subscriber: {
                        $first: "$subscriber"
                    }
                }
            }
        ]
    );

    return res
    .status(200)
    .json(new ApiResponse(200, "Channel Subscribers fetched successfully!", channelSubscribers));
})

// controller to return channel list to which user has subscribed
const getSubscribedChannels = asyncHandler(async (req, res) => {
    const subscribedChannels = await Subscription.find(
        {
            subscriber: req.user._id
        }
    ).populate(
        "channel",
        "_id userName fullName email avatar"
    );

    return res
    .status(200)
    .json(new ApiResponse(200, "Subscribed Channels fetched successfully!", subscribedChannels));
})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}
