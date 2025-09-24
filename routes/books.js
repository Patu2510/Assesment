const express = require('express');
const mongoose = require('mongoose');
const Book = require('./models/Book'); // Corrected import path
const Review = require('../models/Review'); // Corrected import path
const { authMiddleware } = require('../middleware/auth');
const { validate, validateQuery, schemas } = require('../middleware/validation');

const router = express.Router();

// POST /books - Add a new book (Authenticated users only)
router.post('/books', authMiddleware, validate(schemas.bookCreation), async (req, res) => {
  try {
    const { title, author, genre, description, publishedYear, isbn } = req.body;

    // Check if book with same title and author already exists
    const existingBook = await Book.findOne({ title, author });
    if (existingBook) {
      return res.status(400).json({
        error: 'A book with this title and author already exists'
      });
    }

    // Check if ISBN already exists (if provided)
    if (isbn) {
      const existingISBN = await Book.findOne({ isbn });
      if (existingISBN) {
        return res.status(400).json({
          error: 'A book with this ISBN already exists'
        });
      }
    }

    // Create new book
    const book = new Book({
      title,
      author,
      genre,
      description,
      publishedYear,
      isbn,
      addedBy: req.user._id
    });

    await book.save();

    // Populate addedBy field for response
    await book.populate('addedBy', 'username firstName lastName');

    res.status(201).json({
      message: 'Book added successfully',
      book
    });

  } catch (error) {
    console.error('Add book error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: messages.join(', ')
      });
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        error: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`
      });
    }

    res.status(500).json({
      error: 'Server error while adding book'
    });
  }
});

// GET /books - Get all books with pagination and filters
router.get('/books', validateQuery(schemas.paginationQuery), async (req, res) => {
  try {
    const { page, limit, author, genre, sortBy, sortOrder } = req.query;
    
    // Build filter object
    const filter = {};
    if (author) {
      filter.author = { $regex: author, $options: 'i' };
    }
    if (genre) {
      filter.genre = { $regex: genre, $options: 'i' };
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate skip
    const skip = (page - 1) * limit;

    // Execute queries in parallel
    const [books, totalBooks] = await Promise.all([
      Book.find(filter)
        .populate('addedBy', 'username firstName lastName')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Book.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(totalBooks / limit);

    res.json({
      books,
      pagination: {
        currentPage: page,
        totalPages,
        totalBooks,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({
      error: 'Server error while fetching books'
    });
  }
});

// GET /books/:id - Get book details by ID
router.get('/books/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid book ID format'
      });
    }

    // Get book details
    const book = await Book.findById(id)
      .populate('addedBy', 'username firstName lastName');

    if (!book) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    // Get reviews with pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [reviews, totalReviews] = await Promise.all([
      Review.find({ book: id })
        .populate('user', 'username firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ book: id })
    ]);

    const totalPages = Math.ceil(totalReviews / limit);

    res.json({
      book,
      reviews,
      pagination: {
        currentPage: page,
        totalPages,
        totalReviews,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get book details error:', error);
    res.status(500).json({
      error: 'Server error while fetching book details'
    });
  }
});

// POST /books/:id/reviews - Submit a review
router.post('/books/:id/reviews', authMiddleware, validate(schemas.reviewCreation), async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid book ID format'
      });
    }

    // Check if book exists
    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    // Check if user has already reviewed this book
    const existingReview = await Review.findOne({
      book: id,
      user: req.user._id
    });

    if (existingReview) {
      return res.status(400).json({
        error: 'You have already reviewed this book. Use PUT to update your existing review.'
      });
    }

    // Create new review
    const review = new Review({
      book: id,
      user: req.user._id,
      rating,
      comment
    });

    await review.save();
    await review.populate('user', 'username firstName lastName');

    res.status(201).json({
      message: 'Review submitted successfully',
      review
    });

  } catch (error) {
    console.error('Submit review error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: messages.join(', ')
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        error: 'You have already reviewed this book'
      });
    }

    res.status(500).json({
      error: 'Server error while submitting review'
    });
  }
});

module.exports = router;