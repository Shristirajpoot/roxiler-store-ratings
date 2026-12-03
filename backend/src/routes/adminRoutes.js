const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('SYSTEM_ADMIN'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.post('/users', adminController.createUser);
router.get('/stores', adminController.listStores);
router.post('/stores', adminController.createStore);

module.exports = router;
