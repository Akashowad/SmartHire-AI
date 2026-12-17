import { detectSkills, TECH_SKILLS } from './skillsDatabase';

// ─── Industrial Matching Engine ───
// Implements TF-IDF + keyword overlap + semantic skill matching

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2);
}

function computeTF(tokens) {
  const tf = {};
  const total = tokens.length;
  for (const token of tokens) {
    tf[token] = (tf[token] || 0) + 1 / total;
  }
  return tf;
}

function computeIDF(documents) {
  const idf = {};
  const N = documents.length;

  for (const doc of documents) {
    const seen = new Set(tokenize(doc));
    for (const token of seen) {
      idf[token] = (idf[token] || 0) + 1;
    }
  }

  for (const token in idf) {
    idf[token] = Math.log(N / (idf[token] || 1)) + 1;
  }

  return idf;
}

function computeTFIDF(tf, idf) {
  const tfidf = {};
  for (const token in tf) {
    tfidf[token] = (tf[token] || 0) * (idf[token] || 0);
  }
  return tfidf;
}

function cosineSimilarity(vecA, vecB) {
  const allTokens = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  let dot = 0, magA = 0, magB = 0;

  for (const token of allTokens) {
    const a = vecA[token] || 0;
    const b = vecB[token] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function normalizeSkill(skill) {
  const raw = String(skill || '').toLowerCase().trim();
  const compact = raw.replace(/[.#+'\s-]/g, '');
  const aliases = {
    js: 'javascript', node: 'nodejs', nodejs: 'nodejs', ts: 'typescript',
    k8s: 'kubernetes', 'scikitlearn': 'scikitlearn', postgres: 'postgresql',
    'c#': 'csharp', csharp: 'csharp', 'c++': 'cplusplus', cplusplus: 'cplusplus',
  };
  return aliases[raw] || aliases[compact] || compact;
}

function skillOverlapScore(resumeSkills, jobSkills, jobText) {
  if (!resumeSkills.length) return 0;
  const normalizedResume = new Set(resumeSkills.map(normalizeSkill));
  const requiredSkills = jobSkills.length ? jobSkills : detectSkills(jobText);
  if (!requiredSkills.length) return 0;
  const normalizedRequired = [...new Set(requiredSkills.map(normalizeSkill).filter(Boolean))];
  if (!normalizedRequired.length) return 0;
  const matched = normalizedRequired.filter(skill => normalizedResume.has(skill));
  return matched.length / normalizedRequired.length;
}

function experienceScore(resumeData, jobText, roleText) {
  const reqPatterns = [
    /(\d+)\+?\s*years?\s+(?:of\s+)?experience/i,
    /minimum\s+(\d+)\s*years?/i,
    /at\s+least\s+(\d+)\s*years?/i,
    /(\d+)[\s-]*(\d+)?\s*years?\s+(?:of\s+)?(?:relevant\s+)?experience/i,
  ];

  let requiredYears = 0;
  for (const pattern of reqPatterns) {
    const match = jobText.match(pattern);
    if (match) {
      requiredYears = parseInt(match[1]);
      break;
    }
  }

  const isFresher = resumeData.is_fresher === true || resumeData.career_stage === 'fresher';
  const entryLevel = /\b(intern(ship)?|fresher|graduate|new grad|entry[ -]?level|junior|trainee|apprentice)\b/i.test(roleText);
  let score;

  if (isFresher) {
    if (entryLevel) score = 1;
    else if (requiredYears === 0) score = 0.85;
    else if (requiredYears <= 1) score = 0.7;
    else if (requiredYears <= 2) score = 0.45;
    else score = 0.15;
  } else {
    const resumeYears = Number(resumeData.experience_years) || 0;
    if (requiredYears === 0) score = 0.75;
    else if (resumeYears >= requiredYears) {
      score = Math.min(1.0, 0.7 + (resumeYears - requiredYears) * 0.05);
    } else {
      score = Math.max(0, 0.7 - (requiredYears - resumeYears) * 0.15);
    }
  }
  return { score, requiredYears, entryLevel };
}

export function calculateMatchScore(resumeData, job) {
  if (!resumeData || !job) return { match_percentage: 0, breakdown: {} };

  const resumeText = `${resumeData.text_content || ''} ${(resumeData.extracted_skills || []).join(' ')}`;
  const jobText = `${job.title || ''} ${job.description || ''} ${job.excerpt || ''} ${(job.tags || []).join(' ')}`;
  const roleText = `${job.title || ''} ${job.category || ''} ${job.job_type || ''} ${(job.tags || []).join(' ')}`;
  const isFresher = resumeData.is_fresher === true || resumeData.career_stage === 'fresher';

  const resumeTokens = tokenize(resumeText);
  const jobTokens = tokenize(jobText);

  // TF-IDF similarity
  const documents = [resumeText, jobText];
  const idf = computeIDF(documents);
  const resumeTF = computeTF(resumeTokens);
  const jobTF = computeTF(jobTokens);
  const resumeTFIDF = computeTFIDF(resumeTF, idf);
  const jobTFIDF = computeTFIDF(jobTF, idf);
  const tfidfScore = cosineSimilarity(resumeTFIDF, jobTFIDF);

  // Skill overlap
  const resumeSkills = [...new Set([
    ...(resumeData.extracted_skills || []),
    ...detectSkills(resumeText),
  ])];
  const knownSkills = new Set([...TECH_SKILLS].map(normalizeSkill));
  const declaredSkills = [...(job.skills_required || []), ...(job.tags || [])]
    .filter((skill) => knownSkills.has(normalizeSkill(skill)));
  const canonicalSkills = new Map();
  [...declaredSkills, ...detectSkills(jobText)].forEach((skill) => {
    const key = normalizeSkill(skill);
    if (key && !canonicalSkills.has(key)) canonicalSkills.set(key, skill);
  });
  const jobSkills = [...canonicalSkills.values()];
  const skillScore = skillOverlapScore(resumeSkills, jobSkills, jobText);

  // Experience match
  const experienceFit = experienceScore(resumeData, jobText, roleText);
  const expScore = experienceFit.score;

  // Title relevance bonus
  const resumeSkillsLower = resumeSkills.map(normalizeSkill);
  const jobTitleLower = (job.title || '').toLowerCase();
  const titleBonus = resumeSkillsLower.some(skill => skill && normalizeSkill(jobTitleLower).includes(skill)) ? 1 : 0;

  // Weighted combination
  const weights = {
    tfidf: 0.25,
    skills: 0.55,
    experience: 0.15,
    title: 0.05,
  };

  const rawScore =
    tfidfScore * weights.tfidf +
    skillScore * weights.skills +
    expScore * weights.experience +
    titleBonus * weights.title;

  // Normalize to 0-100
  const matchPercentage = Math.round(Math.min(100, Math.max(0, rawScore * 100)));

  return {
    match_percentage: matchPercentage,
    breakdown: {
      tfidf: Math.round(tfidfScore * 100),
      skills: Math.round(skillScore * 100),
      experience: Math.round(expScore * 100),
      titleBonus: Math.round(titleBonus * 100),
      requiredSkillCount: new Set(jobSkills.map(normalizeSkill).filter(Boolean)).size,
    },
    matchedSkills: jobSkills.filter(skill => resumeSkillsLower.includes(normalizeSkill(skill))),
    missingSkills: jobSkills.filter(skill => !resumeSkillsLower.includes(normalizeSkill(skill))),
    career_stage: isFresher ? 'fresher' : (resumeData.career_stage || 'experienced'),
    entry_level_fit: isFresher && experienceFit.entryLevel,
    experience_note: isFresher
      ? (experienceFit.entryLevel
        ? 'The listing mentions internship, graduate, junior, or entry-level work.'
        : (experienceFit.requiredYears > 0
          ? `The listing asks for ${experienceFit.requiredYears}+ years of experience.`
          : 'No experience requirement was detected in the listing text.'))
      : (experienceFit.requiredYears === 0
        ? 'The listing does not state a years-of-experience requirement.'
        : `The listing asks for ${experienceFit.requiredYears}+ years of experience.`),
  };
}
