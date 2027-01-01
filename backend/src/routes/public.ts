import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

// GET /api/public/notices (Published notices for Notice Board)
router.get('/notices', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const where: any = { isPublished: true };
    if (category && String(category).toUpperCase() !== 'ALL') {
      where.category = String(category).toUpperCase();
    }

    const notices = await prisma.notice.findMany({
      where,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }]
    });

    return res.json({ success: true, notices });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/public/gallery (Curated Academy photography + candidate success photos)
router.get('/gallery', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const where: any = { isPublished: true };
    if (category && String(category).toUpperCase() !== 'ALL') {
      where.category = String(category).toUpperCase();
    }

    const [galleryItems, storyPhotos] = await Promise.all([
      prisma.galleryItem.findMany({
        where,
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }]
      }),
      category && String(category).toUpperCase() !== 'ALL' && String(category).toUpperCase() !== 'CADET_STORIES'
        ? Promise.resolve([])
        : prisma.successStory.findMany({
            where: { mediaType: 'IMAGE', mediaUrl: { not: null } },
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: 'desc' },
            take: 18
          })
    ]);

    const cadetMoments = storyPhotos.map((s) => ({
      id: `story-${s.id}`,
      title: s.title,
      caption: `${s.user.name}${s.courseBatch ? ` · ${s.courseBatch}` : ''}`,
      category: 'CADET_STORIES',
      imageUrl: s.mediaUrl!,
      createdAt: s.createdAt
    }));

    const items =
      String(category || '').toUpperCase() === 'CADET_STORIES'
        ? cadetMoments
        : [...galleryItems, ...cadetMoments];

    return res.json({ success: true, items });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
