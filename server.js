require('dotenv').config();

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { nanoid } = require('nanoid');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit').rateLimit;

const app = express();
const PORT = process.env.PORT;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

// Require admin key from environment - no default in production
const ADMIN_KEY = process.env.ADMIN_KEY;
if (!ADMIN_KEY) {
  console.error('CRITICAL: ADMIN_KEY environment variable is not set. Exiting.');
  process.exit(1);
}

// Security headers with Helmet
app.use(helmet());

// Rate limiting to prevent brute-force and API abuse
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests from this IP, please try again later.' },
  standardHeaders: true, // Return rate limit info in `X-RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-Remaining` header
});
app.use(globalLimiter);

// Stricter rate limit for admin login attempts
const adminLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // limit each IP to 5 login attempts per minute
  message: { error: 'Too many login attempts, please try again after a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Body size limits - increased for image metadata
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files with cache control
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', setHeaders: (res, path) => {
  res.set('Cache-Control', 'public, max-age=604800');
} }));
app.use(express.static(path.join(__dirname, 'public')));

// Helmet sub-middleware for additional headers
app.use((req, res, next) => {
  // Prevent MIME type sniffing
  res.set('X-Content-Type-Options', 'nosniff');
  // Referrer policy
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // XSS protection (legacy, helped by Helmet)
  res.set('X-XSS-Protection', '1; mode=block');
  next();
});

// ===== Public API =====

app.get('/api/properties', (req, res) => {
  const db = loadDb();
  let items = [...db.properties];
  const { q, location, type, status, minPrice, maxPrice, minBeds, minBaths, minArea, sort, featured } = req.query;

  if (q) {
    const term = String(q).toLowerCase();
    items = items.filter(p => [p.title, p.location, p.address, p.description, p.type, p.status, ...(p.features||[])]
      .join(' ').toLowerCase().includes(term));
  }
  if (location) {
    const term = String(location).toLowerCase();
    items = items.filter(p => (p.location || '').toLowerCase().includes(term));
  }
  if (type) items = items.filter(p => p.type.toLowerCase() === String(type).toLowerCase());
  if (status) items = items.filter(p => p.status.toLowerCase() === String(status).toLowerCase());
  if (featured === 'true') items = items.filter(p => p.featured);
  const minP = Number(minPrice); if (Number.isFinite(minP) && minPrice !== '') items = items.filter(p => p.price >= minP);
  const maxP = Number(maxPrice); if (Number.isFinite(maxP) && maxPrice !== '') items = items.filter(p => p.price <= maxP);
  const minB = Number(minBeds); if (Number.isFinite(minB) && minBeds !== '') items = items.filter(p => (p.bedrooms || 0) >= minB);
  const minBa = Number(minBaths); if (Number.isFinite(minBa) && minBaths !== '') items = items.filter(p => (p.bathrooms || 0) >= minBa);
  const minA = Number(minArea); if (Number.isFinite(minA) && minArea !== '') items = items.filter(p => (p.area || 0) >= minA);

  switch (sort) {
    case 'price-asc': items.sort((a,b) => a.price - b.price); break;
    case 'price-desc': items.sort((a,b) => b.price - a.price); break;
    case 'newest': items.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
    case 'area-desc': items.sort((a,b) => (b.area||0) - (a.area||0)); break;
    default: items.sort((a,b) => (b.featured === a.featured ? new Date(b.createdAt) - new Date(a.createdAt) : (b.featured ? 1 : -1)));
  }

  res.json({ items, total: items.length });
});

app.get('/api/properties/:id', (req, res) => {
  const db = loadDb();
  const item = db.properties.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Property not found.' });
  res.json(item);
});

