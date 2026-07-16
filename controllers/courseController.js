const { readCourses, writeCourses } = require('../utils/dataStore');

const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

/**
 * GET /api/courses
 * Returns every course in the tracker.
 */
async function getAllCourses(req, res, next) {
  try {
    const courses = await readCourses();
    res.json(courses);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/courses/:id
 * Returns a single course by id.
 */
async function getCourseById(req, res, next) {
  try {
    const id = Number(req.params.id);
    const courses = await readCourses();
    const course = courses.find((c) => c.id === id);

    if (!course) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    res.json(course);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/courses
 * Creates a new course.
 */
async function createCourse(req, res, next) {
  try {
    const { name, description, targetCompletionDate, status } = req.body;

    if (!name || !description || !targetCompletionDate) {
      return res.status(400).json({
        error: 'name, description, and targetCompletionDate are required',
      });
    }

    const courseStatus = status || 'Not Started';
    if (!VALID_STATUSES.includes(courseStatus)) {
      return res.status(400).json({
        error: `status must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const courses = await readCourses();
    const nextId = courses.reduce((max, c) => Math.max(max, c.id), 0) + 1;

    const newCourse = {
      id: nextId,
      name,
      description,
      targetCompletionDate,
      status: courseStatus,
    };

    courses.push(newCourse);
    await writeCourses(courses);

    res.status(201).json(newCourse);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/courses/:id
 * Updates an existing course. Any of name, description,
 * targetCompletionDate, or status may be provided.
 */
async function updateCourse(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { name, description, targetCompletionDate, status } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `status must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const courses = await readCourses();
    const course = courses.find((c) => c.id === id);

    if (!course) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    if (name !== undefined) course.name = name;
    if (description !== undefined) course.description = description;
    if (targetCompletionDate !== undefined) course.targetCompletionDate = targetCompletionDate;
    if (status !== undefined) course.status = status;

    await writeCourses(courses);

    res.json(course);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/courses/:id
 * Removes a course from the tracker.
 */
async function deleteCourse(req, res, next) {
  try {
    const id = Number(req.params.id);
    const courses = await readCourses();
    const index = courses.findIndex((c) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    const [deleted] = courses.splice(index, 1);
    await writeCourses(courses);

    res.json({ message: 'Course deleted', course: deleted });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
