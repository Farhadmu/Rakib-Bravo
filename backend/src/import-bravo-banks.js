const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Load backend/.env if present
try {
  const envPath = path.join(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const envLines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of envLines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const key = trimmed.substring(0, idx).trim();
        let val = trimmed.substring(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.substring(1, val.length - 1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
} catch (e) {}

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function importBravoQuestionBanks() {
  const dataPath = path.join(__dirname, '../prisma/bravo-iq-banks.json');
  const raw = fs.readFileSync(dataPath, 'utf-8');
  const bankData = JSON.parse(raw);

  console.log(`Loaded ${bankData.totalBanks} Bravo Academy question banks (${bankData.totalQuestions} questions).`);

  // 1. Delete ALL previous/fake question data cleanly
  console.log('Deleting all existing/fake question data from database...');
  await prisma.examAnswer.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.questionImportItem.deleteMany();
  await prisma.questionImportJob.deleteMany();
  await prisma.examCategory.deleteMany();
  console.log('All previous question records cleared.');

  // 2. Create the 10 ExamCategories for IQ Practice Test 1..10
  const categoryMap = {};
  for (const bank of bankData.banks) {
    const cat = await prisma.examCategory.create({
      data: {
        name: bank.title,
        slug: bank.slug,
        description: bank.description
      }
    });
    categoryMap[bank.slug] = cat.id;
  }
  console.log(`Created ${Object.keys(categoryMap).length} official Question Bank categories.`);

  // 3. Batch insert all 999 questions and options with stable chronological timestamps
  const baseTime = Date.now() - bankData.questions.length * 1000;
  const questionRows = [];
  const optionRows = [];

  for (let i = 0; i < bankData.questions.length; i++) {
    const q = bankData.questions[i];
    const qId = crypto.randomUUID();
    const createdAt = new Date(baseTime + i * 1000);

    questionRows.push({
      id: qId,
      questionText: q.questionText,
      categoryId: categoryMap[q.bankSlug],
      iqSection: q.iqSection || 'VERBAL',
      subcategory: q.bankTitle,
      difficulty: q.difficulty || 'MEDIUM',
      questionType: 'MCQ',
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      timeLimitSec: q.timeLimitSec || 30,
      tags: q.bankSlug,
      sourceInfo: 'BRAVO_ARCHIVE_10_BANKS',
      isPublished: true,
      isAiGenerated: false,
      confidenceScore: 1.0,
      requiresReview: false,
      createdAt,
      updatedAt: createdAt
    });

    for (const [key, text] of Object.entries(q.options)) {
      optionRows.push({
        id: crypto.randomUUID(),
        questionId: qId,
        key,
        text: String(text)
      });
    }
  }

  const chunkSize = 250;
  for (let i = 0; i < questionRows.length; i += chunkSize) {
    await prisma.question.createMany({
      data: questionRows.slice(i, i + chunkSize)
    });
  }
  for (let i = 0; i < optionRows.length; i += chunkSize) {
    await prisma.questionOption.createMany({
      data: optionRows.slice(i, i + chunkSize)
    });
  }

  const [finalQCount, finalOptCount, finalCats] = await Promise.all([
    prisma.question.count(),
    prisma.questionOption.count(),
    prisma.examCategory.count()
  ]);

  console.log(`Import complete: ${finalCats} banks, ${finalQCount} questions, ${finalOptCount} options.`);
}

if (require.main === module) {
  importBravoQuestionBanks()
    .catch((err) => {
      console.error('Import failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { importBravoQuestionBanks };
