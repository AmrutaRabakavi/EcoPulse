import Challenge from '../models/Challenge.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import CarbonLog from '../models/CarbonLog.js';
import {
  generateFallbackChallenge,
  validateChallenge,
} from '../services/challengeGeneratorService.js';
import {
  parseBase64DataUrl,
} from '../services/geminiVisionService.js';

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfToday() {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
}

function getHighestImpactCategory(carbonLog) {
  if (!carbonLog) return null;

  // Phase 4 stores carbon values inside `breakdown`.
  const breakdown = carbonLog.breakdown || {};

  const values = {
    TRANSPORT: Number(breakdown.transport || 0),
    ENERGY: Number(breakdown.electricity || 0),
    WATER: Number(breakdown.water || 0),
    FOOD: Number(breakdown.food || 0),
    WASTE: Number(breakdown.waste || 0),
  };

  const entries = Object.entries(values);

  if (!entries.length) return null;

  entries.sort((a, b) => b[1] - a[1]);

  return entries[0][1] > 0 ? entries[0][0] : null;
}

function mapChallengeCategoryToActivityType(category) {
  const mapping = {
    TRANSPORT: 'transport',
    ENERGY: 'energy',
    WATER: 'water',
    FOOD: 'food',
    WASTE: 'recycling',
    COMMUNITY: 'other',
    TREES: 'conservation',
    CAMPUS: 'other',
  };

  return mapping[category] || 'other';
}

async function getStudentContext(studentId) {
  const [user, recentActivities, carbonLog] = await Promise.all([
    User.findById(studentId).lean(),

    Activity.find({
      studentId,
    })
      .sort({ timestamp: -1 })
      .limit(10)
      .lean(),

    CarbonLog.findOne({
      studentId,
    })
      .sort({ calculatedAt: -1, createdAt: -1 })
      .lean(),
  ]);

  if (!user) {
    const error = new Error('Student not found');
    error.statusCode = 404;
    throw error;
  }

  const recentCategories = recentActivities
    .map((activity) => {
      const type = String(activity.activityType || '').toUpperCase();

      const aliases = {
        TRANSPORT: 'TRANSPORT',
        ENERGY: 'ENERGY',
        WATER: 'WATER',
        FOOD: 'FOOD',
        RECYCLING: 'WASTE',
        WASTE: 'WASTE',
        CONSERVATION: 'CAMPUS',
        OTHER: 'CAMPUS',
      };

      return aliases[type] || null;
    })
    .filter(Boolean);

  return {
    user,
    recentActivities,
    carbonLog,
    highestImpactCategory:
      getHighestImpactCategory(carbonLog) ||
      (carbonLog?.highestImpactCategory
        ? String(carbonLog.highestImpactCategory).toUpperCase()
        : null),
    recentCategories,
  };
}

export async function getTodayChallenge(req, res, next) {
  try {
    const studentId = req.user._id;

    let challenge = await Challenge.findOne({
      studentId,
      date: {
        $gte: startOfToday(),
        $lte: endOfToday(),
      },
    }).lean();

    if (!challenge) {
      const context = await getStudentContext(studentId);

      const generated = generateFallbackChallenge({
        highestImpactCategory: context.highestImpactCategory,
        recentCategories: context.recentCategories,
      });

      if (!validateChallenge(generated)) {
        return res.status(500).json({
          success: false,
          message: 'Generated challenge failed validation',
        });
      }

      challenge = await Challenge.create({
        studentId,
        ...generated,
        date: startOfToday(),
      });

      challenge = challenge.toObject();
    }

    return res.json({
      success: true,
      challenge,
    });
  } catch (error) {
    next(error);
  }
}

export async function generateChallenge(req, res, next) {
  try {
    const studentId = req.user._id;

    const existing = await Challenge.findOne({
      studentId,
      date: {
        $gte: startOfToday(),
        $lte: endOfToday(),
      },
    }).lean();

    if (existing) {
      return res.json({
        success: true,
        challenge: existing,
        alreadyExists: true,
      });
    }

    const context = await getStudentContext(studentId);

    const generated = generateFallbackChallenge({
      highestImpactCategory: context.highestImpactCategory,
      recentCategories: context.recentCategories,
    });

    if (!validateChallenge(generated)) {
      return res.status(500).json({
        success: false,
        message: 'Generated challenge failed validation',
      });
    }

    const challenge = await Challenge.create({
      studentId,
      ...generated,
      date: startOfToday(),
    });

    return res.status(201).json({
      success: true,
      challenge,
      alreadyExists: false,
    });
  } catch (error) {
    next(error);
  }
}

