const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  author: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    maxlength: [100, 'Author name cannot exceed 100 characters']
  },
  genre: {
    type: String,
    required: [true, 'Genre is required'],
    trim: true,
    maxlength: [50, 'Genre cannot exceed 50 characters']
  },
  description: {
    type: String,
    required: [true, 'Book description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  publishedYear: {
    type: Number,
    required: [true, 'Published year is required'],
    min: [1000, 'Published year must be a valid year'],
    max: [new Date().getFullYear(), 'Published year cannot be in the future']
  },
  isbn: {
    type: String,
    trim: true,
    unique: true,
    sparse: true, // Allow multiple documents with null/undefined ISBN
    validate: {
      validator: function(v) {
        return !v || /^(?:\d{10}|\d{13})$/.test(v);
      },
      message: 'ISBN must be 10 or 13 digits'
    }
  },
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0,
    min: 0
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
bookSchema.index({ title: 'text', author: 'text' }); // Text search
bookSchema.index({ author: 1 });
bookSchema.index({ genre: 1 });
bookSchema.index({ averageRating: -1 });
bookSchema.index({ createdAt: -1 });
bookSchema.index({ title: 1, author: 1 }); // Compound index for uniqueness check

// Method to update book rating
bookSchema.methods.updateRating = async function() {
  try {
    const Review = mongoose.model('Review');
    
    const stats = await Review.aggregate([
      {
        $match: { book: this._id }
      },
      {
        $group: {
          _id: '$book',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);

    if (stats.length > 0) {
      this.averageRating = Math.round(stats[0].averageRating * 10) / 10; // Round to 1 decimal place
      this.totalReviews = stats[0].totalReviews;
    } else {
      this.averageRating = 0;
      this.totalReviews = 0;
    }

    await this.save();
  } catch (error) {
    console.error('Error updating book rating:', error);
    throw error;
  }
};

// Static method to search books
bookSchema.statics.searchBooks = function(searchTerm, options = {}) {
  const { page = 1, limit = 10 } = options;
  const skip = (page - 1) * limit;

  return this.aggregate([
    {
      $match: {
        $or: [
          { title: { $regex: searchTerm, $options: 'i' } },
          { author: { $regex: searchTerm, $options: 'i' } }
        ]
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'addedBy',
        foreignField: '_id',
        as: 'addedBy',
        pipeline: [
          { $project: { username: 1, firstName: 1, lastName: 1 } }
        ]
      }
    },
    {
      $unwind: {
        path: '$addedBy',
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $sort: { averageRating: -1, totalReviews: -1 }
    },
    {
      $facet: {
        books: [{ $skip: skip }, { $limit: limit }],
        totalCount: [{ $count: 'count' }]
      }
    }
  ]);
};

module.exports = mongoose.model('Book', bookSchema);