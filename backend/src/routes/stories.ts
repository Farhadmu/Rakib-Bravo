import express, { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import prisma from '../lib/prisma';
import { extractAuthUser, validateAuthSession } from '../lib/auth';

const router = Router();

const STORIES_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'stories');
fs.mkdirSync(STORIES_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_EXT: Record<string, { ext: string; type: 'IMAGE' | 'VIDEO' }> = {
  'image/jpeg': { ext: 'jpg', type: 'IMAGE' },
  'image/jpg': { ext: 'jpg', type: 'IMAGE' },
  'image/png': { ext: 'png', type: 'IMAGE' },
  'image/webp': { ext: 'webp', type: 'IMAGE' },
  'video/mp4': { ext: 'mp4', type: 'VIDEO' },
  'video/webm': { ext: 'webm', type: 'VIDEO' },
  'video/quicktime': { ext: 'mov', type: 'VIDEO' },
};

// POST /api/stories/upload (Raw binary image or video upload for candidates/admin)
router.post(
  '/upload',
  express.raw({ type: ['image/*', 'video/*'], limit: '25mb' }),
  async (req: Request, res: Response) => {
    try {
      const session = await validateAuthSession(req);
      if (!session.auth) {
        return res.status(401).json({
          success: false,
          code: session.reason,
          error: 'Sign in required to upload media.'
        });
      }

      const rawMime = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const spec = ALLOWED_MIME_EXT[rawMime];
      if (!spec) {
        return res.status(400).json({
          success: false,
          error: 'Unsupported format. Upload JPG, PNG, WebP image or MP4/WebM video (max 25MB).'
        });
      }

      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return res.status(400).json({ success: false, error: 'Empty upload payload.' });
      }

      const fileName = `${crypto.randomUUID()}.${spec.ext}`;
      const fullPath = path.join(STORIES_UPLOAD_DIR, fileName);
      await fs.promises.writeFile(fullPath, buf);

      return res.status(201).json({
        success: true,
        mediaType: spec.type,
        mediaUrl: `/api/uploads/stories/${fileName}`
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
);

// GET /api/stories (Public + signed-in view with reaction breakdown and comments)
router.get('/', async (req: Request, res: Response) => {
  try {
    const viewer = extractAuthUser(req);
    const { force, mine } = req.query;

    const where: any = {};
    if (force && String(force).toUpperCase() !== 'ALL') {
      where.forceBranch = String(force).toUpperCase();
    }
    if (mine === 'true' && viewer) {
      where.userId = viewer.userId;
    }

    const stories = await prisma.successStory.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            targetForce: true,
            role: true,
            studentProfile: {
              select: { collegeOrUniversity: true }
            }
          }
        },
        reactions: {
          select: {
            userId: true,
            reactionType: true
          }
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                role: true
              }
            }
          },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = stories.map((st) => {
      const counts: Record<string, number> = { SALUTE: 0, CLAP: 0, FIRE: 0, HEART: 0 };
      let myReaction: string | null = null;
      for (const r of st.reactions) {
        counts[r.reactionType] = (counts[r.reactionType] || 0) + 1;
        if (viewer && r.userId === viewer.userId) {
          myReaction = r.reactionType;
        }
      }
      return {
        id: st.id,
        title: st.title,
        description: st.description,
        forceBranch: st.forceBranch,
        courseBatch: st.courseBatch,
        mediaType: st.mediaType,
        mediaUrl: st.mediaUrl,
        createdAt: st.createdAt,
        author: {
          id: st.user.id,
          name: st.user.name,
          avatarUrl: st.user.avatarUrl,
          targetForce: st.user.targetForce,
          role: st.user.role,
          collegeOrUniversity: st.user.studentProfile?.collegeOrUniversity || null
        },
        reactionCounts: counts,
        totalReactions: st.reactions.length,
        myReaction,
        comments: st.comments
      };
    });

    return res.json({ success: true, stories: formatted });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stories (Candidate creates a success story)
router.post('/', async (req: Request, res: Response) => {
  try {
    const session = await validateAuthSession(req);
    if (!session.auth) {
      return res.status(401).json({
        success: false,
        code: session.reason,
        error: 'Please sign in to publish your success story.'
      });
    }

    const { title, description, forceBranch, courseBatch, mediaType, mediaUrl } = req.body || {};
    if (!title || !String(title).trim() || !description || !String(description).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Story title and description are required.'
      });
    }

    const normMediaType =
      mediaType === 'IMAGE' || mediaType === 'VIDEO' ? mediaType : 'NONE';

    const created = await prisma.successStory.create({
      data: {
        userId: session.auth.userId,
        title: String(title).trim().slice(0, 140),
        description: String(description).trim(),
        forceBranch: forceBranch ? String(forceBranch).toUpperCase() : 'ARMY',
        courseBatch: courseBatch ? String(courseBatch).trim() : null,
        mediaType: normMediaType,
        mediaUrl: mediaUrl ? String(mediaUrl).trim() : null
      }
    });

    return res.status(201).json({ success: true, story: created });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stories/:id/react (Toggle or switch reaction on a success story)
router.post('/:id/react', async (req: Request, res: Response) => {
  try {
    const session = await validateAuthSession(req);
    if (!session.auth) {
      return res.status(401).json({
        success: false,
        code: session.reason,
        error: 'Please sign in to react to stories.'
      });
    }

    const allowed = ['SALUTE', 'CLAP', 'FIRE', 'HEART'];
    const reactionType = allowed.includes(String(req.body?.reactionType || '').toUpperCase())
      ? String(req.body.reactionType).toUpperCase()
      : 'SALUTE';

    const existing = await prisma.successStoryReaction.findUnique({
      where: {
        storyId_userId: {
          storyId: req.params.id,
          userId: session.auth.userId
        }
      }
    });

    let myReaction: string | null = reactionType;
    if (existing) {
      if (existing.reactionType === reactionType) {
        await prisma.successStoryReaction.delete({ where: { id: existing.id } });
        myReaction = null;
      } else {
        await prisma.successStoryReaction.update({
          where: { id: existing.id },
          data: { reactionType }
        });
      }
    } else {
      await prisma.successStoryReaction.create({
        data: {
          storyId: req.params.id,
          userId: session.auth.userId,
          reactionType
        }
      });
    }

    const all = await prisma.successStoryReaction.findMany({
      where: { storyId: req.params.id },
      select: { reactionType: true }
    });
    const reactionCounts: Record<string, number> = { SALUTE: 0, CLAP: 0, FIRE: 0, HEART: 0 };
    for (const r of all) {
      reactionCounts[r.reactionType] = (reactionCounts[r.reactionType] || 0) + 1;
    }

    return res.json({
      success: true,
      myReaction,
      reactionCounts,
      totalReactions: all.length
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stories/:id/comments (Post a comment inside story comment box)
router.post('/:id/comments', async (req: Request, res: Response) => {
  try {
    const session = await validateAuthSession(req);
    if (!session.auth) {
      return res.status(401).json({
        success: false,
        code: session.reason,
        error: 'Please sign in to post a comment.'
      });
    }

    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ success: false, error: 'Comment message cannot be empty.' });
    }

    const comment = await prisma.successStoryComment.create({
      data: {
        storyId: req.params.id,
        userId: session.auth.userId,
        message: message.slice(0, 1000)
      },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true, role: true }
        }
      }
    });

    return res.status(201).json({ success: true, comment });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/stories/:id (Owner or Admin)
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const session = await validateAuthSession(req);
    if (!session.auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const story = await prisma.successStory.findUnique({ where: { id: req.params.id } });
    if (!story) {
      return res.status(404).json({ success: false, error: 'Story not found.' });
    }
    if (story.userId !== session.auth.userId && session.auth.role !== 'ADMIN') {
      return res.status(403).json({ success: false, error: 'Permission denied.' });
    }

    await prisma.successStory.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Success story deleted.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/stories/:storyId/comments/:commentId
router.delete('/:storyId/comments/:commentId', async (req: Request, res: Response) => {
  try {
    const session = await validateAuthSession(req);
    if (!session.auth) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const comment = await prisma.successStoryComment.findUnique({
      where: { id: req.params.commentId }
    });
    if (!comment) {
      return res.status(404).json({ success: false, error: 'Comment not found.' });
    }
    if (comment.userId !== session.auth.userId && session.auth.role !== 'ADMIN') {
      return res.status(403).json({ success: false, error: 'Permission denied.' });
    }

    await prisma.successStoryComment.delete({ where: { id: req.params.commentId } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
