import asyncHandler from "../utils/async_handler.js";
import ApiError from '../utils/api_error.js';
import { User } from "../models/user.model.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import ApiResponse from "../utils/api_response.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const generateRefreshAndAccessToken = async (userId) => {
    try {
        const user = await User.findById(userId);

        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        user.save({ validateBeforeSave: true });
    
        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating referesh and access token");
    }
}

const registerUser = asyncHandler( async (req, res) => {
    // get user details from frontend
    // validation - not empty
    // check if user already exists: username, email
    // check for images, check for avatar
    // upload them to cloudinary, avatar
    // create user object - create entry in db
    // remove password and refresh token field from response
    // check for user creation
    // return res

    const { userName, email, fullName, password } = req.body;

    // console.log("Req Body:", req.body);

    // console.log(`userName: ${userName}, email: ${email}, fullName: ${fullName}, password: ${password}`);

    if([userName, email, fullName, password].some(
        (field) => !field || field.trim() === "")) {
            throw new ApiError(400, "All fields are required!");
        }

    const existingUser = await User.findOne({
        $or: [{userName}, {email}],
    });

    if(existingUser) {
        throw new ApiError(409, "User already exists!");
    }

    // console.log("Files:", req.files);

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    // let coverImageLocalPath;
    // if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
    //     coverImageLocalPath = req.files.coverImage[0].path;
    // }

    if(!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is required!");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if(!avatar) {
        throw new ApiError(400, "Avatar file is required!");
    }

    const user = await User.create({
        userName: userName.toLowerCase(),
        email,
        fullName,
        avatar: avatar.url,
        coverImage: coverImage?.url || null,
        password
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    if(!createdUser) {
        throw new ApiError(500, "Something went wrong while creating a user!");
    }

    return res.status(201).json(
        new ApiResponse(201, "User created successfully!", createdUser)
    );
} );

const loginUser = asyncHandler( async (req, res) => {
    // receive data from user
    // validate the data (email/username and password)
    // check whether the data matches with the data in db
    // generate access and refresh token, and pass it down to the user
    
    const { userName, email, password } = req.body;

    if(!userName && !email) {
        throw new ApiError(400, "Username or email is required!");
    }

    if(!password) {
        throw new ApiError(400, "Password is required!");
    }

    const user = await User.findOne(
        {
            $or: [{ userName }, { email }]
        }
    );

    if(!user) {
        throw new ApiError(404, "User does not exist!");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid) {
        throw new ApiError(401, "Invalid user credentials!");
    }

    const { accessToken, refreshToken } = await generateRefreshAndAccessToken(user._id);

    const loggedInUser = await User.findById(user._id).select(" -password, -refreshToken ");

    const options = {
        httpOnly: true,
        secure: true
    };

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json( new ApiResponse(200, "User logged In Successfully!", {loggedInUser, accessToken, refreshToken}) );
});

const logoutUser = asyncHandler( async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {
        $set: {
            refreshToken: null
        }
    },
    {
        new: true
    }
    );

    const options = {
        httpOnly: true,
        secure: true
    };

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, "User Logged Out Successfully!", {}));
} )

const regenerateRefreshAndAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || 
    req.body?.refreshToken;

    if(!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized Request!");
    }

    const decodedToken = 
    jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);

    const user = await User.findById(decodedToken._id);

    if(!user) {
        throw new ApiError(401, "Invalid refresh token");
    }

    if(incomingRefreshToken !== user.refreshToken) {
        throw new ApiError(401, "Refresh token does not match!")
    }

    const { accessToken, refreshToken } = await generateRefreshAndAccessToken(user._id);

    const options = {
        httpOnly: true,
        secure: true
    };

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(new ApiResponse(200, "New Refresh and Access Token generated successfully!", 
        {accessToken, refreshToken}));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        throw new ApiError(400, "All fields are required!");
    }

    const user = await User.findById(req.user._id);
    const isPasswordValid = await user.isPasswordCorrect(oldPassword);

    if(!isPasswordValid) {
        throw new ApiError(400, "Invalid Old Password!");
    }

    user.password = newPassword;
    await user.save({validateBeforeSave: false});

    return res
    .status(200)
    .json(new ApiResponse(200, "Password changed successfully!", {}));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
    .status(200)
    .json(new ApiResponse(200, "User fetched successfully!", req.user));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullName, email } = req.body;

    if(!fullName || !email) {
        throw new ApiError(400, "All fields are required");
    }

    const user = await User.findByIdAndUpdate(req.user._id, {
        $set: {fullName, email}
    }, {new: true}).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(200, "User account details updated successfully!", user));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;

    if(!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing!")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if(!avatar.url) {
        throw new ApiError(400, "Error while uploading an avatar!");
    }

    const user = await User.findByIdAndUpdate(req.user.id, {
        $set: {avatar: avatar.url}
    }, {new: true}).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(200, "Avatar updated successfully!", user));
});

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverImageLocalPath = req.file?.path;

    if(!coverImageLocalPath) {
        throw new ApiError(400, "Cover Image file is missing!")
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if(!coverImage.url) {
        throw new ApiError(400, "Error while uploading an coverImage!");
    }

    const user = await User.findByIdAndUpdate(req.user.id, {
        $set: {coverImage: coverImage.url}
    }, {new: true}).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(200, "CoverImage updated successfully!", user));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
    const { userName } = req.params;

    if(!userName?.trim()) {
        throw new ApiError(400, "Username is missing!");
    }

    const channel = await User.aggregate([
        {
            $match: {
                userName: userName.toLowerCase()
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                foreignField: "subscriber",
                localField: "_id",
                as: "subscribers"
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                foreignField: "channel",
                localField: "_id",
                as: "subscribedTo"
            }
        },
        {
            $addFields: {
                subscribersCount: {
                    $size: "$subscribers"
                },
                channelSubscribedToCount: {
                    $size: "$subscribedTo"
                },
                isSubscribed: {
                    $cond: {
                        if: { $in: [req.user._id, "$subscribers.subscriber"] },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                _id: 1,
                userName: 1,
                email: 1,
                fullName: 1,
                avatar: 1,
                coverImage: 1,
                subscribersCount: 1,
                channelSubscribedToCount: 1, 
                isSubscribed: 1,
                createdAt: 1
            }
        }
    ]);

    if(channel?.length === 0) {
        throw new ApiError(404, "channel does not exists")
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "User channel fetched successfully!", channel[0]));
});

const getWatchHistory = asyncHandler(async (req, res) => {
    const user = await User.aggregate([
        {
            $match: {
                _id: req.user._id
            }
        },
        {
            $lookup: {
                from: "videos",
                foreignField: "_id",
                localField: "watchHistory",
                as: "watchHistory",
                pipeline: [
                {
                    $lookup: {
                        from: "users",
                        foreignField: "_id",
                        localField: "owner",
                        as: "owner",
                        pipeline: [
                            {
                                $project: {
                                    _id: 1,
                                    fullName: 1,
                                    username: 1,
                                    avatar: 1,
                                    createdAt: 1
                                }
                            }
                        ]
                    }, 
                },
                {
                    $addFields: {
                        owner: {
                            $first: "$owner"
                        }
                    }
                },
                {
                    $project: {
                        _id: 1,
                        videoFile: 1,
                        thumbnail: 1,
                        owner: 1,
                        title: 1,
                        description: 1,
                        duration: 1,
                        views: 1,
                        isPublished: 1,
                        createdAt: 1
                    }
                }
            ]
            }
        }
    ]);

    if(user.length === 0) {
        throw new ApiError(400, "User not found!");
    }

    return res
    .status(200)
    .json(new ApiResponse(200, "Watch history fetched successfully!", user[0].watchHistory));
});

export { 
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
};
