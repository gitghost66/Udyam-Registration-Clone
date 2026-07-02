const { Router } = require("express");
const { verifyPan } = require("../controllers/panController");

const router = Router();

// POST /api/pan/verify — validate PAN format + structural checks
router.post("/verify", verifyPan);

module.exports = router;
