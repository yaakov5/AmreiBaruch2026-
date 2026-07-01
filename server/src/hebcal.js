const { HDate, Sedra } = require('@hebcal/core');

/**
 * Returns the Saturday (Shabbat) that closes the week (Sun-Sat) containing `date`.
 */
function shabbatOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun ... 6=Sat
  const daysUntilSaturday = 6 - day;
  d.setDate(d.getDate() + daysUntilSaturday);
  return d;
}

/**
 * Computes the Hebrew date string and parasha name (Hebrew) for a Gregorian date.
 * Parasha lookup uses the Sedra for the Saturday of that date's week, since a
 * parasha is defined per-Shabbat.
 */
function getHebrewDateInfo(date) {
  const d = new Date(date);
  const hd = new HDate(d);
  const hebrewDate = hd.render('he');

  const satDate = shabbatOfWeek(d);
  const satHd = new HDate(satDate);
  let parasha = null;
  try {
    const sedra = new Sedra(satHd.getFullYear(), false);
    parasha = sedra.getString(satHd, 'he');
  } catch (err) {
    parasha = null;
  }

  return { hebrewDate, parasha };
}

module.exports = { getHebrewDateInfo, shabbatOfWeek };
