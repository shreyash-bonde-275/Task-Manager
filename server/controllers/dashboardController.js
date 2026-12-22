const { Task, todayUTC, formatTask } = require("../models/Task");

function parseTzOffset(rawValue) {
  const parsed = Number.parseInt(String(rawValue ?? ""), 10);
  if (Number.isNaN(parsed) || parsed < -840 || parsed > 840) {
    return 0;
  }
  return parsed;
}

function getLocalDayKey(date, tzOffsetMinutes) {
  const shifted = new Date(date.getTime() - tzOffsetMinutes * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function getDashboard(req, res, next) {
  try {
    const allTasks = await Task.find({ user: req.user.id }).sort({ dueDate: 1 }).lean();
    const today = todayUTC();
    const tzOffset = parseTzOffset(req.query.tzOffset);

    const counts = {
      Pending: 0,
      "In Progress": 0,
      Completed: 0
    };

    let overdue = 0;
    const upcoming = [];
    const completedByDay = new Map();

    for (const task of allTasks) {
      counts[task.status] = (counts[task.status] || 0) + 1;

      if (task.status !== "Completed") {
        if (task.dueDate < today) {
          overdue += 1;
        } else if (upcoming.length < 5) {
          upcoming.push(formatTask(task));
        }
      } else if (task.completedAt) {
        const key = getLocalDayKey(new Date(task.completedAt), tzOffset);
        completedByDay.set(key, (completedByDay.get(key) || 0) + 1);
      }
    }

    const total = allTasks.length;
    const rate = total > 0 ? Math.round((counts.Completed / total) * 100) : 0;

    const nowShifted = new Date(Date.now() - tzOffset * 60 * 1000);
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const shiftedDay = new Date(
        Date.UTC(
          nowShifted.getUTCFullYear(),
          nowShifted.getUTCMonth(),
          nowShifted.getUTCDate() - i
        )
      );
      const year = shiftedDay.getUTCFullYear();
      const month = String(shiftedDay.getUTCMonth() + 1).padStart(2, "0");
      const dayNum = String(shiftedDay.getUTCDate()).padStart(2, "0");
      const dayKey = `${year}-${month}-${dayNum}`;

      trend.push({
        label: shiftedDay.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
        value: completedByDay.get(dayKey) || 0
      });
    }

    res.json({ counts, total, rate, overdue, upcoming, trend });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboard };
