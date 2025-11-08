const pool = require('./config/database');
require('dotenv').config();

const populateDb = async () => {
  const client = await pool.connect();
  try {
    console.log('Populating database with dummy data...');

    // Clear existing data
    await client.query('DELETE FROM items');
    await client.query('DELETE FROM categories');
    await client.query('ALTER SEQUENCE categories_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE items_id_seq RESTART WITH 1');

    // Create Categories
    const categories = [
      { name: 'Guitars' },
      { name: 'Keyboards' },
      { name: 'Drums' },
      { name: 'Accessories' },
    ];

    const createdCategories = [];
    for (const category of categories) {
      const res = await client.query('INSERT INTO categories (name) VALUES ($1) RETURNING *', [category.name]);
      createdCategories.push(res.rows[0]);
    }
    console.log('Categories created:', createdCategories);

    // Create Items
    const items = [
      {
        name: 'Fender Stratocaster',
        description: 'Classic electric guitar, iconic sound.',
        price: 1200.00,
        stock: 10,
        category_id: createdCategories.find(c => c.name === 'Guitars').id,
      },
      {
        name: 'Gibson Les Paul',
        description: 'Powerful electric guitar, rich tone.',
        price: 1500.00,
        stock: 7,
        category_id: createdCategories.find(c => c.name === 'Guitars').id,
      },
      {
        name: 'Yamaha P-45',
        description: 'Digital piano, great for beginners.',
        price: 500.00,
        stock: 15,
        category_id: createdCategories.find(c => c.name === 'Keyboards').id,
      },
      {
        name: 'Roland TD-1K',
        description: 'Electronic drum kit, compact and quiet.',
        price: 700.00,
        stock: 5,
        category_id: createdCategories.find(c => c.name === 'Drums').id,
      },
      {
        name: 'Drum Sticks (Pair)',
        description: 'Standard wooden drum sticks.',
        price: 10.00,
        stock: 50,
        category_id: createdCategories.find(c => c.name === 'Accessories').id,
      },
      {
        name: 'Guitar Picks (Pack of 10)',
        description: 'Assorted guitar picks.',
        price: 5.00,
        stock: 100,
        category_id: createdCategories.find(c => c.name === 'Accessories').id,
      },
    ];

    for (const item of items) {
      await client.query(
        'INSERT INTO items (name, description, price, stock, category_id) VALUES ($1, $2, $3, $4, $5)',
        [item.name, item.description, item.price, item.stock, item.category_id]
      );
    }
    console.log('Items created.');

    console.log('Database populated successfully!');
  } catch (err) {
    console.error('Error populating database', err);
  } finally {
    client.release();
  }
};

populateDb();
