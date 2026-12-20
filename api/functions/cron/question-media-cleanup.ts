import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAllExamDbs } from '../../src/db.js';
import { requireCronAuth } from '../../src/cronAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  if (!requireCronAuth(req, res)) return;

  const examDbs = await getAllExamDbs();
  const staleSoftDeletedAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 14);

  let candidatesChecked = 0;
  let hardDeleted = 0;
  for (const { db: examDb } of examDbs) {
    const assets = examDb.collection('question_media_assets');
    const questions = examDb.collection('questions');

    const softDeleted = await assets
      .find({ isDeleted: true, deletedAt: { $lte: staleSoftDeletedAt } }, { projection: { _id: 1 } })
      .limit(500)
      .toArray();
    candidatesChecked += softDeleted.length;

    const hardDeleteIds = [] as import('mongodb').ObjectId[];
    for (const asset of softDeleted) {
      const refs = await questions.countDocuments({ mediaAssetIds: asset._id, isDeleted: { $ne: true } });
      if (refs === 0) hardDeleteIds.push(asset._id);
    }

    if (hardDeleteIds.length) {
      const r = await assets.deleteMany({ _id: { $in: hardDeleteIds } });
      hardDeleted += r.deletedCount;
    }
  }

  return res.status(200).json({
    success: true,
    data: {
      candidatesChecked,
      hardDeleted,
    },
  });
}
