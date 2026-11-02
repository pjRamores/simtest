import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { isValidExamSlug } from '@simtest/shared';
import { requireUser } from "../../src/auth.js";
import { getExamDb } from "../../src/db.js";
import { getExamSlug } from "../../src/examRequest.js";

// Streams an uploaded question media asset's raw bytes to any authenticated user.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const id = String(req.query.id ?? '');
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid asset id' });
  }

  // Callers that manage a different exam context (e.g. admin pages) pass the
  // slug explicitly since <img>/blob requests can't set the X-Exam-Slug header.
  const slugParam = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  const slug = typeof slugParam === 'string' && isValidExamSlug(slugParam) ? slugParam : getExamSlug(req);
  const db = await getExamDb(slug);

  const asset = await db.collection('question_media_assets').findOne({ _id: new ObjectId(id) });
  if (!asset || asset.isDeleted) {
    return res.status(404).json({ success: false, error: 'Asset not found' });
  }

  const buffer = Buffer.from(String(asset.dataBase64 ?? ''), 'base64');
  res.setHeader('Content-Type', String(asset.mimeType ?? 'application/octet-stream'));
  res.setHeader('Content-Length', String(buffer.length));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  return res.status(200).send(buffer);
}
