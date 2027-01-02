import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { extractAuthUser } from '../lib/auth';

const router = Router();

function safeParseArray(val: any): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return val
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

// GET /api/home
router.get('/', async (req: Request, res: Response) => {
  try {
    const auth = extractAuthUser(req);
    const now = new Date();

    let isMember = auth?.role === 'ADMIN';
    if (!isMember && auth?.userId) {
      const activeGrant = await prisma.enrollment.findFirst({
        where: {
          userId: auth.userId,
          status: 'ACTIVE',
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
        },
        select: { id: true }
      });
      isMember = Boolean(activeGrant);
    }

    const [
      coursesCount,
      questionsCount,
      quizzesCount,
      nonAdminUsersCount,
      activeTestimonialsCount,
      cmsContent,
      rawFeaturedCourses,
      videos,
      testimonials,
      faqs,
      features,
      branches
    ] = await Promise.all([
      prisma.course.count({ where: { status: 'PUBLISHED' } }),
      prisma.question.count({ where: { isPublished: true } }),
      prisma.examCategory.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: { not: 'ADMIN' }, isActive: true } }),
      prisma.testimonial.count({ where: { isActive: true } }),
      prisma.homepageContent.findUnique({ where: { id: 'default-homepage' } }),
      prisma.course.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 3
      }),
      prisma.facebookVideo.findMany({
        where: { isPublished: true },
        orderBy: { orderIndex: 'asc' },
        take: 6
      }),
      prisma.testimonial.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 6
      }),
      prisma.faqItem.findMany({
        where: { isActive: true },
        orderBy: { orderIndex: 'asc' },
        take: 8
      }),
      prisma.feature.findMany({
        where: { isActive: true },
        orderBy: { order: 'asc' }
      }),
      prisma.branch.findMany({
        include: {
          _count: { select: { papers: true } }
        },
        orderBy: [{ order: 'asc' }, { name: 'asc' }]
      })
    ]);

    const featuredCourses = rawFeaturedCourses.map((c) => ({
      ...c,
      features: safeParseArray(c.includedFeatures)
    }));

    const site = cmsContent || {
      id: 'default-homepage',
      siteName: 'Bravo Academy',
      motto: 'BANGLADESH DEFENSE FORCES · SELECTION ACADEMY',
      heroTitle: 'YOUR DEFENSE JOURNEY STARTS HERE',
      heroSubtitle: 'Complete ISSB Preparation for Army, Navy & Air Force Officer Candidates.',
      primaryCtaText: 'START IQ PRACTICE',
      primaryCtaLink: '/exam/iq',
      secondaryCtaText: 'EXPLORE COURSES',
      secondaryCtaLink: '/courses',
      announcementText: 'Batch 93 BMA Long Course & 84 BAFA Special Prep Open! Enroll Today.',
      countdownTitle: null,
      countdownTarget: null,
      whatsappNumber: null,
      whatsappGroup1Name: 'Preliminary Group',
      whatsappGroup1Link: null,
      whatsappGroup1MembersOnly: false,
      whatsappGroup2Name: 'Bravo Academy ISSB Community',
      whatsappGroup2Link: null,
      whatsappGroup2MembersOnly: false,
      facebookLink: 'https://www.facebook.com/share/1bsgnmdu2m/',
      youtubeLink: null,
      founderName: 'Tarekul Islam Rakib',
      founderTitle: 'Founder & Main Instructor',
      founderPhoto: '/images/founder-tarekul.jpg',
      founderBio:
        'Dedicated ISSB preparation mentor guiding Bangladesh Army, Navy, and Air Force officer candidates through structured IQ, PPDT, Psychological Tests, and GTO command readiness.'
    };

    const whatsappGroups = [
      {
        name: site.whatsappGroup1Name,
        link: site.whatsappGroup1Link,
        membersOnly: site.whatsappGroup1MembersOnly
      },
      {
        name: site.whatsappGroup2Name,
        link: site.whatsappGroup2Link,
        membersOnly: site.whatsappGroup2MembersOnly
      }
    ].filter((g) => g.link && (!g.membersOnly || isMember));

    return res.json({
      success: true,
      stats: {
        totalStudents: nonAdminUsersCount,
        availableCourses: coursesCount,
        totalQuestions: questionsCount,
        totalQuizzes: quizzesCount,
        successfulCandidates: activeTestimonialsCount
      },
      cms: {
        ...site,
        whatsappGroups
      },
      featuredCourses,
      videos,
      testimonials,
      faqs,
      features,
      branches
    });
  } catch (error: any) {
    console.error('Error fetching home data:', error);
    return res.status(500).json({ success: false, error: 'Failed to load home data' });
  }
});

// GET /api/home/branches (Public Past-Paper Branches)
router.get('/branches', async (_req: Request, res: Response) => {
  try {
    const branches = await prisma.branch.findMany({
      include: {
        papers: { orderBy: [{ year: 'desc' }, { order: 'asc' }] },
        _count: { select: { papers: true } }
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }]
    });
    return res.json({ success: true, branches });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/home/branches/:slug
router.get('/branches/:slug', async (req: Request, res: Response) => {
  try {
    const branch = await prisma.branch.findUnique({
      where: { slug: req.params.slug },
      include: {
        papers: { orderBy: [{ year: 'desc' }, { order: 'asc' }] }
      }
    });
    if (!branch) {
      return res.status(404).json({ success: false, error: 'Branch not found.' });
    }
    return res.json({ success: true, branch, papers: branch.papers });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
