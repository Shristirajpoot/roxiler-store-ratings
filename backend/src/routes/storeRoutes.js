const express = require('express');
const storeController = require('../controllers/storeController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', storeController.listStoresForUser);
router.post('/:storeId/ratings', authorizeRoles('NORMAL_USER'), storeController.upsertRating);
router.put('/:storeId/ratings', authorizeRoles('NORMAL_USER'), storeController.upsertRating);

module.exports = router;
