const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/votingController');
const { protect } = require('../middleware/auth');
router.get('/', ctrl.getVotes);
router.post('/', protect, ctrl.createVote);
router.post('/:id/vote', protect, ctrl.castVote);
module.exports = router;
