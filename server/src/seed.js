require('dotenv').config();
const mongoose = require('mongoose');
const slugifyLib = require('slugify');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const SiteSettings = require('./models/SiteSettings');

const SAMPLE_PRODUCTS = [
  {
    name: 'Signature Red Velvet Cake',
    category: 'Cakes',
    price: 1650,
    discountPrice: 1490,
    description:
      'Our house favorite that inspired Nayem’s Kitchen Diary. Velvety cocoa-kissed crimson sponge layered with silky Madagascar vanilla cream cheese frosting and finished with delicate crumb roses.',
    images: ['/images/red-velvet-cake.jpg'],
    weightOptions: [
      { label: '0.5 lb', priceAdjustment: -650 },
      { label: '1 lb', priceAdjustment: 0 },
      { label: '2 lb', priceAdjustment: 1350 },
      { label: '3 lb', priceAdjustment: 2650 },
    ],
    flavorOptions: ['Classic Cream Cheese', 'White Chocolate Cream Cheese', 'Berry Swirl'],
    stock: 18,
    isFeatured: true,
    isBestSeller: true,
    soldCount: 142,
    rating: 5.0,
  },
  {
    name: 'Belgian Chocolate Truffle Cake',
    category: 'Cakes',
    price: 1850,
    discountPrice: 1690,
    description:
      'Deeply indulgent moist dark chocolate sponge drenched in espresso-hinted syrup and encased in glossy 70% Belgian chocolate ganache, crowned with handcrafted curls and seasonal berries.',
    images: ['/images/chocolate-truffle-cake.jpg'],
    weightOptions: [
      { label: '1 lb', priceAdjustment: 0 },
      { label: '1.5 lb', priceAdjustment: 750 },
      { label: '2 lb', priceAdjustment: 1500 },
    ],
    flavorOptions: ['Dark Ganache', 'Hazelnut Crunch', 'Mocha Fudge'],
    stock: 14,
    isFeatured: true,
    isBestSeller: true,
    soldCount: 128,
    rating: 4.9,
  },
  {
    name: 'Rose Vanilla Celebration Cupcakes',
    category: 'Cupcakes',
    price: 680,
    discountPrice: 590,
    description:
      'Box of 6 pillowy vanilla bean cupcakes swirled high with delicately perfumed rose-pink Swiss meringue buttercream, dusted with dried organic rose petals and shimmering sugar pearls.',
    images: ['/images/rose-vanilla-cupcakes.jpg'],
    weightOptions: [
      { label: 'Box of 6', priceAdjustment: 0 },
      { label: 'Box of 12', priceAdjustment: 560 },
    ],
    flavorOptions: ['Rose Vanilla', 'Strawberry Cream', 'Almond Blossom'],
    stock: 25,
    isFeatured: true,
    isBestSeller: true,
    soldCount: 96,
    rating: 4.9,
  },
  {
    name: 'Salted Caramel Chocolate Cupcakes',
    category: 'Cupcakes',
    price: 720,
    discountPrice: null,
    description:
      'Rich fudge cupcakes hiding a molten house-made salted caramel core, topped with fluffy caramel buttercream, golden drizzle, and a pinch of flaky Maldon sea salt.',
    images: ['/images/salted-caramel-cupcakes.jpg'],
    weightOptions: [
      { label: 'Box of 6', priceAdjustment: 0 },
      { label: 'Box of 12', priceAdjustment: 620 },
    ],
    flavorOptions: ['Salted Caramel', 'Double Choco Caramel', 'Espresso Caramel'],
    stock: 20,
    isFeatured: false,
    isBestSeller: true,
    soldCount: 84,
    rating: 4.8,
  },
  {
    name: 'Brown Butter Sea Salt Cookies',
    category: 'Cookies',
    price: 550,
    discountPrice: 480,
    description:
      'Crisp golden edges and irresistibly chewy centers baked from nutty browned French butter, packed with dark chocolate chunks and finished with crisp sea salt flakes. Box of 8 generous cookies.',
    images: ['/images/brown-butter-cookies.jpg'],
    weightOptions: [
      { label: 'Box of 6', priceAdjustment: -120 },
      { label: 'Box of 8', priceAdjustment: 0 },
      { label: 'Box of 12', priceAdjustment: 260 },
    ],
    flavorOptions: ['Dark Choco Chunk', 'Walnut Choco Chip', 'White Choco Macadamia'],
    stock: 30,
    isFeatured: true,
    isBestSeller: true,
    soldCount: 165,
    rating: 5.0,
  },
  {
    name: 'Strawberry Cream Mille-Feuille',
    category: 'Pastries',
    price: 460,
    discountPrice: null,
    description:
      'Caramelized razor-thin layers of flaky puff pastry stacked with velvety vanilla diplomat cream and sweet fresh sliced strawberries, lightly dusted with icing sugar.',
    images: ['/images/strawberry-pastry.jpg'],
    weightOptions: [
      { label: 'Single Slice', priceAdjustment: 0 },
      { label: 'Box of 4', priceAdjustment: 1240 },
    ],
    flavorOptions: ['Fresh Strawberry', 'Vanilla Custard', 'Mixed Berry'],
    stock: 16,
    isFeatured: true,
    isBestSeller: false,
    soldCount: 73,
    rating: 4.9,
  },
  {
    name: 'Classic French Butter Croissants',
    category: 'Pastries',
    price: 580,
    discountPrice: 520,
    description:
      'Three-day laminated artisan croissants baked fresh every morning with cultured Normandy-style butter for shattering golden flakes and tender honeycomb layers inside. Pack of 4.',
    images: ['/images/butter-croissants.jpg'],
    weightOptions: [
      { label: 'Pack of 4', priceAdjustment: 0 },
      { label: 'Pack of 8', priceAdjustment: 500 },
    ],
    flavorOptions: ['Pure Butter', 'Chocolate Filled', 'Almond Frangipane'],
    stock: 22,
    isFeatured: false,
    isBestSeller: true,
    soldCount: 112,
    rating: 4.9,
  },
  {
    name: 'Custom Floral Tiered Celebration Cake',
    category: 'Custom Orders',
    price: 3800,
    discountPrice: 3490,
    description:
      'Bespoke two-tier centerpiece cake finished in silky blush-cream buttercream and adorned with fresh garden roses, delicate macarons, and eucalyptus accents. Ideal for birthdays, Nikah, anniversaries, and showers.',
    images: ['/images/custom-floral-cake.jpg'],
    weightOptions: [
      { label: '2 lb + 1 lb (Two Tier)', priceAdjustment: 0 },
      { label: '3 lb + 1.5 lb (Grand Tier)', priceAdjustment: 1600 },
      { label: '4 lb + 2 lb (Wedding Tier)', priceAdjustment: 3200 },
    ],
    flavorOptions: ['Red Velvet', 'Vanilla Raspberry', 'Belgian Chocolate', 'Lemon Curd'],
    stock: 5,
    isFeatured: true,
    isBestSeller: false,
    soldCount: 38,
    rating: 5.0,
  },
];

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  // 1. Default Super Admin account
  const superAdminEmail = (
    process.env.SEED_SUPERADMIN_EMAIL || 'superadmin@nayemskitchendiary.com'
  ).toLowerCase();
  const superAdminPassword = process.env.SEED_SUPERADMIN_PASSWORD || 'SuperAdmin@123';

  let superAdmin = await User.findOne({ email: superAdminEmail });
  if (!superAdmin) {
    superAdmin = await User.create({
      name: process.env.SEED_SUPERADMIN_NAME || 'Nayem (Super Admin)',
      email: superAdminEmail,
      password: superAdminPassword,
      phone: process.env.SEED_SUPERADMIN_PHONE || '01800000000',
      address: 'C&B, Chandgaon, Chittagong',
      city: 'Chattogram',
      role: 'superadmin',
    });
    console.log(`✅ Created Super Admin: ${superAdminEmail}`);
  } else {
    superAdmin.role = 'superadmin';
    await superAdmin.save();
    console.log(`ℹ️ Super Admin already exists: ${superAdminEmail}`);
  }

  // 2. Demo Admin & Customer accounts for instant RBAC testing
  let demoAdmin = await User.findOne({ email: 'admin@nayemskitchendiary.com' });
  if (!demoAdmin) {
    demoAdmin = await User.create({
      name: 'Kitchen Manager',
      email: 'admin@nayemskitchendiary.com',
      password: 'Admin@123',
      phone: '01811000000',
      address: 'Nasirabad, Chattogram',
      city: 'Chattogram',
      role: 'admin',
    });
    console.log('✅ Created Demo Admin: admin@nayemskitchendiary.com');
  }

  let demoCustomer = await User.findOne({ email: 'customer@nayemskitchendiary.com' });
  if (!demoCustomer) {
    demoCustomer = await User.create({
      name: 'Farhana Rahman',
      email: 'customer@nayemskitchendiary.com',
      password: 'Customer@123',
      phone: '01712345678',
      address: 'House 14, Road 5, Khulshi',
      city: 'Chattogram',
      role: 'user',
    });
    console.log('✅ Created Demo Customer: customer@nayemskitchendiary.com');
  }

  // 3. Site Settings singleton
  await SiteSettings.getSingleton();
  console.log('✅ Ensured global SiteSettings');

  // 4. Seed 8 bakery products (upsert by slug)
  const seededProducts = [];
  for (const item of SAMPLE_PRODUCTS) {
    const slug = slugifyLib(item.name, { lower: true, strict: true });
    let product = await Product.findOne({ slug });
    if (!product) {
      product = await Product.create({
        ...item,
        slug,
        createdBy: superAdmin._id,
      });
      console.log(`🍰 Seeded product: ${item.name}`);
    } else {
      console.log(`ℹ️ Product already exists: ${item.name}`);
    }
    seededProducts.push(product);
  }

  // 5. Seed 3 sample orders if DB has none so analytics charts shine immediately
  const existingOrders = await Order.countDocuments();
  if (existingOrders === 0 && seededProducts.length >= 6) {
    const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);
    const sampleOrders = [
      {
        orderNumber: 'NKD-SEED-1001',
        userId: demoCustomer._id,
        items: [
          {
            productId: seededProducts[0]._id,
            name: seededProducts[0].name,
            price: 1490,
            qty: 1,
            weight: '1 lb',
            flavor: 'Classic Cream Cheese',
            image: seededProducts[0].images[0],
          },
          {
            productId: seededProducts[2]._id,
            name: seededProducts[2].name,
            price: 590,
            qty: 1,
            weight: 'Box of 6',
            flavor: 'Rose Vanilla',
            image: seededProducts[2].images[0],
          },
        ],
        shippingAddress: {
          name: 'Farhana Rahman',
          phone: '01712345678',
          address: 'House 14, Road 5, Khulshi',
          area: 'Khulshi',
          city: 'Chattogram',
          note: 'Please write Happy Birthday Mehnaz!',
        },
        paymentMethod: 'Online',
        paymentStatus: 'Paid',
        transactionId: 'NKD_SEED_TX01',
        gatewayMeta: { provider: 'sslcommerz-simulation', cardType: 'bKash', paidAt: daysAgo(5) },
        orderStatus: 'Delivered',
        subtotal: 2080,
        deliveryFee: 70,
        totalAmount: 2150,
        createdAt: daysAgo(5),
        updatedAt: daysAgo(4),
        statusHistory: [
          { status: 'Pending', note: 'Order placed online.', changedAt: daysAgo(5) },
          { status: 'Baking', note: 'Started baking fresh.', changedAt: daysAgo(5) },
          { status: 'Delivered', note: 'Delivered safely.', changedAt: daysAgo(4) },
        ],
      },
      {
        orderNumber: 'NKD-SEED-1002',
        userId: demoCustomer._id,
        items: [
          {
            productId: seededProducts[1]._id,
            name: seededProducts[1].name,
            price: 1690,
            qty: 1,
            weight: '1 lb',
            flavor: 'Dark Ganache',
            image: seededProducts[1].images[0],
          },
          {
            productId: seededProducts[4]._id,
            name: seededProducts[4].name,
            price: 480,
            qty: 2,
            weight: 'Box of 8',
            flavor: 'Dark Choco Chunk',
            image: seededProducts[4].images[0],
          },
        ],
        shippingAddress: {
          name: 'Tanvir Ahmed',
          phone: '01911223344',
          address: 'Flat 4B, Panchlaish Residential',
          area: 'Panchlaish',
          city: 'Chattogram',
          note: 'Call before arrival.',
        },
        paymentMethod: 'COD',
        paymentStatus: 'Paid',
        orderStatus: 'Delivered',
        subtotal: 2650,
        deliveryFee: 0,
        totalAmount: 2650,
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
        statusHistory: [
          { status: 'Pending', note: 'COD order placed.', changedAt: daysAgo(2) },
          { status: 'Delivered', note: 'Delivered and payment collected.', changedAt: daysAgo(1) },
        ],
      },
      {
        orderNumber: 'NKD-SEED-1003',
        userId: demoCustomer._id,
        items: [
          {
            productId: seededProducts[5]._id,
            name: seededProducts[5].name,
            price: 460,
            qty: 2,
            weight: 'Single Slice',
            flavor: 'Fresh Strawberry',
            image: seededProducts[5].images[0],
          },
          {
            productId: seededProducts[6]._id,
            name: seededProducts[6].name,
            price: 520,
            qty: 1,
            weight: 'Pack of 4',
            flavor: 'Pure Butter',
            image: seededProducts[6].images[0],
          },
        ],
        shippingAddress: {
          name: 'Farhana Rahman',
          phone: '01712345678',
          address: 'House 14, Road 5, Khulshi',
          area: 'Khulshi',
          city: 'Chattogram',
          note: 'Evening delivery around 6 PM.',
        },
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        orderStatus: 'Baking',
        subtotal: 1440,
        deliveryFee: 70,
        totalAmount: 1510,
        createdAt: daysAgo(0),
        updatedAt: daysAgo(0),
        statusHistory: [
          { status: 'Pending', note: 'COD order placed.', changedAt: daysAgo(0) },
          { status: 'Baking', note: 'In the oven now!', changedAt: daysAgo(0) },
        ],
      },
    ];

    await Order.insertMany(sampleOrders);
    console.log('✅ Seeded 3 sample orders for analytics preview');
  }

  console.log('\n🎉 Seeding complete! Demo credentials:');
  console.log(`   Super Admin : ${superAdminEmail} / ${superAdminPassword}`);
  console.log('   Admin       : admin@nayemskitchendiary.com / Admin@123');
  console.log('   Customer    : customer@nayemskitchendiary.com / Customer@123');

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
