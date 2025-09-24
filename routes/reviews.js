const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review'); // Corrected import path
const { authMiddleware } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');

const router = express.Router();

// PUT /reviews/:id - Update your own review
router.put('/reviews/:id', authMiddleware, validate(schemas.reviewCreation), async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid review ID format'
      });
    }

    // Find review and check ownership
    const review = await Review.findById(id)
      .populate('user', 'username firstName lastName')
      .populate('book', 'title author');

    if (!review) {
      return res.status(404).json({
        error: 'Review not found'
      });
    }

    // Check if the user owns this review
    if (review.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'You can only update your own reviews'
      });
    }

    // Update review
    review.rating = rating;
    review.comment = comment;

    await review.save();

    res.json({
      message: 'Review updated successfully',
      review
    });

  } catch (error) {
    console.error('Update review error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: messages.join(', ')
      });
    }

    res.status(500).json({
      error: 'Server error while updating review'
    });
  }
});

// DELETE /reviews/:id - Delete your own review
router.delete('/reviews/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid review ID format'
      });
    }

    // Find review and check ownership
    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        error: 'Review not found'
      });
    }

    // Check if the user owns this review
    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'You can only delete your own reviews'
      });
    }

    // Delete review using findOneAndDelete to trigger post middleware
    await Review.findOneAndDelete({ _id: id });

    res.json({
      message: 'Review deleted successfully'
    });

  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({
      error: 'Server error while deleting review'
    });
  }
});

// GET /reviews - Get all reviews by the authenticated user (optional endpoint)
router.get('/reviews', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [reviews, totalReviews] = await Promise.all([
      Review.find({ user: req.user._id })
        .populate('book', 'title author genre averageRating')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ user: req.user._id })
    ]);

    const totalPages = Math.ceil(totalReviews / limit);

    res.json({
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
    console.error('Get user reviews error:', error);
    res.status(500).json({
      error: 'Server error while fetching reviews'
    });
  }
});

module.exports = router;