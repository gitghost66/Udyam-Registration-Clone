const { Router } = require("express");
const { createSubmission, getSubmission } = require("../controllers/submissionController");

const router = Router();

// POST /api/submit — create full submission
router.post("/", createSubmission);

// GET /api/submissions/:id — fetch a submission
router.get("/:id", getSubmission);

module.exports = router;
