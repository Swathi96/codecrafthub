const express = require('express');
const courseRoutes = require('./routes/courseRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies
app.use(express.json());

// Simple welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to CodeCraftHub - your personalized learning tracker!',
    endpoints: {
      'GET /api/courses': 'List all courses',
      'GET /api/courses/:id': 'Get a single course',
      'POST /api/courses': 'Create a new course',
      'PUT /api/courses/:id': 'Update an existing course',
      'DELETE /api/courses/:id': 'Delete a course',
    },
  });
});

// Course API routes
app.use('/api/courses', courseRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`CodeCraftHub server running at http://localhost:${PORT}`);
});
