const express = require('express')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken');
const userModel = require('./Schemas/userSchema');
const bookModel = require('./Schemas/bookSchema');
const wishlistModel = require('./Schemas/wishlistSchema');
require('dotenv').config();

const app = express();
app.use(express.json())

function middleware(req, res, next) {
    let auth = req.headers.authorization;

    if (!auth || !auth.startsWith("Bearer "))  {
        return res.status(401).send({
            message: "Unauthorized User"
        });
    }
    else {
        let token = auth.split(" ")[1];

        if (!token) {
            return res.status(401).send({
                message: "Unauthorized User"
            });
        }
        else {
            jwt.verify(token, process.env.secret_key, (err, success) => {
                if (success) {
                    req.user = success;
                    next();
                }
                else {
                    res.status(401).send({
                        message: "Invalid token"
                    });
                }
            });
        }
    }
}

function verifyAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).send({
            message: "Access denied. Admin only"
        });
    }

    next();
}
app.post('/register', async (req, res) => {
    try {
        let { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).send({
                message: "All fields are required"
            });
        }

        let existing = await userModel.findOne({ email });

        if (existing) {
            return res.status(409).send({
                message: "Email already exists"
            });
        }

        let hashp = await bcrypt.hash(password, 10);

        await userModel.create({
            name,
            email,
            password: hashp,
            role: "user"
        });

        res.status(201).send({
            message: "User created"
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Registration failed"
        });
    }
});


app.post('/login', async (req, res) => {
    let userCred = req.body;
    if (!userCred.email || !userCred.password) {
    return res.status(400).send({
        message: "Email and password are required"
    });
}

    try {
        // Find user using email
        let data = await userModel.findOne({
            email: userCred.email
        });

        if (!data) {
            return res.status(404).send({
                message: "User not found"
            });
        }

        // Check password
        bcrypt.compare(userCred.password, data.password, (err, success) => {

            if (err) {
                return res.status(500).send({
                    message: "Password verification failed"
                });
            }

            if (success) {

                // Generate JWT Token
                jwt.sign(
                    {
                        email: data.email,
                        userId: data._id,
                        role: data.role
                    },
                    process.env.secret_key,
                    { expiresIn: "1d" },
                    (err, token) => {

                        if (err) {
                            return res.status(500).send({
                                message: "Token not generated"
                            });
                        }

                        res.status(200).send({
                            message: "User Login Success",
                            Token: token,
                            user: {
                                id: data._id,
                                name: data.name,
                                email: data.email,
                                role: data.role
                            }
                        });
                    }
                );
            }
            else {
                res.status(401).send({
                    message: "Incorrect password"
                });
            }
        });
    }
    catch (err) {
        console.log(err);

        res.status(500).send({
            message: "Server failed to load"
        });
    }
});


app.get('/books', async (req, res) => {
    try {
        let data = await bookModel.find()
        res.send(data);
    }
    catch (err) {
    console.log(err);
    res.status(500).send({
        message: "Server failed to load"
    });
}
})

app.get('/search/:title', async (req, res) => {
    let userdata = req.params.title;
    try {
        let data = await bookModel.find({ title: { $regex: userdata, $options: 'i' } })
        if (data.length > 0) {
            res.status(200).send(data)
        }
        else {
            res.status(404).send({ "message": "Book not found" })
        }
    }
    catch (err) {
        console.log(err)
        res.status(500).send({ "message": "Server failed to load" })
    }
})

