import { SLOTS, normalizeSlot, summarizeTasks } from './slots.js';

export function buildDayViewModel(day) {
  const slots = (day && day.slots) || [];
  return SLOTS.map((s) => {
    const raw = slots.find((x) => x.slotId === s.id);
    const { tasks } = normalizeSlot(raw);
    const summary = summarizeTasks(tasks);
    return {
      slotId: s.id,
      start: s.start,
      end: s.end,
      tasks,
      activity: summary.activity,
      pleasure: summary.pleasure,
      importance: summary.importance,
    };
  });
}
