const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('./models/Product');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB Connected for Seeding'))
    .catch(err => console.log(err));

const products = [
    {
        name: 'Royale Chronograph',
        description: 'A masterpiece of swiss engineering, encased in 18k gold.',
        price: 12500,
        category: 'Watches',
        images: ['https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&q=80&w=1000'],
        stock: 5,
        isFeatured: true
    },
    {
        name: 'Midnight Silk Kimono',
        description: 'Hand-woven silk from Kyoto, dyed in the deepest midnight blue.',
        price: 850,
        category: 'Apparel',
        images: ['https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=1000'],
        stock: 12,
        isFeatured: true
    },
    {
        name: 'Obsidian Leather Bag',
        description: 'Italian leather bag with gold hardware and minimal branding.',
        price: 3200,
        category: 'Accessories',
        images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=1000'],
        stock: 8,
        isFeatured: false
    },
    {
        name: 'Velvet Lounge Chair',
        description: 'Mid-century modern design upholstered in crushed emerald velvet.',
        price: 4500,
        category: 'Home',
        images: ['https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&q=80&w=1000'],
        stock: 3,
        isFeatured: true
    }
];

const seedDB = async () => {
    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log('Database Seeded Successfully');
    mongoose.connection.close();
};

seedDB();