app.post('/api/leads', (req, res) => {
  const { name, email, phone, message, propertyId, type } = req.body || {};
  const errors = [];
  if (!name || String(name).trim().length < 2) errors.push('Name is required.');
  const emailStr = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) errors.push('A valid email is required.');
  if (!message || String(message).trim().length < 5) errors.push('Message is required.');
  if (errors.length) return res.status(400).json({ errors });

  const db = loadDb();
  const property = propertyId ? db.properties.find(p => p.id === propertyId) : null;
  const lead = {
    id: nanoid(10),
    name: String(name).trim(),
    email: emailStr,
    phone: String(phone || '').trim(),
    message: String(message).trim(),
    propertyId: property ? property.id : null,
    propertyTitle: property ? property.title : null,
    type: ['inquiry', 'viewing', 'valuation'].includes(type) ? type : 'inquiry',
    status: 'new',
    createdAt: new Date().toISOString()
  };
  db.leads.unshift(lead);
  saveDb(db);
  res.status(201).json({ ok: true, lead });
});

// ===== Admin API (requires admin key via x-admin-key header) =====

function requireAdmin(req, res, next) {
  const key = req.get('x-admin-key') || req.query.key;
  if (key !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized. Provide a valid admin key.' });
  }
  next();
}

// Admin login - validates key and returns success (sets cookie/session on client)
app.post('/api/admin/login', adminLimiter, (req, res) => {
  const { key } = req.body || {};
  if (key !== ADMIN_KEY) return res.status(401).json({ error: 'Invalid admin key.' });
  res.json({ ok: true });
});

app.get('/api/admin/properties', requireAdmin, (req, res) => {
  const db = loadDb();
  const items = [...db.properties].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ items });
});

app.post('/api/admin/properties', requireAdmin, (req, res) => {
  const db = loadDb();
  const property = normalizeProperty(req.body || {});
  const errors = validateProperty(property);
  if (errors.length) return res.status(400).json({ errors });
  db.properties.unshift(property);
  saveDb(db);
  res.status(201).json(property);
});

app.put('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = db.properties.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Property not found.' });
  const property = normalizeProperty(req.body || {}, db.properties[idx]);
  // preserve id
  property.id = db.properties[idx].id;
  property.createdAt = db.properties[idx].createdAt;
  const errors = validateProperty(property);
  if (errors.length) return res.status(400).json({ errors });
  db.properties[idx] = property;
  saveDb(db);
  res.json(property);
});

app.delete('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = db.properties.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Property not found.' });
  const [removed] = db.properties.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true, removedId: removed.id });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.array('images', 10)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const files = (req.files || []).map(f => ({
      url: '/uploads/' + f.filename,
      name: f.originalname,
      size: f.size
    }));
    res.status(201).json({ files });
  });
});

app.get('/api/admin/leads', requireAdmin, (req, res) => {
  const db = loadDb();
  res.json({ items: db.leads || [] });
});

app.patch('/api/admin/leads/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const lead = (db.leads || []).find(l => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found.' });
  const { status } = req.body || {};
  if (['new', 'contacted', 'closed'].includes(status)) lead.status = status;
  saveDb(db);
  res.json(lead);
});

app.delete('/api/admin/leads/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = (db.leads || []).findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Lead not found.' });
  db.leads.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/meta', (req, res) => {
  const db = loadDb();
  const locations = [...new Set(db.properties.map(p => p.location))].sort();
  const types = [...new Set(db.properties.map(p => p.type))].sort();
  const statuses = [...new Set(db.properties.map(p => p.status))].sort();
  res.json({ locations, types, statuses });
});

