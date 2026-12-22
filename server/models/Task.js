const mongoose = require("mongoose");

// Allowed dropdown options and length limits
const CATEGORIES = ["Academic", "Assignment", "Exam", "Project", "Personal", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["Pending", "In Progress", "Completed"];
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 1000;

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX },
    description: { type: String, trim: true, maxlength: DESCRIPTION_MAX, default: "" },
    category: { type: String, enum: CATEGORIES, default: "Academic" },
    dueDate: { type: Date, required: true },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    status: { type: String, enum: STATUSES, default: "Pending" },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, dueDate: 1, createdAt: -1 });
taskSchema.index({ user: 1, status: 1 });

const Task = mongoose.model("Task", taskSchema);

// Due dates are saved as midnight UTC, so we build "today" in UTC too.
function todayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// Convert a MongoDB task document into a clean JSON object for the frontend.
function formatTask(task) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate,
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    overdue: task.status !== "Completed" && task.dueDate < todayUTC()
  };
}

module.exports = {
  Task,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  TITLE_MAX,
  DESCRIPTION_MAX,
  todayUTC,
  formatTask
};
