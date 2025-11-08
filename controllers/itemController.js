const pool = require('../config/database');
const asyncHandler = require('express-async-handler');

// Display list of all Items.
exports.item_list = asyncHandler(async (req, res, next) => {
  const result = await pool.query('SELECT i.*, c.name AS category_name FROM items i JOIN categories c ON i.category_id = c.id ORDER BY i.name ASC');
  res.render('item_list', { title: 'All Items', item_list: result.rows });
});

// Display detail page for a specific Item.
exports.item_detail = asyncHandler(async (req, res, next) => {
  const itemId = req.params.id;
  const result = await pool.query('SELECT i.*, c.name AS category_name FROM items i JOIN categories c ON i.category_id = c.id WHERE i.id = $1', [itemId]);

  if (result.rows.length === 0) {
    const err = new Error('Item not found');
    err.status = 404;
    return next(err);
  }

  res.render('item_detail', { title: result.rows[0].name, item: result.rows[0] });
});

// Display Item create form on GET.
exports.item_create_get = asyncHandler(async (req, res, next) => {
  const categories = await pool.query('SELECT * FROM categories ORDER BY name ASC');
  res.render('item_form', { title: 'Create Item', item: undefined, categories: categories.rows, errors: undefined });
});

// Handle Item create on POST.
exports.item_create_post = asyncHandler(async (req, res, next) => {
  const { name, description, price, stock, category_id } = req.body;
  const categories = await pool.query('SELECT * FROM categories ORDER BY name ASC');

  const errors = [];
  if (!name || name.trim() === '') errors.push({ msg: 'Item name required' });
  if (!price || isNaN(price) || price <= 0) errors.push({ msg: 'Price must be a positive number' });
  if (!stock || isNaN(stock) || stock < 0) errors.push({ msg: 'Stock must be a non-negative integer' });
  if (!category_id) errors.push({ msg: 'Category required' });

  if (errors.length > 0) {
    return res.render('item_form', {
      title: 'Create Item',
      item: { name, description, price, stock, category_id },
      categories: categories.rows,
      errors,
    });
  }

  try {
    await pool.query('INSERT INTO items (name, description, price, stock, category_id) VALUES ($1, $2, $3, $4, $5)', [name, description, price, stock, category_id]);
    res.redirect('/items');
  } catch (err) {
    next(err);
  }
});

// Display Item delete form on GET.
exports.item_delete_get = asyncHandler(async (req, res, next) => {
  const itemId = req.params.id;
  const itemResult = await pool.query('SELECT i.*, c.name AS category_name FROM items i JOIN categories c ON i.category_id = c.id WHERE i.id = $1', [itemId]);

  if (itemResult.rows.length === 0) {
    res.redirect('/items');
    return;
  }

  res.render('item_delete', { title: 'Delete Item', item: itemResult.rows[0], errors: undefined });
});

// Handle Item delete on POST.
exports.item_delete_post = asyncHandler(async (req, res, next) => {
  const itemId = req.params.id;
  const adminPassword = req.body.admin_password;

  if (adminPassword !== process.env.ADMIN_PASSWORD) {
    const itemResult = await pool.query('SELECT i.*, c.name AS category_name FROM items i JOIN categories c ON i.category_id = c.id WHERE i.id = $1', [itemId]);
    return res.render('item_delete', {
      title: 'Delete Item',
      item: itemResult.rows[0],
      errors: [{ msg: 'Incorrect admin password' }],
    });
  }

  await pool.query('DELETE FROM items WHERE id = $1', [itemId]);
  res.redirect('/items');
});

// Display Item update form on GET.
exports.item_update_get = asyncHandler(async (req, res, next) => {
  const itemId = req.params.id;
  const itemResult = await pool.query('SELECT * FROM items WHERE id = $1', [itemId]);
  const categories = await pool.query('SELECT * FROM categories ORDER BY name ASC');

  if (itemResult.rows.length === 0) {
    const err = new Error('Item not found');
    err.status = 404;
    return next(err);
  }

  res.render('item_form', { title: 'Update Item', item: itemResult.rows[0], categories: categories.rows, errors: undefined });
});

// Handle Item update on POST.
exports.item_update_post = asyncHandler(async (req, res, next) => {
  const itemId = req.params.id;
  const { name, description, price, stock, category_id, admin_password } = req.body;
  const categories = await pool.query('SELECT * FROM categories ORDER BY name ASC');

  const itemResult = await pool.query('SELECT * FROM items WHERE id = $1', [itemId]);
  if (itemResult.rows.length === 0) {
    const err = new Error('Item not found');
    err.status = 404;
    return next(err);
  }

  if (admin_password !== process.env.ADMIN_PASSWORD) {
    return res.render('item_form', {
      title: 'Update Item',
      item: itemResult.rows[0],
      categories: categories.rows,
      errors: [{ msg: 'Incorrect admin password' }],
    });
  }

  const errors = [];
  if (!name || name.trim() === '') errors.push({ msg: 'Item name required' });
  if (!price || isNaN(price) || price <= 0) errors.push({ msg: 'Price must be a positive number' });
  if (!stock || isNaN(stock) || stock < 0) errors.push({ msg: 'Stock must be a non-negative integer' });
  if (!category_id) errors.push({ msg: 'Category required' });

  if (errors.length > 0) {
    return res.render('item_form', {
      title: 'Update Item',
      item: { id: itemId, name, description, price, stock, category_id },
      categories: categories.rows,
      errors,
    });
  }

  try {
    await pool.query('UPDATE items SET name = $1, description = $2, price = $3, stock = $4, category_id = $5 WHERE id = $6', [name, description, price, stock, category_id, itemId]);
    res.redirect(`/items/${itemId}`);
  } catch (err) {
    next(err);
  }
});
