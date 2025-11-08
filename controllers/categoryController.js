const pool = require('../config/database');
const asyncHandler = require('express-async-handler');

// Display list of all Categories.
exports.category_list = asyncHandler(async (req, res, next) => {
  const result = await pool.query('SELECT * FROM categories ORDER BY name ASC');
  res.render('category_list', { title: 'All Categories', category_list: result.rows });
});

// Display detail page for a specific Category.
exports.category_detail = asyncHandler(async (req, res, next) => {
  const categoryId = req.params.id;
  const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
  const itemsResult = await pool.query('SELECT * FROM items WHERE category_id = $1 ORDER BY name ASC', [categoryId]);

  if (categoryResult.rows.length === 0) {
    const err = new Error('Category not found');
    err.status = 404;
    return next(err);
  }

  res.render('category_detail', {
    title: categoryResult.rows[0].name,
    category: categoryResult.rows[0],
    category_items: itemsResult.rows,
  });
});

// Display Category create form on GET.
exports.category_create_get = (req, res, next) => {
  res.render('category_form', { title: 'Create Category', category: undefined, errors: undefined });
};

// Handle Category create on POST.
exports.category_create_post = asyncHandler(async (req, res, next) => {
  const { name } = req.body;

  if (!name || name.trim() === '') {
    return res.render('category_form', {
      title: 'Create Category',
      category: { name },
      errors: [{ msg: 'Category name required' }],
    });
  }

  try {
    await pool.query('INSERT INTO categories (name) VALUES ($1)', [name]);
    res.redirect('/categories');
  } catch (err) {
    if (err.code === '23505') { // Unique violation
      return res.render('category_form', {
        title: 'Create Category',
        category: { name },
        errors: [{ msg: 'Category with this name already exists' }],
      });
    }
    next(err);
  }
});

// Display Category delete form on GET.
exports.category_delete_get = asyncHandler(async (req, res, next) => {
  const categoryId = req.params.id;
  const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
  const itemsResult = await pool.query('SELECT * FROM items WHERE category_id = $1', [categoryId]);

  if (categoryResult.rows.length === 0) {
    res.redirect('/categories');
    return;
  }

  res.render('category_delete', {
    title: 'Delete Category',
    category: categoryResult.rows[0],
    category_items: itemsResult.rows,
  });
});

// Handle Category delete on POST.
exports.category_delete_post = asyncHandler(async (req, res, next) => {
  const categoryId = req.params.id;
  const adminPassword = req.body.admin_password;

  if (adminPassword !== process.env.ADMIN_PASSWORD) {
    const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
    const itemsResult = await pool.query('SELECT * FROM items WHERE category_id = $1', [categoryId]);
    return res.render('category_delete', {
      title: 'Delete Category',
      category: categoryResult.rows[0],
      category_items: itemsResult.rows,
      errors: [{ msg: 'Incorrect admin password' }],
    });
  }

  const itemsResult = await pool.query('SELECT COUNT(*) FROM items WHERE category_id = $1', [categoryId]);
  if (parseInt(itemsResult.rows[0].count) > 0) {
    const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
    return res.render('category_delete', {
      title: 'Delete Category',
      category: categoryResult.rows[0],
      category_items: (await pool.query('SELECT * FROM items WHERE category_id = $1', [categoryId])).rows,
      errors: [{ msg: 'Cannot delete category with existing items. Please delete items first.' }],
    });
  }

  await pool.query('DELETE FROM categories WHERE id = $1', [categoryId]);
  res.redirect('/categories');
});

// Display Category update form on GET.
exports.category_update_get = asyncHandler(async (req, res, next) => {
  const categoryId = req.params.id;
  const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);

  if (categoryResult.rows.length === 0) {
    const err = new Error('Category not found');
    err.status = 404;
    return next(err);
  }

  res.render('category_form', { title: 'Update Category', category: categoryResult.rows[0], errors: undefined });
});

// Handle Category update on POST.
exports.category_update_post = asyncHandler(async (req, res, next) => {
  const categoryId = req.params.id;
  const { name, admin_password } = req.body;

  if (admin_password !== process.env.ADMIN_PASSWORD) {
    const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
    return res.render('category_form', {
      title: 'Update Category',
      category: categoryResult.rows[0],
      errors: [{ msg: 'Incorrect admin password' }],
    });
  }

  if (!name || name.trim() === '') {
    return res.render('category_form', {
      title: 'Update Category',
      category: { id: categoryId, name },
      errors: [{ msg: 'Category name required' }],
    });
  }

  try {
    await pool.query('UPDATE categories SET name = $1 WHERE id = $2', [name, categoryId]);
    res.redirect(`/categories/${categoryId}`);
  } catch (err) {
    if (err.code === '23505') { // Unique violation
      const categoryResult = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
      return res.render('category_form', {
        title: 'Update Category',
        category: categoryResult.rows[0],
        errors: [{ msg: 'Category with this name already exists' }],
      });
    }
    next(err);
  }
});
