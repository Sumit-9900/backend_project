import ApiResponse from "../utils/api_response.js";
import asyncHandler from "../utils/async_handler.js";

const healthcheck = asyncHandler(async (req, res) => {
    return res
    .status(200)
    .json(new ApiResponse( 200, "API is running successfully!", {} ));
})

export default healthcheck
