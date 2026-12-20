
const importantKeywords = [
  "explain",
  "describe",
  "discuss",
  "define",
  "compare",
  "differentiate",
  "advantages",
  "disadvantages",
  "importance",
  "applications",
  "principles",
  "architecture",
  "working",
  "types",
  "features",
  "characteristics"
];

function normalize(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function getSimilarity(a, b) {
  const wordsA = new Set(normalize(a).match(/[a-z0-9]+/g) || []);
  const wordsB = new Set(normalize(b).match(/[a-z0-9]+/g) || []);

  const common = [...wordsA].filter(word => wordsB.has(word));

  return common.length / Math.max(
    1,
    new Set([...wordsA, ...wordsB]).size
  );
}

function calculateScore(question, allQuestions) {
  const text = normalize(question);
  let score = 0;

  importantKeywords.forEach(keyword => {
    if (text.includes(keyword)) score += 2;
  });

  if (text.length > 80) score += 1;
  if (text.length > 140) score += 1;

  const repeatedCount = allQuestions.filter(
    other => other !== question &&
    getSimilarity(question, other) >= 0.35
  ).length;

  score += repeatedCount * 3;

  return score;
}

export function selectImportantQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  const uniqueQuestions = [
    ...new Map(
      questions
        .filter(q => typeof q === "string" && q.trim())
        .map(q => [normalize(q), q.trim()])
    ).values()
  ];

  const scoredQuestions = uniqueQuestions.map(question => ({
    question,
    score: calculateScore(question, uniqueQuestions)
  }));

  scoredQuestions.sort((a, b) => b.score - a.score);

  const targetCount = Math.max(
    1,
    Math.ceil(uniqueQuestions.length * 0.55)
  );

  return scoredQuestions
    .slice(0, targetCount)
    .map(item => item.question);
}
