import express from 'express';
import {
  getCampusBins,
  getBuildingTelemetry,
  emptyBuildingBin,
  detectWaste,
  getDepositStatus,
  claimWastePoints,
} from '../controllers/smartBinController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for Kiosk / IoT bin hardware / Digital Twin
router.get('/list', getCampusBins);
router.get('/building-telemetry', getBuildingTelemetry);
router.post('/detect-waste', detectWaste);
router.get('/status/:identifier', getDepositStatus);

// Protected routes for students/admins
router.post('/claim', protect, claimWastePoints);
router.post('/empty/:buildingId', protect, requireAdmin, emptyBuildingBin);

export default router;
