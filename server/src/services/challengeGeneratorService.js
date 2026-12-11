const CHALLENGE_TEMPLATES = [
  {
    category: 'TREES',
    difficulty: 'MEDIUM',
    title: 'Plant a sapling',
    description:
      'Plant a tree or flower sapling in a campus garden bed or home pot and upload a photo of your planted sapling.',
    points: 25,
    estimatedCO2Reduction: 1.5,
    duration: 20,
  },
  {
    category: 'WATER',
    difficulty: 'EASY',
    title: 'Water campus or home plants',
    description:
      'Water plants, saplings, or garden beds responsibly using a watering can or mug without wasting water.',
    points: 15,
    estimatedCO2Reduction: 0.4,
    duration: 10,
  },
  {
    category: 'WASTE',
    difficulty: 'EASY',
    title: 'Clean up & segregate litter',
    description:
      'Pick up plastic or paper litter in your campus area and dispose of it cleanly into the right recycling bin.',
    points: 20,
    estimatedCO2Reduction: 0.9,
    duration: 15,
  },
  {
    category: 'CAMPUS',
    difficulty: 'EASY',
    title: 'Clean your campus or study space',
    description:
      'Clean and organize a shared classroom desk, corridor, or outdoor seating area and clear away waste properly.',
    points: 15,
    estimatedCO2Reduction: 0.3,
    duration: 15,
  },
  {
    category: 'ENERGY',
    difficulty: 'EASY',
    title: 'Power down idle lights & fans',
    description:
      'Switch off lights, fans, and unused electrical devices in an empty classroom, lab, or study room.',
    points: 15,
    estimatedCO2Reduction: 0.6,
    duration: 10,
  },
  {
    category: 'TRANSPORT',
    difficulty: 'EASY',
    title: 'Walk or cycle for your commute',
    description:
      'Choose walking, cycling, or public transit instead of a private vehicle for your campus trip today.',
    points: 20,
    estimatedCO2Reduction: 1.2,
    duration: 20,
  },
  {
    category: 'FOOD',
    difficulty: 'MEDIUM',
    title: 'Enjoy a zero-waste eco meal',
    description:
      'Have a plant-forward meal using reusable cutlery or containers and leave zero food waste behind.',
    points: 20,
    estimatedCO2Reduction: 1.4,
    duration: 20,
  },
  {
    category: 'COMMUNITY',
    difficulty: 'MEDIUM',
    title: 'Team up to clean or water plants',
    description:
      'Join a classmate to water campus greenery or clean up plastic waste around a campus building.',
    points: 25,
    estimatedCO2Reduction: 0.8,
    duration: 20,
  },
];

function normalizeCategory(category) {
  if (!category) return null;

  const normalized = String(category).trim().toUpperCase();

  const aliases = {
    TRANSPORTATION: 'TRANSPORT',
    TRANSIT: 'TRANSPORT',
    ELECTRICITY: 'ENERGY',
    FOOD: 'FOOD',
    DIET: 'FOOD',
    WASTE: 'WASTE',
    WATER: 'WATER',
    COMMUNITY: 'COMMUNITY',
    TREES: 'TREES',
    CAMPUS: 'CAMPUS',
  };

  return aliases[normalized] || normalized;
}

function getCategoryTemplate(category) {
  const normalizedCategory = normalizeCategory(category);

  if (!normalizedCategory) return null;

  return (
    CHALLENGE_TEMPLATES.find(
      (template) => template.category === normalizedCategory
    ) || null
  );
}

function generateFallbackChallenge({
  highestImpactCategory = null,
  recentCategories = [],
}) {
  const preferredCategory = normalizeCategory(highestImpactCategory);

  // First preference: address the student's highest-impact carbon category.
  if (preferredCategory) {
    const preferredTemplate = getCategoryTemplate(preferredCategory);

    if (preferredTemplate) {
      return {
        ...preferredTemplate,
        generatedBy: 'FALLBACK',
      };
    }
  }

  // Second preference: choose a category the student has not recently used.
  const recent = new Set(
    recentCategories
      .map(normalizeCategory)
      .filter(Boolean)
  );

  const unusedTemplate = CHALLENGE_TEMPLATES.find(
    (template) => !recent.has(template.category)
  );

  if (unusedTemplate) {
    return {
      ...unusedTemplate,
      generatedBy: 'FALLBACK',
    };
  }

  // Final deterministic fallback.
  const template =
    CHALLENGE_TEMPLATES[
      new Date().getDate() % CHALLENGE_TEMPLATES.length
    ];

  return {
    ...template,
    generatedBy: 'FALLBACK',
  };
}

function validateChallenge(challenge) {
  if (!challenge || typeof challenge !== 'object') {
    return false;
  }

  const validCategories = [
    'TRANSPORT',
    'ENERGY',
    'WATER',
    'FOOD',
    'WASTE',
    'COMMUNITY',
    'TREES',
    'CAMPUS',
  ];

  const validDifficulties = ['EASY', 'MEDIUM', 'HARD'];

  if (
    typeof challenge.title !== 'string' ||
    challenge.title.trim().length < 5
  ) {
    return false;
  }

  if (
    typeof challenge.description !== 'string' ||
    challenge.description.trim().length < 5
  ) {
    return false;
  }

  if (!validCategories.includes(challenge.category)) {
    return false;
  }

  if (!validDifficulties.includes(challenge.difficulty)) {
    return false;
  }

  if (
    typeof challenge.points !== 'number' ||
    challenge.points < 5 ||
    challenge.points > 50
  ) {
    return false;
  }

  if (
    typeof challenge.estimatedCO2Reduction !== 'number' ||
    challenge.estimatedCO2Reduction < 0
  ) {
    return false;
  }

  if (
    typeof challenge.duration !== 'number' ||
    challenge.duration < 1 ||
    challenge.duration > 1440
  ) {
    return false;
  }

  return true;
}

export {
  CHALLENGE_TEMPLATES,
  generateFallbackChallenge,
  validateChallenge,
};