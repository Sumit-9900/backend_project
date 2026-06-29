import mongoose, {isValidObjectId} from "mongoose";
import ApiError from "../utils/api_error.js";
import ApiResponse from "../utils/api_response.js";
import asyncHandler from "../utils/async_handler.js";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";

const createPlaylist = asyncHandler(async (req, res) => {
    const {name, description} = req.body;

    if(!name?.trim()) {
        throw new ApiError(400, "Playlist name is requried!");
    }

    const playlist = await Playlist.create({
        name: name.trim(),
        description: description?.trim() || null,
        owner: req.user._id
    });

    if(!playlist) {
        throw new ApiError(500, "Failed to create playlist!");
    }

    return res
    .status(201)
    .json(new ApiResponse(201, "Playlist created successfully!", playlist));
})

const getUserPlaylists = asyncHandler(async (req, res) => {
    const {userId} = req.params;

    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "User Id is missing or invalid!");
    }
    
    const playlists = await Playlist.find({
        owner: userId
    }).sort({ createdAt: -1 });

    return res
    .status(200)
    .json(new ApiResponse(200, "User Playlists fetched successfully!", playlists));
})

const getPlaylistById = asyncHandler(async (req, res) => {
    const {playlistId} = req.params;

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Playlist Id is missing or invalid!");
    }

    const playlist = await Playlist.findOne({
        _id: playlistId
    });

    if(!playlist) {
        throw new ApiError(404, "Playlist not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Playlist fetched successfully!", playlist));
})

const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const {playlistId, videoId} = req.params;

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Playlist Id is missing or invalid!");
    }

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!");
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        }, 
        {
            $addToSet: {
                videos: videoId
            }
        },
        {
            new: true
        }
    );

    if(!updatedPlaylist) {
        throw new ApiError(404, "Playlist not found or not authorized to add the video!")
    }

    return res
    .status(200)
    .json(new ApiResponse(200, `Video added successfully to ${updatedPlaylist.name} playlist!`, updatedPlaylist));
})

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const {playlistId, videoId} = req.params;

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Playlist Id is missing or invalid!");
    }

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Video Id is missing or invalid!");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found!");
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $pull: {
                videos: videoId
            }
        },
        {
            new: true
        }
    );

    if(!updatedPlaylist) {
        throw new ApiError(404, "Playlist not found or not authorized to remove the video!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, `Video removed successfully from ${updatedPlaylist.name} playlist!`, updatedPlaylist));
})

const deletePlaylist = asyncHandler(async (req, res) => {
    const {playlistId} = req.params;

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Playlist Id is missing or invalid!");
    }

    const deletedPlaylist = await Playlist.findOneAndDelete(
        {
            _id: playlistId,
            owner: req.user._id
        }
    );

    if(!deletedPlaylist) {
        throw new ApiError(404, "Playlist not found or you are not authorized to delete it!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Playlist deleted successfully!", {}));
})

const updatePlaylist = asyncHandler(async (req, res) => {
    const {playlistId} = req.params;
    const {name, description} = req.body;

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Playlist Id is missing or invalid!");
    }

    if(!(name || description)) {
        throw new ApiError(400, "Any one of the field is required to update playlist!");
    }

    const updatedFields = {};

    if(name?.trim()) {
        updatedFields.name = name.trim();
    }

    if(description?.trim()) {
        updatedFields.description = description.trim();
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $set: updatedFields
        },
        {
            new: true
        }
    );

    if(!updatedPlaylist) {
        throw new ApiError(404, "Playlist not found or not authorized to update it!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Playlist updated successfully!", updatedPlaylist))
})

export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}
