const express = require("express");
const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask
} = require("../controllers/taskController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// All task routes require a valid logged-in user token.
router.use(requireAuth);

router.get("/", getTasks);
router.post("/", createTask);
router.get("/:id", getTaskById);
router.put("/:id", updateTask);
router.patch("/:id/status", updateTaskStatus);
router.delete("/:id", deleteTask);

module.exports = router;
