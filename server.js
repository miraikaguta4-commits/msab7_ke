const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { nanoid } = require('nanoid');

const app = express();
const PORT = process.env.PORT || 3002;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const ADMIN_KEY = process.env.ADMIN_KEY || 'world-class-properties-admin-key';

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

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
        location: 'Austin, TX',
        address: '1824 Oak Meadow Dr, Austin, TX 78745',
        bedrooms: 4,
        bathrooms: 3,
        area: 2450,
        lotSize: 0.28,
        featured: true,
        description: 'A beautifully updated family home with an open-concept living area, chef\'s kitchen, and a spacious backyard perfect for entertaining. Large windows fill the home with natural light, and the primary suite features a spa-like bath and walk-in closet. Located minutes from parks, top-rated schools, and downtown Austin.',
        features: ['Open floor plan', 'Chef\'s kitchen', 'Two-car garage', 'Backyard deck', 'Walk-in closets', 'Smart thermostat'],
        images: [
          'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&q=80&auto=format&fit=crop'
        ],
        createdAt: now
      },
      {
        id: 'p2',
        title: 'Downtown Skyline Apartment',
        type: 'Apartment',
        status: 'For Rent',
        price: 2850,
        pricePeriod: 'month',
        location: 'Seattle, WA',
        address: '500 Pine St, Unit 21B, Seattle, WA 98101',
        bedrooms: 2,
        bathrooms: 2,
        area: 1180,
        lotSize: null,
        featured: true,
        description: 'Experience city living at its best in this sleek downtown apartment with floor-to-ceiling windows and stunning skyline views. The building offers concierge service, a fitness center, and a rooftop lounge. Steps from cafes, transit, and the waterfront.',
        features: ['Skyline views', 'Concierge', 'Fitness center', 'Rooftop lounge', 'In-unit laundry', 'Pet friendly'],
        images: [
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200&q=80&auto=format&fit=crop'
        ],
        createdAt: now
      },
      {
        id: 'p3',
        title: 'Coastal Retreat with Ocean Views',
        type: 'House',
        status: 'For Sale',
        price: 1250000,
        location: 'San Diego, CA',
        address: '78 Seabreeze Ln, La Jolla, CA 92037',
        bedrooms: 5,
        bathrooms: 4,
        area: 3800,
        lotSize: 0.45,
        featured: true,
        description: 'An elegant coastal home offering panoramic ocean views, expansive terraces, and refined indoor-outdoor living. The gourmet kitchen opens to a bright great room, while the primary suite captures breathtaking sunsets. A rare blend of luxury and comfort near beaches and village shops.',
        features: ['Ocean views', 'Gourmet kitchen', 'Terrace', 'Home office', ' landscaped garden', 'Double garage'],
        images: [
          'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1200&q=80&auto=format&fit=crop'
        ],
        createdAt: now
      },
      {
        id: 'p4',
        title: 'Cozy Suburban Starter Home',
        type: 'House',
        status: 'For Sale',
        price: 325000,
        location: 'Columbus, OH',
        address: '92 Maple Grove Ave, Columbus, OH 43214',
        bedrooms: 3,
        bathrooms: 2,
        area: 1560,
        lotSize: 0.18,
        featured: false,
        description: 'A charming and well-maintained starter home in a quiet, tree-lined neighborhood. Features a renovated kitchen, a finished basement, and a fenced backyard. Close to schools, shopping, and commuter routesâ€”perfect for first-time buyers.',
        features: ['Renovated kitchen', 'Finished basement', 'Fenced yard', 'New roof', 'Quiet street'],
        images: [
          'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1200&q=80&auto=format&fit=crop'
        ],
        createdAt: now
      },
      {
        id: 'p5',
        title: 'Modern Loft in the Arts District',
        type: 'Apartment',
        status: 'For Sale',
        price: 410000,
        location: 'Denver, CO',
        address: '310 Blake St, Loft 5, Denver, CO 80205',
        bedrooms: 1,
        bathrooms: 1,
        area: 940,
        lotSize: null,
        featured: false,
        description: 'A stylish industrial loft with exposed brick, high ceilings, and oversized windows. The open layout blends living and dining spaces with a modern kitchen featuring stainless steel appliances. Walk to galleries, breweries, and Union Station.',
        features: ['Exposed brick', 'High ceilings', 'Open layout', 'Stainless appliances', 'Walkable location'],
        images: [
          'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200&q=80&auto=format&fit=crop'
        ],
        createdAt: now
      },
      {
        id: 'p6',
        title: 'Scenic Build-Ready Land Parcel',
        type: 'Land',
        status: 'For Sale',
        price: 175000,
        location: 'Boise, ID',
        address: 'TBD Rolling Hills Rd, Boise, ID 83716',
        bedrooms: 0,
        bathrooms: 0,
        area: 0,
        lotSize: 2.4,
        featured: false,
        description: 'A beautiful 2.4-acre parcel with gentle slopes, mature trees, and wide-open views of the foothills. Utilities available at the road. An ideal site for a custom home or a peaceful weekend retreat, just a short drive from downtown Boise.',
        features: ['2.4 acres', 'Foothill views', 'Utilities at road', 'Build-ready', 'Private setting'],
        images: [
          'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&q=80&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=1200&q=80&auto=format&fit=crop'
        ],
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
    pricePeriod: input.status === 'For Rent' || input.pricePeriod === 'month' ? (input.pricePeriod || 'month') : (input.pricePeriod || ''),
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

function requireAdmin(req, res, next) {
  const key = req.get('x-admin-key') || req.query.key;
  if (key !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized. Provide a valid admin key.' });
  }
  next();
}

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_').slice(-60);
    cb(null, Date.now() + '-' + nanoid(6) + '-' + safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image uploads are allowed.'));
    cb(null, true);
  }
});

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public')));

// Public API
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

// Admin API
app.post('/api/admin/login', (req, res) => {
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

app.listen(PORT, () => {
  console.log(`World Class Properties Kenya running at http://localhost:${PORT}`);
  console.log(`Admin key: ${ADMIN_KEY}`);
});
