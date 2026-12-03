const express = require('express');
const ownerController = require('../controllers/ownerController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('STORE_OWNER'));

router.get('/dashboard', ownerController.getOwnerDashboard);

module.exports = router;
