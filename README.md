# Book Review API

A RESTful API built with Node.js and Express.js for managing books and reviews with JWT-based authentication.

## 🚀 Features

- **Authentication**: JWT-based user registration and login
- **Book Management**: Add, view, and search books
- **Review System**: Submit, update, and delete book reviews
- **Search Functionality**: Search books by title or author
- **Pagination**: Efficient data retrieval with pagination support
- **Input Validation**: Comprehensive validation using Joi
- **Security**: Rate limiting, CORS, and Helmet protection

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Security**: Helmet, CORS, Express Rate Limit
- **Password Hashing**: bcryptjs

## 📦 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- Git

### Steps

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd book-review-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configurations:
   ```env
   MONGODB_URI=mongodb://localhost:27017/book-review-db
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=7d
   PORT=3000
   NODE_ENV=development
   ```

4. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   ```

5. **Run the application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

6. **Verify installation**
   ```bash
   curl http://localhost:3000/health
   ```

## 📊 Database Schema

### User Schema
```javascript
{
  username: String (unique, 3-30 chars)
  email: String (unique, valid email)
  password: String (hashed, min 6 chars)
  firstName: String (max 50 chars)
  lastName: String (max 50 chars)
  createdAt: Date
  updatedAt: Date
}
```

### Book Schema
```javascript
{
  title: String (max 200 chars)
  author: String (max 100 chars)
  genre: String (max 50 chars)
  description: String (max 2000 chars)
  publishedYear: Number (1000-current year)
  isbn: String (optional, 10 or 13 digits)
  averageRating: Number (0-5)
  totalReviews: Number
  addedBy: ObjectId (ref: User)
  createdAt: Date
  updatedAt: Date
}
```

### Review Schema
```javascript
{
  book: ObjectId (ref: Book)
  user: ObjectId (ref: User)
  rating: Number (1-5)
  comment: String (10-1000 chars)
  isEdited: Boolean
  editedAt: Date
  createdAt: Date
  updatedAt: Date
}
```

## 🔗 API Endpoints

### Authentication

#### Register User
```bash
POST /api/auth/signup
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

#### Login User
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Books

#### Add Book (Protected)
```bash
POST /api/books
Authorization: Bearer <your_jwt_token>
Content-Type: application/json

{
  "title": "The Great Gatsby",
  "author": "F. Scott Fitzgerald",
  "genre": "Fiction",
  "description": "A classic American novel...",
  "publishedYear": 1925,
  "isbn": "9780743273565"
}
```

#### Get All Books
```bash
GET /api/books?page=1&limit=10&author=Fitzgerald&genre=Fiction&sortBy=averageRating&sortOrder=desc
```

#### Get Book Details
```bash
GET /api/books/:id?page=1&limit=5
```

### Reviews

#### Submit Review (Protected)
```bash
POST /api/books/:bookId/reviews
Authorization: Bearer <your_jwt_token>
Content-Type: application/json

{
  "rating": 5,
  "comment": "Excellent book! Highly recommended."
}
```

#### Update Review (Protected)
```bash
PUT /api/reviews/:reviewId
Authorization: Bearer <your_jwt_token>
Content-Type: application/json

{
  "rating": 4,
  "comment": "Updated review: Good book with minor flaws."
}
```

#### Delete Review (Protected)
```bash
DELETE /api/reviews/:reviewId
Authorization: Bearer <your_jwt_token>
```

#### Get User Reviews (Protected)
```bash
GET /api/reviews?page=1&limit=10
Authorization: Bearer <your_jwt_token>
```

### Search

#### Search Books
```bash
GET /api/search?q=gatsby&page=1&limit=10
```

#### Get Search Suggestions
```bash
GET /api/search/suggestions?q=gat
```

## 🔧 Example Usage with cURL

### Complete workflow example:

1. **Register a new user**
   ```bash
   curl -X POST http://localhost:3000/api/auth/signup \
     -H "Content-Type: application/json" \
     -d '{
       "username": "bookworm",
       "email": "bookworm@example.com",
       "password": "reading123",
       "firstName": "Jane",
       "lastName": "Reader"
     }'
   ```

2. **Login and get token**
   ```bash
   curl -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "bookworm@example.com",
       "password": "reading123"
     }'
   ```

3. **Add a book (use token from login response)**
   ```bash
   curl -X POST http://localhost:3000/api/books \
     -H "Authorization: Bearer YOUR_TOKEN_HERE" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "To Kill a Mockingbird",
       "author": "Harper Lee",
       "genre": "Fiction",
       "description": "A gripping tale of racial injustice and loss of innocence",
       "publishedYear": 1960,
       "isbn": "9780061120084"
     }'
   ```

4. **Get all books**
   ```bash
   curl http://localhost:3000/api/books
   ```

5. **Search books**
   ```bash
   curl "http://localhost:3000/api/search?q=mockingbird"
   ```

## 📁 Project Structure

```
book-review-api/
├── models/
│   ├── User.js
│   ├── Book.js
│   └── Review.js
├── routes/
│   ├── auth.js
│   ├── books.js
│   ├── reviews.js
│   └── search.js
├── middleware/
│   ├── auth.js
│   └── validation.js
├── package.json
├── server.js
├── .env
├── .env.example
└── README.md
```

## 🎯 Design Decisions

### 1. **Authentication Strategy**
- Used JWT tokens for stateless authentication
- Tokens expire after 7 days by default
- Password hashing with bcryptjs (cost factor: 12)

### 2. **Database Design**
- MongoDB for flexible document storage
- Compound indexes for performance optimization
- Referential integrity with ObjectId references

### 3. **Validation Approach**
- Joi for comprehensive input validation
- Custom error messages for better user experience
- Separate validation for body and query parameters

### 4. **Security Measures**
- Rate limiting (100 requests per 15 minutes)
- Helmet for security headers
- CORS enabled for cross-origin requests
- Input sanitization and validation

### 5. **Code Organization**
- Modular structure with separate route files
- Middleware separation for reusability
- Consistent error handling patterns

## 🚦 Error Handling

The API uses consistent error response format:

```json
{
  "error": "Error message",
  "details": "Additional details (when applicable)"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## 🧪 Testing

### Manual Testing with Postman

1. Import the provided collection (if available)
2. Set environment variables:
   - `baseUrl`: `http://localhost:3000`
   - `authToken`: (will be set after login)

### Health Check
```bash
curl http://localhost:3000/health
```

## 🔮 Future Enhancements

- [ ] User roles and permissions
- [ ] Book categories and advanced filtering
- [ ] Image upload for book covers
- [ ] Email verification for registration
- [ ] Password reset functionality
- [ ] Review voting system
- [ ] API documentation with Swagger
- [ ] Unit and integration tests
- [ ] Docker containerization
- [ ] CI/CD pipeline setup

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Your Name - [your.email@example.com]

---

**Note**: Remember to keep your JWT secret secure and never commit it to version control!