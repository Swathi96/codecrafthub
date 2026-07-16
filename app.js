// ============================================================
// CodeCraftHub - app.js
// A simple Express REST API for tracking developer courses.
// Data is persisted to a local JSON file (courses.json) -
// no database required. Great for learning REST API basics!
// ============================================================

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

// Path to our "database" file. It lives in the same folder as app.js.
const COURSES_FILE = path.join(__dirname, 'courses.json');

// The only statuses we allow a course to have.
const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

// Middleware that lets Express automatically parse JSON request bodies
// (needed so we can read req.body in POST/PUT requests).
app.use(express.json());

// Serve the frontend (public/index.html and any other static assets).
// Because the frontend is served from this same Express app, its fetch
// calls to "/api/courses" are same-origin - no CORS setup needed.
app.use(express.static(path.join(__dirname, 'public')));

// ------------------------------------------------------------
// File helpers
// ------------------------------------------------------------

/**
 * Makes sure courses.json exists before the server starts handling
 * requests. If the file is missing, we create it with an empty array.
 */
function ensureCoursesFileExists() {
  if (!fs.existsSync(COURSES_FILE)) {
    try {
      fs.writeFileSync(COURSES_FILE, JSON.stringify([], null, 2), 'utf-8');
      console.log('courses.json not found - created a new empty one.');
    } catch (err) {
      // If we can't even create the file, the app can't function.
      console.error('Failed to create courses.json:', err.message);
      process.exit(1);
    }
  }
}

/**
 * Reads and parses all courses from courses.json.
 * Throws an error if the file can't be read or contains invalid JSON,
 * so callers can catch it and respond with a proper error message.
 */
function readCourses() {
  try {
    const rawData = fs.readFileSync(COURSES_FILE, 'utf-8');
    return JSON.parse(rawData);
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error('courses.json contains invalid JSON.');
    }
    throw new Error(`Unable to read courses.json: ${err.message}`);
  }
}

/**
 * Writes the given array of courses back to courses.json,
 * pretty-printed so the file stays human-readable.
 */
function writeCourses(courses) {
  try {
    fs.writeFileSync(COURSES_FILE, JSON.stringify(courses, null, 2), 'utf-8');
  } catch (err) {
    throw new Error(`Unable to write to courses.json: ${err.message}`);
  }
}

/**
 * Figures out the next id to use when creating a new course.
 * IDs start at 1 and always increase, even if earlier courses
 * were deleted (so ids are never reused).
 */
function getNextId(courses) {
  if (courses.length === 0) return 1;
  const maxId = courses.reduce((max, course) => Math.max(max, course.id), 0);
  return maxId + 1;
}

/**
 * Validates the fields required to create a course.
 * Returns an array of error messages (empty array = valid).
 */
function validateNewCourse(body) {
  const errors = [];
  const { name, description, target_date, status } = body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('name is required and must be a non-empty string.');
  }

  if (!description || typeof description !== 'string' || !description.trim()) {
    errors.push('description is required and must be a non-empty string.');
  }

  if (!target_date || typeof target_date !== 'string') {
    errors.push('target_date is required and must be a string in YYYY-MM-DD format.');
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(target_date)) {
    errors.push('target_date must be in YYYY-MM-DD format.');
  }

  if (!status) {
    errors.push('status is required.');
  } else if (!VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  return errors;
}

/**
 * Validates fields provided when updating a course.
 * Only checks fields that are actually present in the request body,
 * since PUT here allows partial updates.
 */
function validateCourseUpdate(body) {
  const errors = [];
  const { name, description, target_date, status } = body;

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    errors.push('name must be a non-empty string.');
  }

  if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
    errors.push('description must be a non-empty string.');
  }

  if (target_date !== undefined) {
    if (typeof target_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(target_date)) {
      errors.push('target_date must be in YYYY-MM-DD format.');
    }
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  return errors;
}

// ------------------------------------------------------------
// Routes
// ------------------------------------------------------------

// "/" is now served by express.static above (public/index.html).
// This route documents the available API endpoints as JSON.
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to CodeCraftHub!',
    endpoints: {
      'POST /api/courses': 'Add a new course',
      'GET /api/courses': 'Get all courses',
      'GET /api/courses/stats': 'Get course statistics',
      'GET /api/courses/:id': 'Get a specific course',
      'PUT /api/courses/:id': 'Update a course',
      'DELETE /api/courses/:id': 'Delete a course',
    },
  });
});

// POST /api/courses - Add a new course
app.post('/api/courses', (req, res) => {
  try {
    const validationErrors = validateNewCourse(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: validationErrors });
    }

    const { name, description, target_date, status } = req.body;
    const courses = readCourses();

    const newCourse = {
      id: getNextId(courses),
      name: name.trim(),
      description: description.trim(),
      target_date,
      status,
      created_at: new Date().toISOString(),
    };

    courses.push(newCourse);
    writeCourses(courses);

    res.status(201).json(newCourse);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create course', details: err.message });
  }
});

// GET /api/courses - Get all courses
app.get('/api/courses', (req, res) => {
  try {
    const courses = readCourses();
    res.status(200).json(courses);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read courses', details: err.message });
  }
});

// GET /api/courses/stats - Get course statistics
// NOTE: this route must be declared before GET /api/courses/:id,
// otherwise Express would treat "stats" as an :id value.
app.get('/api/courses/stats', (req, res) => {
  try {
    const courses = readCourses();

    // Start every status count at 0 so the response always includes
    // all three statuses, even if no courses currently have them.
    const byStatus = VALID_STATUSES.reduce((counts, status) => {
      counts[status] = 0;
      return counts;
    }, {});

    courses.forEach((course) => {
      if (byStatus[course.status] !== undefined) {
        byStatus[course.status] += 1;
      }
    });

    res.status(200).json({
      total: courses.length,
      byStatus,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute course statistics', details: err.message });
  }
});

// GET /api/courses/:id - Get a specific course
app.get('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id must be a valid integer' });
    }

    const courses = readCourses();
    const course = courses.find((c) => c.id === id);

    if (!course) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    res.status(200).json(course);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read course', details: err.message });
  }
});

// PUT /api/courses/:id - Update a course
app.put('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id must be a valid integer' });
    }

    const validationErrors = validateCourseUpdate(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: validationErrors });
    }

    const courses = readCourses();
    const course = courses.find((c) => c.id === id);

    if (!course) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    // Only update fields that were actually sent in the request.
    const { name, description, target_date, status } = req.body;
    if (name !== undefined) course.name = name.trim();
    if (description !== undefined) course.description = description.trim();
    if (target_date !== undefined) course.target_date = target_date;
    if (status !== undefined) course.status = status;

    writeCourses(courses);

    res.status(200).json(course);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update course', details: err.message });
  }
});

// DELETE /api/courses/:id - Delete a course
app.delete('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'id must be a valid integer' });
    }

    const courses = readCourses();
    const index = courses.findIndex((c) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    const [deletedCourse] = courses.splice(index, 1);
    writeCourses(courses);

    res.status(200).json({ message: 'Course deleted successfully', course: deletedCourse });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete course', details: err.message });
  }
});

// Catch-all for unknown routes.
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Centralized error handler - catches anything unexpected that
// wasn't already handled by a try/catch above (e.g. malformed JSON body).
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong on the server', details: err.message });
});

// ------------------------------------------------------------
// Start the server
// ------------------------------------------------------------
ensureCoursesFileExists();

app.listen(PORT, () => {
  console.log(`CodeCraftHub server running at http://localhost:${PORT}`);
});
