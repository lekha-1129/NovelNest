const mongoose = require('mongoose');

let wishlistSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },

    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'books',
        required: true
    }

}, { timestamps: true });

let wishlistModel = mongoose.model('wishlist', wishlistSchema);

module.exports = wishlistModel;