// Fallback pages
app.get('/property/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'property.html'));
});
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function seedDb() {
  const now = new Date().toISOString();
  return {
    properties: [
      {
        id: 'p1',
        title: 'Sunlit Modern Family Home',
        type: 'House',
        status: 'For Sale',
        price: 485000,
        pricePeriod: '',
        location: 'Nairobi',
        address: 'Kilimani, Nairobi, Kenya',
        bedrooms: 4,
        bathrooms: 3,
        area: 2450,
        lotSize: 0.28,
        featured: true,
        description: 'A beautifully updated family home in Nairobi\'s Kilimani neighborhood with an open-concept living area, perfect for modern living. Large windows fill the home with natural light, and the property features a spacious backyard ideal for entertaining. Located in a prime Nairobi neighborhood with easy access to schools, shopping, and business districts. Recently renovated with modern finishes.',
        features: ['Open floor plan','Modern kitchen','Backyard entertainment area','Walk-in closets','Smart home features','Secure parking'],
        images: ['uploads/property1.jpg','uploads/property2.jpg','uploads/property3.jpg'],
        createdAt: now
      },
      {
        id: 'p2',
        title: 'Luxury Nairobi Apartment',
        type: 'Apartment',
        status: 'For Sale',
        price: 650000,
        pricePeriod: '',
        location: 'Nairobi',
        address: 'Westlands, Nairobi, Kenya',
        bedrooms: 3,
        bathrooms: 2,
        area: 1800,
        lotSize: null,
        featured: true,
        description: 'Experience urban luxury in this spacious Nairobi apartment in Westlands with floor-to-ceiling windows and city views. The building offers concierge service, a fitness center, and secure parking. Steps from cafes, restaurants, and Nairobi\'s best entertainment venues. Building amenities include 24/7 security and rooftop terrace.',
        features: ['Skyline views','Concierge service','Fitness center','Rooftop terrace','In-unit laundry','Pet friendly'],
        images: ['uploads/property4.jpg','uploads/property5.jpg','uploads/property6.jpg'],
        createdAt: now
      },
      {
        id: 'p3',
        title: 'Commercial Office Space',
        type: 'Land/Commercial',
        status: 'For Sale',
        price: 1250000,
        pricePeriod: '',
        location: 'Nairobi',
        address: 'Upper Hill, Nairobi, Kenya',
        bedrooms: 0,
        bathrooms: 0,
        area: 0,
        lotSize: 0.5,
        featured: true,
        description: 'Prime commercial land in Nairobi\'s Upper Hill district. Perfect for office development or commercial investment. Located in the business heart of Nairobi with excellent infrastructure and high visibility. Title deeds ready. Gated community options available. High appreciation potential for investors.',
        features: ['5000 sqm plot','Gated community ready','Title deeds available','Utilities connected','High appreciation potential','Prime business location'],
        images: ['uploads/property7.jpg','uploads/property8.jpg','uploads/property9.jpg'],
        createdAt: now
      },
      {
        id: 'p4',
        title: 'Suburban Family Estate',
        type: 'House',
        status: 'For Rent',
        price: 85000,
        pricePeriod: 'per month',
        location: 'Nairobi',
        address: 'Runda, Nairobi, Kenya',
        bedrooms: 5,
        bathrooms: 4,
        area: 5200,
        lotSize: 1.2,
        featured: false,
        description: 'Expansive family estate in leafy Runda, Nairobi. Perfect for large families seeking privacy and luxury. Features include a swimming pool, guest house, extensive gardens, and a basketball court. Peaceful surroundings while remaining close to Nairobi\'s CBD. Secure gated community with 24/7 security patrol.',
        features: ['Swimming pool','Guest house','Extensive gardens','Basketball court','Stable block','Security system'],
        images: ['uploads/property2.jpg','uploads/property3.jpg','uploads/property4.jpg'],
        createdAt: now
      },
      {
        id: 'p5',
        title: 'Modern Townhouse',
        type: 'House',
        status: 'For Sale',
        price: 750000,
        pricePeriod: '',
        location: 'Nairobi',
        address: 'Karen, Nairobi, Kenya',
        bedrooms: 3,
        bathrooms: 3,
        area: 3200,
        lotSize: 0.3,
        featured: false,
        description: 'Contemporary townhouse in Nairobi\'s prestigious Karen suburb. Open-plan living flows into a gourmet kitchen, with four en-suite bedrooms including a luxurious master suite. Private garden, double garage, and rooftop terrace with city views. Secure 24/7 gated community with concierge services.',
        features: ['Gourmet kitchen','Four en-suite bedrooms','Rooftop terrace','Double garage','Gated community','Gardens'],
        images: ['uploads/property5.jpg','uploads/property6.jpg','uploads/property7.jpg'],
        createdAt: now
      },
      {
        id: 'p6',
        title: 'Investment Land Package',
        type: 'Land',
        status: 'For Sale',
        price: 250000,
        pricePeriod: '',
        location: 'Nairobi',
        address: 'Ongata Rongai, Nairobi, Kenya',
        bedrooms: 0,
        bathrooms: 0,
        area: 0,
        lotSize: 1.8,
        featured: false,
        description: 'Secure investment land in Ongata Rongai, Nairobi. Growing residential area with excellent connectivity to the city. Title deeds available. Ideal for custom home development or property investment. Infrastructure improving with new road networks. Great rental yield potential for investors looking to enter the Nairobi market.',
        features: ['1.8 acres','Title deeds available','Good connectivity','Developing area','Rental potential','Affordable entry point'],
        images: ['uploads/property8.jpg','uploads/property9.jpg','uploads/property1.jpg'],
        createdAt: now
      }
    ],
    leads: []
  };
}

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const db = seedDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    return db;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (e) {
    const db = seedDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    return db;
  }
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function normalizeProperty(input, existing) {
  const now = new Date().toISOString();
  const images = Array.isArray(input.images)
    ? input.images.map(s => String(s).trim()).filter(Boolean)
    : (existing && existing.images) || [];
  const features = Array.isArray(input.features)
    ? input.features.map(s => String(s).trim()).filter(Boolean)
    : typeof input.features === 'string'
      ? input.features.split(',').map(s => s.trim()).filter(Boolean)
      : (existing && existing.features) || [];

  const toNum = (v, fallback = 0) => {
    if (v === '' || v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  const toMaybeNum = (v) => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  return {
    id: (existing && existing.id) || input.id || nanoid(10),
    title: String(input.title || (existing && existing.title) || '').trim(),
    type: String(input.type || (existing && existing.type) || 'House').trim(),
    status: String(input.status || (existing && existing.status) || 'For Sale').trim(),
    price: toNum(input.price, existing ? existing.price : 0),
    pricePeriod: input.status === 'For Rent' ? (input.pricePeriod || 'month') : (input.pricePeriod || ''),
    location: String(input.location || (existing && existing.location) || '').trim(),
    address: String(input.address || (existing && existing.address) || '').trim(),
    bedrooms: toNum(input.bedrooms, existing ? existing.bedrooms : 0),
    bathrooms: toNum(input.bathrooms, existing ? existing.bathrooms : 0),
    area: toNum(input.area, existing ? existing.area : 0),
    lotSize: toMaybeNum(input.lotSize !== undefined ? input.lotSize : (existing && existing.lotSize)),
    featured: Boolean(input.featured === true || input.featured === 'true' || input.featured === 'on'),
    description: String(input.description || (existing && existing.description) || '').trim(),
    features,
    images,
    createdAt: (existing && existing.createdAt) || now,
    updatedAt: now
  };
}

function validateProperty(p) {
  const errors = [];
  if (!p.title) errors.push('Title is required.');
  if (!p.location) errors.push('Location is required.');
  if (!p.address) errors.push('Address is required.');
  if (!p.type) errors.push('Property type is required.');
  if (!p.status) errors.push('Status is required.');
  if (!(p.price > 0)) errors.push('Price must be greater than 0.');
  if (!p.description) errors.push('Description is required.');
  if (!p.images.length) errors.push('At least one image is required.');
  return errors;
}

// Admin API middleware
function requireAdmin(req, res, next) {
  const key = req.get('x-admin-key') || req.query.key;
  if (key !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized. Provide a valid admin key.' });
  }
  next();
}

// ... rest of the existing routes remain unchanged

app.listen(PORT, () => {
  console.log(`World Class Properties Kenya running at http://localhost:${PORT}`);
  // Do NOT log the admin key in production
  if (process.env.NODE_ENV !== 'production') {
    console.log(`Admin key: ${ADMIN_KEY}`);
  }
});
