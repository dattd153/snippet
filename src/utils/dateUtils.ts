/**
 * Calculates the due date based on working hours and business days.
 * Working hours: 08:00 - 12:00 and 13:00 - 17:00 (8 hours/day)
 * Working days: Monday to Friday
 */
export const calculateDueDate = (startDate: Date, workingHours: number): Date => {
  let current = new Date(startDate);
  let remainingMinutes = Math.round(workingHours * 60);

  // Normalize start time if it's outside working hours or on a weekend
  normalizeToWorkingTime(current);

  while (remainingMinutes > 0) {
    const dayEnd = new Date(current);
    dayEnd.setHours(17, 0, 0, 0);

    const morningEnd = new Date(current);
    morningEnd.setHours(12, 0, 0, 0);

    const afternoonStart = new Date(current);
    afternoonStart.setHours(13, 0, 0, 0);

    // If currently in morning session
    if (current < morningEnd) {
      const availableMinutes = (morningEnd.getTime() - current.getTime()) / 60000;
      if (remainingMinutes <= availableMinutes) {
        current.setMinutes(current.getMinutes() + remainingMinutes);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= availableMinutes;
        current = afternoonStart; // Jump to afternoon session
      }
    } 
    // If currently in afternoon session
    else if (current >= afternoonStart && current < dayEnd) {
      const availableMinutes = (dayEnd.getTime() - current.getTime()) / 60000;
      if (remainingMinutes <= availableMinutes) {
        current.setMinutes(current.getMinutes() + remainingMinutes);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= availableMinutes;
        moveToNextWorkingDay(current);
      }
    }
    // If somehow between 12:00 and 13:00
    else if (current >= morningEnd && current < afternoonStart) {
      current = afternoonStart;
    }
    // If after 17:00
    else {
      moveToNextWorkingDay(current);
    }
  }

  return current;
};

const normalizeToWorkingTime = (date: Date) => {
  const day = date.getDay();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  // Weekend: Move to Monday 08:00
  if (day === 0 || day === 6) {
    moveToNextWorkingDay(date);
    return;
  }

  // Before 08:00: Move to 08:00 same day
  if (timeInMinutes < 8 * 60) {
    date.setHours(8, 0, 0, 0);
  }
  // Between 12:00 and 13:00: Move to 13:00 same day
  else if (timeInMinutes >= 12 * 60 && timeInMinutes < 13 * 60) {
    date.setHours(13, 0, 0, 0);
  }
  // After 17:00: Move to next working day 08:00
  else if (timeInMinutes >= 17 * 60) {
    moveToNextWorkingDay(date);
  }
};

const moveToNextWorkingDay = (date: Date) => {
  date.setDate(date.getDate() + 1);
  date.setHours(8, 0, 0, 0);

  // Skip weekends
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
};

export const formatDateTime = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${d} ${h}:${min}`;
};

export const getCalendarGrid = (year: number, month: number): (Date | null)[] => {
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  const grid: (Date | null)[] = [];
  
  // Padding for the first week
  for (let i = 0; i < firstDayOfMonth; i++) {
    grid.push(null);
  }
  
  // Days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    grid.push(new Date(year, month, i));
  }
  
  // Padding for the last week to make it a multiple of 7
  while (grid.length % 7 !== 0) {
    grid.push(null);
  }
  
  return grid;
};

export const isSameDay = (d1: Date, d2: Date): boolean => {
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
};
