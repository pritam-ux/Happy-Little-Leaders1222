// Diary photos are uploaded before the day is saved. Ones never attached to a
// diary page (the teacher removed them or left without saving) are deleted
// after a day, so they don't sit in the database for good.
const mongoose = require('mongoose');

async function removeOrphanPhotos(now = new Date()) {
  const Photo = mongoose.model('Photo');
  const Diary = mongoose.model('Diary');
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const old = await Photo.find({ kind: 'diary', createdAt: mongoose.trusted({ $lt: cutoff }) }).select('_id').lean();
  if (!old.length) return 0;
  const used = new Set((await Diary.distinct('photos')).map(String));
  const orphans = old.map((p) => p._id).filter((id) => !used.has(String(id)));
  if (!orphans.length) return 0;
  const { deletedCount } = await Photo.deleteMany({ _id: mongoose.trusted({ $in: orphans }) });
  return deletedCount;
}

function startCleanupSchedule() {
  const run = () => removeOrphanPhotos().catch((err) => console.error('Photo cleanup failed:', err.message));
  const timer = setInterval(run, 6 * 60 * 60 * 1000);
  timer.unref();
  run();
  return timer;
}

module.exports = { removeOrphanPhotos, startCleanupSchedule };
