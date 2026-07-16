const fs = require('fs/promises');
const path = require('path');

// Path to the JSON file that acts as our "database"
const DATA_FILE = path.join(__dirname, '..', 'data', 'courses.json');

/**
 * Reads all courses from the JSON file.
 * Returns an empty array if the file doesn't exist yet.
 */
async function readCourses() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      // File doesn't exist yet - start with an empty list
      return [];
    }
    throw err;
  }
}

/**
 * Writes the full list of courses back to the JSON file.
 * Pretty-prints with 2-space indentation so the file stays readable.
 */
async function writeCourses(courses) {
  await fs.writeFile(DATA_FILE, JSON.stringify(courses, null, 2), 'utf-8');
}

module.exports = { readCourses, writeCourses, DATA_FILE };