app.get('/books/:id', async (req, res) => {
    let userdata = req.params.id;
    try {
        let data = await bookModel.findById(userdata)
        if (!data) {
            res.status(404).send({ "message": "Book not found" })
        }
        else {
            res.status(200).send(data)
        }
    }
    catch (err) {
    console.log(err);
    res.status(400).send({
        message: "Invalid book ID"
    });
}
})
app.get('/author/:name',async (req, res) => {
    let username = req.params.name;

    try {
        let data = await bookModel.find({
            author: { $regex: username, $options: 'i' }
        });

        if (data.length > 0) {
            res.status(200).send(data);
        }
        else {
            res.status(404).send({
                message: "No books found for this author"
            });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.get('/categories', async (req, res) => {
    try {
        let data = await bookModel.distinct('category');

        if (data.length > 0) {
            res.status(200).send(data);
        }
        else {
            res.status(404).send({
                message: "No categories found"
            });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.get('/categories/:name', async (req, res) => {
    let userCategory = req.params.name;

    try {
        let data = await bookModel.find({
            category: { $regex: userCategory, $options: 'i' }
        });

        if (data.length > 0) {
            res.status(200).send(data);
        }
        else {
            res.status(404).send({
                message: "No books found in this category"
            });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.get('/books/:id/reading-link',async (req, res) => {
    let bookId = req.params.id;

    try {
        let data = await bookModel.findById(bookId);

        if (!data) {
            return res.status(404).send({
                message: "Book not found"
            });
        }

        if (!data.readingUrl) {
            return res.status(404).send({
                message: "Reading link not available"
            });
        }

        res.status(200).send({
            title: data.title,
            readingUrl: data.readingUrl
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.get('/books/:id/purchase-link', async (req, res) => {
    let bookId = req.params.id;

    try {
        let data = await bookModel.findById(bookId);

        if (!data) {
            return res.status(404).send({
                message: "Book not found"
            });
        }

        if (!data.purchaseUrl) {
            return res.status(404).send({
                message: "Purchase link not available"
            });
        }

        res.status(200).send({
            title: data.title,
            purchaseUrl: data.purchaseUrl
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.get('/profile', middleware, async (req, res) => {
    try {
        let data = await userModel.findOne({
            email: req.user.email
        }).select('-password');

        if (!data) {
            return res.status(404).send({
                message: "User not found"
            });
        }

        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.put('/profile', middleware, async (req, res) => {
    let userData = req.body;

    try {
        let data = await userModel.findOneAndUpdate(
            { email: req.user.email },
            {
                name: userData.name,
                profileImage: userData.profileImage
            },
            { new: true, runValidators: true }
        ).select('-password');

        if (!data) {
            return res.status(404).send({
                message: "User not found"
            });
        }

        res.status(200).send({
            message: "Profile updated successfully",
            data: data
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});


app.post('/wishlist/:bookId', middleware, async (req, res) => {
    let bookId = req.params.bookId;

    try {
        let user = await userModel.findOne({ email: req.user.email });

        let book = await bookModel.findById(bookId);

        if (!user || !book) {
            return res.status(404).send({
                message: "User or book not found"
            });
        }

        let existing = await wishlistModel.findOne({
            userId: user._id,
            bookId: bookId
        });

        if (existing) {
            return res.send({
                message: "Book already in wishlist"
            });
        }

        await wishlistModel.create({
            userId: user._id,
            bookId: bookId
        });

        res.status(201).send({
            message: "Book added to wishlist"
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});

app.get('/wishlist', middleware, async (req, res) => {
    try {
        let user = await userModel.findOne({ email: req.user.email });
        if (!user) {
    return res.status(404).send({
        message: "User not found"
    });
}

        let data = await wishlistModel.find({
            userId: user._id
        }).populate('bookId');

        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});
app.delete('/wishlist/:bookId', middleware, async (req, res) => {
    try {
        let user = await userModel.findOne({ email: req.user.email });
        if (!user) {
    return res.status(404).send({
        message: "User not found"
    });
}

        let data = await wishlistModel.findOneAndDelete({
            userId: user._id,
            bookId: req.params.bookId
        });

        if (!data) {
            return res.status(404).send({
                message: "Book not found in wishlist"
            });
        }

        res.status(200).send({
            message: "Book removed from wishlist"
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});

app.post('/admin/books', middleware, verifyAdmin, async (req, res) => {
    let bookData = req.body;

    try {
        let data = await bookModel.create({
            title: bookData.title,
            author: bookData.author,
            category: bookData.category,
            description: bookData.description,
            publicationYear: bookData.publicationYear,
            language: bookData.language,
            isbn: bookData.isbn,
            coverImage: bookData.coverImage,
            readingUrl: bookData.readingUrl,
            purchaseUrl: bookData.purchaseUrl,
            availability: bookData.availability
        });

        res.status(201).send({
            message: "Book added successfully",
            data: data
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Failed to add book"
        });
    }
});

app.get('/admin/books', middleware, verifyAdmin, async (req, res) => {
    try {
        let data = await bookModel.find();

        if (data.length > 0) {
            res.status(200).send(data);
        }
        else {
            res.status(404).send({
                message: "No books found"
            });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Failed to fetch books"
        });
    }
});

app.put('/admin/books/:id', middleware, verifyAdmin, async (req, res) => {
    let bookId = req.params.id;
    let bookData = req.body;

    try {
        let data = await bookModel.findByIdAndUpdate(
            bookId,
            {
                title: bookData.title,
                author: bookData.author,
                category: bookData.category,
                description: bookData.description,
                publicationYear: bookData.publicationYear,
                language: bookData.language,
                isbn: bookData.isbn,
                coverImage: bookData.coverImage,
                readingUrl: bookData.readingUrl,
                purchaseUrl: bookData.purchaseUrl,
                availability: bookData.availability
            },
            { new: true, runValidators: true }
        );

        if (!data) {
            return res.status(404).send({
                message: "Book not found"
            });
        }

        res.status(200).send({
            message: "Book updated successfully",
            data: data
        });
    }
    catch (err) {
        console.log(err);
        res.status(400).send({
            message: "Invalid book ID or book data"
        });
    }
});

app.delete('/admin/books/:id', middleware, verifyAdmin, async (req, res) => {
    let bookId = req.params.id;

    try {
        let data = await bookModel.findByIdAndDelete(bookId);

        if (!data) {
            return res.status(404).send({
                message: "Book not found"
            });
        }

        res.status(200).send({
            message: "Book deleted successfully"
        });
    }
    catch (err) {
        console.log(err);
        res.status(400).send({
            message: "Invalid book ID"
        });
    }
});

app.get('/admin/users', middleware, verifyAdmin, async (req, res) => {
    try {
        let data = await userModel.find().select('-password');

        if (data.length > 0) {
            res.status(200).send(data);
        }
        else {
            res.status(404).send({
                message: "No users found"
            });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Failed to fetch users"
        });
    }
});


mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("Connected to Database"))
    .catch((err) => console.log(err))
app.listen(process.env.port, () => {
    console.log(`Server running on port ${process.env.port}`)
})