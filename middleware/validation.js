const Joi = require('joi');

// Validation schemas
const schemas = {
  // User registration validation
  userRegistration: Joi.object({
    username: Joi.string()
      .alphanum()
      .min(3)
      .max(30)
      .required()
      .messages({
        'string.alphanum': 'Username must contain only letters and numbers',
        'string.min': 'Username must be at least 3 characters long',
        'string.max': 'Username cannot exceed 30 characters',
        'any.required': 'Username is required'
      }),
    
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .min(6)
      .required()
      .messages({
        'string.min': 'Password must be at least 6 characters long',
        'any.required': 'Password is required'
      }),
    
    firstName: Joi.string()
      .max(50)
      .required()
      .messages({
        'string.max': 'First name cannot exceed 50 characters',
        'any.required': 'First name is required'
      }),
    
    lastName: Joi.string()
      .max(50)
      .required()
      .messages({
        'string.max': 'Last name cannot exceed 50 characters',
        'any.required': 'Last name is required'
      })
  }),

  // User login validation
  userLogin: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  }),

  // Book creation validation
  bookCreation: Joi.object({
    title: Joi.string()
      .max(200)
      .required()
      .messages({
        'string.max': 'Title cannot exceed 200 characters',
        'any.required': 'Book title is required'
      }),
    
    author: Joi.string()
      .max(100)
      .required()
      .messages({
        'string.max': 'Author name cannot exceed 100 characters',
        'any.required': 'Author name is required'
      }),
    
    genre: Joi.string()
      .max(50)
      .required()
      .messages({
        'string.max': 'Genre cannot exceed 50 characters',
        'any.required': 'Genre is required'
      }),
    
    description: Joi.string()
      .max(2000)
      .required()
      .messages({
        'string.max': 'Description cannot exceed 2000 characters',
        'any.required': 'Book description is required'
      }),
    
    publishedYear: Joi.number()
      .integer()
      .min(1000)
      .max(new Date().getFullYear())
      .required()
      .messages({
        'number.min': 'Published year must be a valid year',
        'number.max': 'Published year cannot be in the future',
        'any.required': 'Published year is required'
      }),
    
    isbn: Joi.string()
      .pattern(/^(?:\d{10}|\d{13})$/)
      .optional()
      .messages({
        'string.pattern.base': 'ISBN must be 10 or 13 digits'
      })
  }),

  // Review creation validation
  reviewCreation: Joi.object({
    rating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required()
      .messages({
        'number.min': 'Rating must be at least 1',
        'number.max': 'Rating cannot exceed 5',
        'any.required': 'Rating is required'
      }),
    
    comment: Joi.string()
      .min(10)
      .max(1000)
      .required()
      .messages({
        'string.min': 'Review comment must be at least 10 characters long',
        'string.max': 'Review comment cannot exceed 1000 characters',
        'any.required': 'Review comment is required'
      })
  }),

  // Query parameter validation
  paginationQuery: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.min': 'Page must be at least 1'
      }),
    
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100'
      }),
    
    author: Joi.string().optional(),
    genre: Joi.string().optional(),
    sortBy: Joi.string()
      .valid('title', 'author', 'createdAt', 'averageRating')
      .default('createdAt')
      .optional(),
    
    sortOrder: Joi.string()
      .valid('asc', 'desc')
      .default('desc')
      .optional()
  }),

  searchQuery: Joi.object({
    q: Joi.string()
      .min(1)
      .required()
      .messages({
        'any.required': 'Search query is required',
        'string.min': 'Search query cannot be empty'
      }),
    
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .optional(),
    
    limit: Joi.number()
      .integer()
      .min(1)
      .max(50)
      .default(10)
      .optional()
  })
};

// Validation middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false, // Show all errors
      stripUnknown: true // Remove unknown fields
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return res.status(400).json({
        error: 'Validation failed',
        details: errorMessage
      });
    }

    req.body = value; // Use validated and sanitized data
    next();
  };
};

// Query validation middleware
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return res.status(400).json({
        error: 'Query validation failed',
        details: errorMessage
      });
    }

    req.query = value;
    next();
  };
};

module.exports = {
  schemas,
  validate,
  validateQuery
};