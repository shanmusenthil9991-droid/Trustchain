const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/ngoController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', ctrl.getAllNGOs);
router.get('/nearby', ctrl.getNearbyNGOs);
router.get('/:id', ctrl.getNGO);
router.post('/register', protect, authorize('ngo'), ctrl.registerNGO);
router.get('/my/stats', protect, authorize('ngo'), ctrl.getNGOStats);
router.post('/documents', protect, authorize('ngo'), (req, res, next) => {
  req.uploadSubDir = 'ngo-docs'; next();
}, upload.array('documents', 5), ctrl.uploadDocuments);
router.post('/proof', protect, authorize('ngo'), (req, res, next) => {
  req.uploadSubDir = 'proof'; next();
}, upload.array('media', 5), ctrl.uploadProofOfWork);

module.exports = router;
