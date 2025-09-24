const express = require('express');
const Book = require('./models/Book'); // Corrected import path
const { validateQuery, schemas } = require('../middleware/validation');

const router = express.Router();

// GET /search - Search books by title or author
router.get('/search', validateQuery(schemas.searchQuery), async (req, res) => {
  try {
    const { q: searchTerm, page, limit } = req.query;

    // Use the static method from Book model
    const result = await Book.searchBooks(searchTerm, { page, limit });
    
    const books = result[0].books || [];
    const totalCount = result[0].totalCount[0]?.count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      searchTerm,
      books,
      pagination: {
        currentPage: page,
        totalPages,
        totalBooks: totalCount,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Search books error:', error);
    res.status(500).json({
      error: 'Server error while searching books'
    });
  }
});

// GET /search/suggestions - Get search suggestions (optional feature)
router.get('/search/suggestions', async (req, res) => {
  try {
    const { q: searchTerm } = req.query;

    if (!searchTerm || searchTerm.length < 2) {
      return res.json({
        suggestions: []
      });
    }

    // Get title and author suggestions
    const [titleSuggestions, authorSuggestions] = await Promise.all([
      Book.find({
        title: { $regex: searchTerm, $options: 'i' }
      })
      .select('title')
      .limit(5),
      
      Book.find({
        author: { $regex: searchTerm, $options: 'i' }
      })
      .select('author')
      .limit(5)
    ]);

    // Extract unique titles and authors
    const titles = [...new Set(titleSuggestions.map(book => book.title))];
    const authors = [...new Set(authorSuggestions.map(book => book.author))];

    res.json({
      suggestions: {
        titles,
        authors
      }
    });

  } catch (error) {
    console.error('Search suggestions error:', error);
    res.status(500).json({
      error: 'Server error while getting search suggestions'
    });
  }
});

module.exports = router;