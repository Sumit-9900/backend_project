import mongoose, {isValidObjectId} from "mongoose";
import asyncHandler from "../utils/async_handler.js";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";


const getAllVideos = asyncHandler(async (req, res) => {
    const { 
        page = 1, 
        limit = 10, 
        query, 
        sortBy = "createdAt", 
        sortType = "desc",
        userId 
    } = req.query

    const filter = {
        isPublished: true
    };   

    if(query) {
        filter.$or = [
            {
                title: {
                    $regex: query,
                    $options: "i"
                }
            },
            {
                description: {
                    $regex: query,
                    $options: "i"
                }
            }
        ];
    }

    if(userId && isValidObjectId(userId)) {
        filter.owner = new mongoose.Types.ObjectId(userId)
    }

    const sortOptions = {};

    if(sortBy) {
        sortOptions[sortBy] = sortType === "asc" ? 1 : -1;
    } else {
        sortOptions.createdAt = -1;
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    // const videos = await Video.find(filter)
    // .populate("owner", "_id fullName email avatar coverImage userName")
    // .sort(sortOptions)
    // .skip((pageNumber - 1) * limitNumber)
    // .limit(limitNumber);

    // const totalVideos = await Video.countDocuments(filter);

    const aggregate = Video.aggregate([
        {
            $match: filter
        },
        {
            $lookup: {
                from: "users",
                foreignField: "_id",
                localField: "owner",
                as: "owner",
                pipeline: [{
                    $project: {
                        _id: 1,
                        userName: 1,
                        fullName: 1,
                        email: 1,
                        avatar: 1,
                        coverImage: 1
                    }
                }]
            }
        },
        {
            $addFields: {
                owner: {
                    $first: "$owner"
                }
            }
        },
        {
            $sort: sortOptions
        }
    ]);

    const videos = await Video.aggregatePaginate(aggregate, {
        page: pageNumber,
        limit: limitNumber,
        customLabels: {
            docs: "videos",
            totalDocs: "totalVideos",
            page: "currentPage"
        }
    });

    return res
    .status(200)
    .json(new ApiResponse(
        200, 
        "Videos fetched successfully!", 
        videos
    ));
})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body

    if(!title || !description) {
        throw new ApiError( 400, "Title or description are required!!!" );
    }

    const videoLocalFilePath = req.files?.video?.[0]?.path;
    const thumbnailLocalFilePath = req.files?.thumbnail?.[0]?.path;

    if(!videoLocalFilePath) {
        throw new ApiError(400, "Video file is required!");
    }

    if(!thumbnailLocalFilePath) {
        throw new ApiError(400, "Thumbnail file is required!");
    }

    const video = await uploadOnCloudinary(videoLocalFilePath);
    
    if(!video) {
        throw new ApiError(500, "Something went wrong while uploading video to cloudinary!");
    }

    const thumbnail = await uploadOnCloudinary(thumbnailLocalFilePath);

    if(!thumbnail) {
        throw new ApiError(500, "Something went wrong while uploading thumbnail to cloudinary!");
    }

    const videoUrl = video.url;
    const duration = video.duration || 0;

    const thumbnailUrl = thumbnail.url;

    const createdVideo = await Video.create(
        {
            video: videoUrl,
            thumbnail: thumbnailUrl,
            title,
            description,
            duration,
            owner: req.user._id
        }
    );

    return res
    .status(201)
    .json(new ApiResponse(200, "Video is uploaded successfully!", createdVideo));
})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    
    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }    

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(500, "Video not found!")
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Video fetched successfully!", video));
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(500, "Video not found!")
    }

    const { title, description } = req.body;
    const thumbnailLocalFilePath = req.files?.thumbnail?.[0]?.path;
    const videoLocalFilePath = req.files?.video?.[0]?.path;

    if(!(title || description || thumbnailLocalFilePath || videoLocalFilePath)) {
        throw new ApiError(400, "Any one of the field is required to update video!");
    }

    const updatedFields = {};

    if(title) {
        updatedFields.title = title;
    }

    if(description) {
        updatedFields.description = description;
    }

    if(thumbnailLocalFilePath) {
        const thumbnailRes = await uploadOnCloudinary(thumbnailLocalFilePath);
        updatedFields.thumbnail = thumbnailRes.url;        
    }

    if(videoLocalFilePath) {
        const videoRes = await uploadOnCloudinary(videoLocalFilePath);
        updatedFields.video = videoRes.url;
        updatedFields.duration = videoRes.duration || 0;
    }

    const updatedVideo = await Video.findByIdAndUpdate(
        videoId, 
        {
            $set: updatedFields
        },
        {
            new: true
        }
    );

    if(!updatedVideo) {
        throw new ApiError(404, "Video not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Video updated successfully!", updatedVideo));
})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    // TODO: Delete thumbnail and video file from cloudinary

    await Video.findByIdAndDelete(videoId);

    return res
    .status(200)
    .json(new ApiResponse(200, "Video deleted successfully!", {}))
})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!")
    }

    video.isPublished = !video.isPublished;
    await video.save();

    return res
    .status(200)
    .json(new ApiResponse(
        200, 
        `Video ${video.isPublished ? "Published Successfully!" : "Unpublished Successfully!"}`, 
        video
    ));
})

const trackVideoView = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!")
    }

    await Promise.all([
        Video.findByIdAndUpdate(
            videoId,
            {
                $inc: {
                    views: 1
                }
            },
            {
                new: true
            }
        ),
        User.findByIdAndUpdate(
            req.user._id,
            {
                $addToSet: {
                    watchHistory: videoId
                }
            },
            {
                new: true
            }
        )
    ]);

    return res
    .status(200)
    .json(new ApiResponse(200, "View tracked successfully!", {}));
});

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
    trackVideoView
}