export async function getChallengeHistory(req, res, next) {
  try {
    const challenges = await Challenge.find({
      studentId: req.user._id,
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(30)
      .lean();

    return res.json({
      success: true,
      challenges,
    });
  } catch (error) {
    next(error);
  }
}

export async function completeChallenge(req, res, next) {
  try {
    const studentId = req.user._id;
    const { id } = req.params;
    const { proofImage, proofNote = '' } = req.body || {};

    const challenge = await Challenge.findOne({
      _id: id,
      studentId,
    });

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: 'Challenge not found',
      });
    }

    if (challenge.status === 'COMPLETED') {
      return res.status(409).json({
        success: false,
        message: 'Challenge has already been completed and verified',
      });
    }

    if (challenge.status === 'PENDING_VERIFICATION') {
      return res.status(409).json({
        success: false,
        message: 'Proof photo has already been submitted and is pending verification',
      });
    }

    if (challenge.status === 'EXPIRED') {
      return res.status(400).json({
        success: false,
        message: 'Challenge has expired',
      });
    }

    // Require photo proof before awarding any EcoPoints
    if (!proofImage || !parseBase64DataUrl(proofImage)) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid photo (JPG, PNG, or WEBP) of your completed activity for verification.',
      });
    }

    const sanitizedNote = String(proofNote || '').trim().slice(0, 300);

    // Queue for admin review — EcoPoints are only awarded after an admin approves
    challenge.status = 'PENDING_VERIFICATION';
    challenge.proofImage = proofImage;
    challenge.proofNote = sanitizedNote;
    challenge.verificationStatus = 'PENDING_REVIEW';
    challenge.verificationReason =
      'Submitted for admin verification. EcoPoints will be credited once approved by an admin.';
    challenge.verifiedBy = null;

    await challenge.save();

    return res.status(202).json({
      success: true,
      pending: true,
      pointsAwarded: 0,
      message:
        'Photo submitted! An admin will review and credit your EcoPoints shortly.',
      challenge,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPendingChallenges(req, res, next) {
  try {
    const submissions = await Challenge.find({
      status: 'PENDING_VERIFICATION',
    })
      .populate('studentId', 'fullName email collegeId department')
      .sort({ updatedAt: -1 });

    return res.json({
      success: true,
      submissions,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyChallengeSubmission(req, res, next) {
  try {
    const { id } = req.params;
    const { action, reason = '' } = req.body || {};
    const normalizedAction = String(action || '').trim().toUpperCase();

    if (normalizedAction !== 'APPROVE' && normalizedAction !== 'REJECT') {
      return res.status(400).json({
        success: false,
        message: 'action must be either APPROVE or REJECT',
      });
    }

    const sanitizedReason = String(reason || '').trim().slice(0, 500);

    if (normalizedAction === 'APPROVE') {
      const challenge = await Challenge.findOneAndUpdate(
        { _id: id, status: 'PENDING_VERIFICATION' },
        {
          status: 'COMPLETED',
          verificationStatus: 'VERIFIED',
          verifiedBy: req.user._id,
          completedAt: new Date(),
          verificationReason:
            sanitizedReason || 'Verified and approved by admin.',
        },
        { new: true }
      );

      if (!challenge) {
        const existing = await Challenge.findById(id);
        if (!existing) {
          return res.status(404).json({
            success: false,
            message: 'Challenge submission not found',
          });
        }
        return res.status(409).json({
          success: false,
          message: 'This challenge submission has already been reviewed',
        });
      }

      const activity = await Activity.create({
        studentId: challenge.studentId,
        activityType: mapChallengeCategoryToActivityType(
          challenge.category
        ),
        title: challenge.title,
        description: challenge.description,
        points: challenge.points,
        verificationMethod: 'ADMIN',
        verified: true,
        timestamp: new Date(),
        metadata: {
          source: 'CHALLENGE',
          challengeId: challenge._id,
          challengeCategory: challenge.category,
          estimatedCO2Reduction: challenge.estimatedCO2Reduction,
          verifiedBy: req.user._id,
          verificationReason: challenge.verificationReason,
        },
      });

      await User.findByIdAndUpdate(challenge.studentId, {
        $inc: {
          ecoPoints: challenge.points,
        },
      });

      return res.json({
        success: true,
        message: `Challenge approved! +${challenge.points} EcoPoints awarded to student.`,
        challenge,
        activity,
      });
    }

    // REJECT: reset to AVAILABLE so student sees feedback and can re-upload
    const rejectedChallenge = await Challenge.findOneAndUpdate(
      { _id: id, status: 'PENDING_VERIFICATION' },
      {
        status: 'AVAILABLE',
        verificationStatus: 'REJECTED',
        verifiedBy: req.user._id,
        proofImage: null,
        verificationReason:
          sanitizedReason ||
          'Photo could not be verified by admin. Please upload a clearer photo of the completed activity.',
      },
      { new: true }
    );

    if (!rejectedChallenge) {
      const existing = await Challenge.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Challenge submission not found',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'This challenge submission has already been reviewed',
      });
    }

    return res.json({
      success: true,
      message: 'Submission rejected. Student can upload a new photo.',
      challenge: rejectedChallenge,
    });
  } catch (error) {
    next(error);
  }
}