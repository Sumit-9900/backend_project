import mongoose, { isValidObjectId } from "mongoose";
import {Tweet} from "../models/tweet.model.js";
import {User} from "../models/user.model.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import asyncHandler from "../utils/async_handler.js";

const createTweet = asyncHandler(async (req, res) => {
    const {content} = req.body;

    if(!content?.trim()) {
        throw new ApiError(400, "Content is required!")
    }

    const createdTweet = await Tweet.create(
        {
            owner: req.user._id,
            content: content.trim()
        }
    );

    if(!createdTweet) {
        throw new ApiError(500, "Failed to add tweet!")
    }

    return res
    .status(201)
    .json(new ApiResponse(201, "Tweet created successfully!", createdTweet));
})

const getUserTweets = asyncHandler(async (req, res) => {
    const {userId} = req.params;

    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "User Id is missing or invalid!");
    }

    const tweets = await Tweet.find({
        owner: userId
    });

    return res
    .status(200)
    .json(new ApiResponse(200, "Tweets fetched successfully!", tweets));
})

const updateTweet = asyncHandler(async (req, res) => {
    const {tweetId} = req.params;
    const {content} = req.body;

    if(!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Tweet Id is missing or invalid!");
    }

    if(!content?.trim()) {
        throw new ApiError(400, "Content is required!")
    }

    const updatedTweet = await Tweet.findOneAndUpdate(
        {
            _id: tweetId,
            owner: req.user._id
        },
        {
            content: content.trim()
        },
        {
            new: true
        }
    );

    if(!updatedTweet) {
        throw new ApiError(404, "Tweet not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Tweet updated successfully!", updatedTweet));
})

const deleteTweet = asyncHandler(async (req, res) => {
    const {tweetId} = req.params;

    if(!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Tweet Id is missing or invalid!");
    }

    const deletedTweet = await Tweet.findOneAndDelete(
        {
            _id: tweetId,
            owner: req.user._id
        }
    );

    if(!deletedTweet) {
        throw new ApiError(404, "Tweet not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Tweet deleted successfully!"));
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}
