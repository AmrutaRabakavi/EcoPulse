import express from 'express';

import {
  getTodayChallenge,
  generateChallenge,
  getChallengeHistory,
  completeChallenge,
  getPendingChallenges,
  verifyChallengeSubmission,
} from '../controllers/challengeController.js';

import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get today's challenge.
// If today's challenge does not exist, it will be generated.
router.get('/today', protect, getTodayChallenge);

// Generate today's challenge explicitly.
router.post('/generate', protect, generateChallenge);

// Get the student's challenge history.
router.get('/', protect, getChallengeHistory);

// Admin: list pending challenge photo submissions
router.get('/admin/pending', protect, requireAdmin, getPendingChallenges);

// Admin: approve or reject a challenge photo submission
router.post('/admin/:id/verify', protect, requireAdmin, verifyChallengeSubmission);

// Submit activity photo for admin verification.
router.post('/:id/complete', protect, completeChallenge);

export default router;