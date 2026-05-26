'use strict';

const express      = require('express');
const path         = require('path');
const fs           = require('fs');
const compression  = require('compression');

const app     = express();
const PORT    = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'data', 'markets.json');

/* ── Seed data ──────────────────────────────────────────────────── */
const SEED = {
  indices: [
    // Indian markets
    { id:1,  name:'NIFTY 50',   symbol:'NIFTY',      value:'22,450.20', abs_change:'+265.40', pct_change:'+1.20%', is_up:true,  sort_order:0,  group:'indian'    },
    { id:2,  name:'SENSEX',     symbol:'SENSEX',     value:'73,888.45', abs_change:'+695.20', pct_change:'+0.95%', is_up:true,  sort_order:1,  group:'indian'    },
    { id:3,  name:'BANK NIFTY', symbol:'BANKNIFTY',  value:'48,120.10', abs_change:'−148.90', pct_change:'−0.31%', is_up:false, sort_order:2,  group:'indian'    },
    { id:4,  name:'USD/INR',    symbol:'USDINR',     value:'₹83.45',    abs_change:'−0.10',   pct_change:'−0.12%', is_up:false, sort_order:3,  group:'indian'    },
    // Commodities & FX
    { id:5,  name:'GIFT NIFTY', symbol:'GIFTNIFTY',  value:'22,512.50', abs_change:'+85.00',  pct_change:'+0.38%', is_up:true,  sort_order:4,  group:'commodity' },
    { id:6,  name:'GOLD',       symbol:'GOLD',       value:'₹71,450',   abs_change:'+350',    pct_change:'+0.50%', is_up:true,  sort_order:5,  group:'commodity' },
    { id:7,  name:'SILVER',     symbol:'SILVER',     value:'₹84,120',   abs_change:'−320',    pct_change:'−0.38%', is_up:false, sort_order:6,  group:'commodity' },
    { id:8,  name:'CRUDE OIL',  symbol:'CRUDEOIL',   value:'$82.40',    abs_change:'−0.55',   pct_change:'−0.67%', is_up:false, sort_order:7,  group:'commodity' },
    // Global indices
    { id:9,  name:'NASDAQ',     symbol:'NASDAQ',     value:'17,840.25', abs_change:'+124.50', pct_change:'+0.70%', is_up:true,  sort_order:8,  group:'global'    },
    { id:10, name:'S&P 500',    symbol:'SP500',      value:'5,248.10',  abs_change:'+18.40',  pct_change:'+0.35%', is_up:true,  sort_order:9,  group:'global'    },
    { id:11, name:'FTSE 100',   symbol:'FTSE',       value:'8,142.60',  abs_change:'−24.30',  pct_change:'−0.30%', is_up:false, sort_order:10, group:'global'    },
    { id:12, name:'NIKKEI 225', symbol:'NIKKEI225',  value:'38,460.80', abs_change:'+280.50', pct_change:'+0.73%', is_up:true,  sort_order:11, group:'global'    },
  ],
  constituents: [
    { id:1,  name:'Reliance Industries', symbol:'RELIANCE',   price:'2,940.55', chg_pct:'+1.42%', chg_abs:'+41.20', volume:'8.4M',  is_up:true  },
    { id:2,  name:'TCS',                 symbol:'TCS',        price:'4,210.80', chg_pct:'+2.18%', chg_abs:'+89.85', volume:'3.2M',  is_up:true  },
    { id:3,  name:'HDFC Bank',           symbol:'HDFCBANK',   price:'1,712.45', chg_pct:'+1.31%', chg_abs:'+22.10', volume:'6.1M',  is_up:true  },
    { id:4,  name:'Infosys',             symbol:'INFY',       price:'1,548.20', chg_pct:'+2.05%', chg_abs:'+29.80', volume:'2.8M',  is_up:true  },
    { id:5,  name:'ICICI Bank',          symbol:'ICICIBANK',  price:'1,128.60', chg_pct:'+0.88%', chg_abs:'+9.85',  volume:'5.4M',  is_up:true  },
    { id:6,  name:'L&T',                 symbol:'LT',         price:'3,724.40', chg_pct:'+2.65%', chg_abs:'+96.20', volume:'1.4M',  is_up:true  },
    { id:7,  name:'HCL Technologies',    symbol:'HCLTECH',    price:'1,624.80', chg_pct:'+2.05%', chg_abs:'+32.65', volume:'1.9M',  is_up:true  },
    { id:8,  name:'Bharti Airtel',       symbol:'BHARTIARTL', price:'1,688.20', chg_pct:'+2.10%', chg_abs:'+34.70', volume:'2.2M',  is_up:true  },
    { id:9,  name:'Tech Mahindra',       symbol:'TECHM',      price:'1,548.20', chg_pct:'+2.05%', chg_abs:'+31.15', volume:'1.7M',  is_up:true  },
    { id:10, name:'Wipro',               symbol:'WIPRO',      price:'512.40',   chg_pct:'+0.65%', chg_abs:'+3.30',  volume:'4.1M',  is_up:true  },
    { id:11, name:'ITC',                 symbol:'ITC',        price:'456.30',   chg_pct:'+0.42%', chg_abs:'+1.90',  volume:'7.2M',  is_up:true  },
    { id:12, name:'Kotak Mahindra',      symbol:'KOTAKBANK',  price:'1,884.50', chg_pct:'+0.34%', chg_abs:'+6.40',  volume:'2.1M',  is_up:true  },
    { id:13, name:'Maruti Suzuki',       symbol:'MARUTI',     price:'12,480.30',chg_pct:'+0.22%', chg_abs:'+27.10', volume:'0.9M',  is_up:true  },
    { id:14, name:'Axis Bank',           symbol:'AXISBANK',   price:'1,204.30', chg_pct:'−0.21%', chg_abs:'−2.55',  volume:'3.8M',  is_up:false },
    { id:15, name:'Bajaj Finance',       symbol:'BAJFINANCE',  price:'7,320.00', chg_pct:'−0.45%', chg_abs:'−33.10', volume:'1.1M',  is_up:false },
    { id:16, name:'Sun Pharma',          symbol:'SUNPHARMA',  price:'1,582.10', chg_pct:'−0.52%', chg_abs:'−8.30',  volume:'2.0M',  is_up:false },
    { id:17, name:'Nestle India',        symbol:'NESTLEIND',  price:'2,340.50', chg_pct:'−0.61%', chg_abs:'−14.40', volume:'0.4M',  is_up:false },
    { id:18, name:'HDFC Life',           symbol:'HDFCLIFE',   price:'628.40',   chg_pct:'−0.38%', chg_abs:'−2.40',  volume:'1.6M',  is_up:false },
    { id:19, name:'Power Grid',          symbol:'POWERGRID',  price:'318.60',   chg_pct:'−0.28%', chg_abs:'−0.90',  volume:'5.2M',  is_up:false },
    { id:20, name:'NTPC',                symbol:'NTPC',       price:'364.20',   chg_pct:'−0.15%', chg_abs:'−0.55',  volume:'4.8M',  is_up:false },
  ],
  ticker: [
    { id:1,  name:'NIFTY 50',   price:'22,450.20', change_val:'+1.20%',  is_up:true,  sort_order:0  },
    { id:2,  name:'SENSEX',     price:'73,888.45', change_val:'+0.95%',  is_up:true,  sort_order:1  },
    { id:3,  name:'BANK NIFTY', price:'48,120.10', change_val:'−0.31%',  is_up:false, sort_order:2  },
    { id:4,  name:'USD/INR',    price:'₹83.45',    change_val:'−0.12%',  is_up:false, sort_order:3  },
    { id:5,  name:'GIFT NIFTY', price:'22,512.50', change_val:'+0.38%',  is_up:true,  sort_order:4  },
    { id:6,  name:'GOLD',       price:'₹71,450',   change_val:'+0.50%',  is_up:true,  sort_order:5  },
    { id:7,  name:'SILVER',     price:'₹84,120',   change_val:'−0.38%',  is_up:false, sort_order:6  },
    { id:8,  name:'CRUDE OIL',  price:'$82.40',    change_val:'−0.67%',  is_up:false, sort_order:7  },
    { id:9,  name:'NASDAQ',     price:'17,840',    change_val:'+0.70%',  is_up:true,  sort_order:8  },
    { id:10, name:'S&P 500',    price:'5,248',     change_val:'+0.35%',  is_up:true,  sort_order:9  },
    { id:11, name:'FTSE 100',   price:'8,142',     change_val:'−0.30%',  is_up:false, sort_order:10 },
    { id:12, name:'NIKKEI 225', price:'38,460',    change_val:'+0.73%',  is_up:true,  sort_order:11 },
  ],
  last_updated: new Date().toISOString(),
};

