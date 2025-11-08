const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const asyncHandler = require('express-async-handler');

/* GET home page. */
router.get('/', asyncHandler(async (req, res, next) => {
  const result = await pool.query('SELECT * FROM categories ORDER BY name ASC');
  res.render('index', { title: 'Inventory App', category_list: result.rows });
}));

module.exports = router;
