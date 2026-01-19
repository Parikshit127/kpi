const { protect, generateToken } = require('./auth');
const { validate } = require('./validate');
const { errorHandler, asyncHandler } = require('./errorHandler');

module.exports = {
    protect,
    generateToken,
    validate,
    errorHandler,
    asyncHandler
};
