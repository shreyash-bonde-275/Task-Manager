const mongoose = require("mongoose");
const {
  Task,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  TITLE_MAX,
  DESCRIPTION_MAX,
  formatTask
} = require("../models/Task");

const PAGE_SIZE = 10;

function cleanText(value) {
  return typeof value === "string" ? value : "";
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateTaskInput(rawBody) {
  const body = rawBody || {};
  const title = cleanText(body.title).trim();
  const description = cleanText(body.description).trim();
  const category = cleanText(body.category);
  const priority = cleanText(body.priority);
  const status = cleanText(body.status);
  const dueDateText = cleanText(body.dueDate);

  let dueDate = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDateText)) {
    const [year, month, day] = dueDateText.split("-").map(Number);
    const candidate = new Date(Date.UTC(year, month - 1, day));
    if (
      candidate.getUTCFullYear() === year &&
      candidate.getUTCMonth() === month - 1 &&
      candidate.getUTCDate() === day
    ) {
      dueDate = candidate;
    }
  }

  const errors = [];
  if (!title) errors.push("Title is required.");
  if (title.length > TITLE_MAX) errors.push(`Title can be at most ${TITLE_MAX} characters.`);
  if (description.length > DESCRIPTION_MAX) {
    errors.push(`Description can be at most ${DESCRIPTION_MAX} characters.`);
  }
  if (!CATEGORIES.includes(category)) errors.push("Choose a category.");
  if (!PRIORITIES.includes(priority)) errors.push("Choose a priority.");
  if (!STATUSES.includes(status)) errors.push("Choose a status.");
  if (!dueDate || Number.isNaN(dueDate.getTime())) errors.push("Enter a valid due date.");

  return {
    data: { title, description, category, priority, status, dueDate },
    errors
  };
}

async function findOwnedTask(taskId, userId, res) {
  if (!mongoose.isValidObjectId(taskId)) {
    res.status(404).json({ message: "Task not found." });
    return null;
  }

  const task = await Task.findById(taskId);
  if (!task) {
    res.status(404).json({ message: "Task not found." });
    return null;
  }

  if (task.user.toString() !== userId) {
    res.status(403).json({ message: "Not permitted." });
    return null;
  }

  return task;
}

async function getTasks(req, res, next) {
  try {
    const q = cleanText(req.query.q).trim().slice(0, 100);
    const category = CATEGORIES.includes(cleanText(req.query.category))
      ? req.query.category
      : "";
    const priority = PRIORITIES.includes(cleanText(req.query.priority))
      ? req.query.priority
      : "";
    const status = STATUSES.includes(cleanText(req.query.status))
      ? req.query.status
      : "";
    const sort = cleanText(req.query.sort) === "newest" ? "newest" : "due";

    const filter = { user: req.user.id };
    if (q) filter.title = { $regex: escapeRegex(q), $options: "i" };
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;

    const total = await Task.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const requestedPage = parseInt(cleanText(req.query.page), 10) || 1;
    const page = Math.min(Math.max(1, requestedPage), pages);

    const sortOption = sort === "newest" ? { createdAt: -1 } : { dueDate: 1, createdAt: -1 };
    const tasks = await Task.find(filter)
      .sort(sortOption)
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    res.json({
      tasks: tasks.map(formatTask),
      total,
      page,
      pages,
      filters: { q, category, priority, status, sort }
    });
  } catch (error) {
    next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const { data, errors } = validateTaskInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const task = await Task.create({
      ...data,
      user: req.user.id,
      completedAt: data.status === "Completed" ? new Date() : null
    });

    res.status(201).json({ task: formatTask(task) });
  } catch (error) {
    next(error);
  }
}

async function getTaskById(req, res, next) {
  try {
    const task = await findOwnedTask(req.params.id, req.user.id, res);
    if (!task) return;

    res.json({ task: formatTask(task) });
  } catch (error) {
    next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await findOwnedTask(req.params.id, req.user.id, res);
    if (!task) return;

    const { data, errors } = validateTaskInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const wasCompleted = task.status === "Completed";
    task.title = data.title;
    task.description = data.description;
    task.category = data.category;
    task.priority = data.priority;
    task.status = data.status;
    task.dueDate = data.dueDate;

    if (data.status === "Completed" && !wasCompleted) {
      task.completedAt = new Date();
    } else if (data.status !== "Completed") {
      task.completedAt = null;
    }

    await task.save();
    res.json({ task: formatTask(task) });
  } catch (error) {
    next(error);
  }
}

async function updateTaskStatus(req, res, next) {
  try {
    const task = await findOwnedTask(req.params.id, req.user.id, res);
    if (!task) return;

    const body = req.body || {};
    const status = cleanText(body.status);
    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Choose a valid status.",
        errors: ["Choose a valid status."]
      });
    }

    const wasCompleted = task.status === "Completed";
    task.status = status;
    if (status === "Completed" && !wasCompleted) {
      task.completedAt = new Date();
    } else if (status !== "Completed") {
      task.completedAt = null;
    }
    await task.save();

    res.json({ task: formatTask(task) });
  } catch (error) {
    next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await findOwnedTask(req.params.id, req.user.id, res);
    if (!task) return;

    await task.deleteOne();
    res.json({ message: "Task deleted." });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask
};