/* ── DB helpers ─────────────────────────────────────────────────── */
function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (_) {
    return null;
  }
}

function writeDB(data) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getDB() {
  const db = readDB();
  if (db) {
    // Migrate: re-seed if indices lack the 'group' field (old format)
    if (Array.isArray(db.indices) && db.indices.length && !db.indices[0].group) {
      console.log('Migrating to new index format with groups…');
      writeDB(SEED);
      return SEED;
    }
    return db;
  }
  writeDB(SEED);
  console.log('Database seeded from defaults.');
  return SEED;
}

/* ── Force HTTPS (Hostinger sets X-Forwarded-Proto) ────────────── */
app.use((req, res, next) => {
  if (req.headers['x-forwarded-proto'] === 'http') {
    return res.redirect(301, 'https://' + req.headers.host + req.url);
  }
  next();
});

/* ── Middleware ─────────────────────────────────────────────────── */
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/* ── API: read all data ─────────────────────────────────────────── */
app.get('/api/data', (_req, res) => {
  try {
    const db = getDB();
    const sorted     = [...db.indices].sort((a, b) => a.sort_order - b.sort_order);
    const ticker     = [...db.ticker].sort((a, b) => a.sort_order - b.sort_order);
    const gainers    = db.constituents.filter(c => c.is_up)
                         .sort((a, b) => parseFloat(b.chg_pct) - parseFloat(a.chg_pct))
                         .slice(0, 5);
    const losers     = db.constituents.filter(c => !c.is_up)
                         .sort((a, b) => parseFloat(a.chg_pct) - parseFloat(b.chg_pct))
                         .slice(0, 5);

    res.json({
      indices:      sorted,
      constituents: db.constituents,
      gainers,
      losers,
      ticker,
      lastUpdated:  db.last_updated,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/* ── API: bulk update (protected by API key) ────────────────────── */
app.post('/api/update', (req, res) => {
  const key = req.headers['x-api-key'];
  if (!key || key !== (process.env.API_KEY || 'changeme')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const db   = getDB();
    const body = req.body;

    if (Array.isArray(body.indices)) {
      body.indices.forEach(upd => {
        const row = db.indices.find(r => r.symbol === upd.symbol);
        if (row) Object.assign(row, upd);
      });
    }
    if (Array.isArray(body.constituents)) {
      body.constituents.forEach(upd => {
        const row = db.constituents.find(r => r.symbol === upd.symbol);
        if (row) Object.assign(row, upd);
        else db.constituents.push({ id: Date.now(), ...upd });
      });
    }
    if (Array.isArray(body.ticker)) {
      body.ticker.forEach(upd => {
        const row = db.ticker.find(r => r.name === upd.name);
        if (row) Object.assign(row, upd);
      });
    }

    db.last_updated = new Date().toISOString();
    writeDB(db);
    res.json({ success: true, updated_at: db.last_updated });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/* ── Health check ───────────────────────────────────────────────── */
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

/* ── SPA fallback ───────────────────────────────────────────────── */
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`Markets dashboard running on :${PORT}`));
