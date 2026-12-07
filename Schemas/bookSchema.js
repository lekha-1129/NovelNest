
const mongoose = require('mongoose');

const bookSchema = mongoose.Schema({

    title: {
        type: String,
        required: [true, "Book title is required"],
        minlength:[3,"Minimum length should be 3"]
    },
    author: {
        type: String,
        required: [true, "Author name is required"],
    },
    category: {
        type: String,
        required: [true, "Book category is required"],
    },
    description: {
        type: String,
        required: [true, "Book description is required"]
    },
    publicationYear: {
        type: Number,
        min: 0,
        required: [true, "Publication year is required"]
    },
    language: {
        type: String,
        default: "English",
        required: [true, "Language is required"]
    },
    isbn: {
        type: String,
        required: [true, "ISBN is required"]
    },
    coverImage: {
        type: String,
        required: [true, "Book Image is required"]
    },
    readingUrl: {
        type: String,
        required: [true, "URL is required"]
    },
    purchaseUrl: {
        type: String,
        default: null,
        required: [true, "Purchase URL is required"]
    },
    availability: {
        type: String,
        enum: ["Free", "Purchase", "Both"],
        default: "Purchase"
    }
}, { timestamps: true });

const bookModel = mongoose.model("books", bookSchema);

module.exports = bookModel;
