/* ============================================================
   travel_recommendation.js
   Tasks covered:
   6  – Fetch from JSON via fetch API
   7  – Keyword search (beach/beaches/temple/temples/country + case-insensitive)
   8  – Display results: image, name, description, ≥2 per keyword
   9  – Clear button
   10 – Live local time per recommendation (optional)
   +  – Scroll-aware: hide search bar when not on home section
   +  – Active nav link highlight on scroll
   +  – Contact form submit
   ============================================================ */

// ── Cached data & clock handles ──────────────────────────────
let apiData      = null;
let clockTimers  = [];

// ============================================================
//  ON DOM READY
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    loadApiData();          // prefetch silently
    initScrollSpy();        // active nav + hide search on scroll
    bindEnterKey();         // Enter key triggers search
});

// ============================================================
//  PREFETCH API DATA
// ============================================================
async function loadApiData() {
    if (apiData) return apiData;
    try {
        const res = await fetch('travel_recommendation_api.json');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        apiData = await res.json();
        console.log('Travel data loaded:', apiData);
        return apiData;
    } catch (err) {
        console.error('Could not load travel_recommendation_api.json:', err);
        return null;
    }
}

// ============================================================
//  SEARCH  (Task 7 + 8)
// ============================================================
async function searchRecommendations() {
    const input   = document.getElementById('search-input');
    const keyword = input.value.trim().toLowerCase();

    if (!keyword) {
        markInputError(input, 'Please enter a valid search query.');
        return;
    }

    const data = await loadApiData();
    if (!data) {
        showResults([]);
        return;
    }

    let results = [];

    // ── beach / beaches ──────────────────────────────────────
    if (keyword === 'beach' || keyword === 'beaches') {
        results = data.beaches.map(normalizeItem);
    }
    // ── temple / temples ─────────────────────────────────────
    else if (keyword === 'temple' || keyword === 'temples') {
        results = data.temples.map(normalizeItem);
    }
    // ── country / countries ──────────────────────────────────
    else if (keyword === 'country' || keyword === 'countries') {
        data.countries.forEach(c =>
            c.cities.forEach(city => results.push(normalizeCity(city, c.name)))
        );
    }
    // ── specific country or city name ────────────────────────
    else {
        data.countries.forEach(c => {
            if (c.name.toLowerCase().includes(keyword)) {
                c.cities.forEach(city => results.push(normalizeCity(city, c.name)));
            } else {
                c.cities.forEach(city => {
                    if (city.name.toLowerCase().includes(keyword))
                        results.push(normalizeCity(city, c.name));
                });
            }
        });
        // also check temples & beaches by name
        data.temples.forEach(t => {
            if (t.name.toLowerCase().includes(keyword)) results.push(normalizeItem(t));
        });
        data.beaches.forEach(b => {
            if (b.name.toLowerCase().includes(keyword)) results.push(normalizeItem(b));
        });
    }

    showResults(results, keyword);
}

// Normalise a top-level item (temple / beach)
function normalizeItem(item) {
    return {
        name:     item.name,
        image:    item.imageUrl,
        desc:     item.description,
        timezone: item.timezone || null,
    };
}
// Normalise a city object
function normalizeCity(city, countryName) {
    return {
        name:     city.name,
        image:    city.imageUrl,
        desc:     city.description,
        timezone: city.timezone || null,
    };
}

// ============================================================
//  DISPLAY RESULTS  (Task 8)
// ============================================================
function showResults(results, query) {
    clearClocks();

    const panel     = document.getElementById('results-panel');
    const container = document.getElementById('results-container');

    container.innerHTML = '';
    panel.classList.add('visible');

    if (!results.length) {
        container.innerHTML = `<p class="no-results">No recommendations found for "<strong>${esc(query)}</strong>".<br>Try: beach, temple, country, Japan, Australia…</p>`;
        return;
    }

    results.forEach((item, i) => {
        const clockId = 'clock-' + i;

        // resolve image: if placeholder text → use Unsplash fallback
        const imgSrc = resolveImage(item.image, item.name);

        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
            <img src="${imgSrc}"
                 alt="${esc(item.name)}"
                 loading="lazy"
                 onerror="this.src='https://images.unsplash.com/photo-1488085061387-422e29b40080?w=800&q=80'">
            <div class="card-body">
                <h3 class="card-title">${esc(item.name)}</h3>
                <p class="card-time" id="${clockId}"></p>
                <p class="card-desc">${esc(item.desc)}</p>
                <button class="visit-btn">Visit</button>
            </div>`;

        container.appendChild(card);

        // start live clock (Task 10)
        if (item.timezone) startClock(clockId, item.timezone);
    });

    // Scroll hero section into view if user had scrolled away
    document.getElementById('home').scrollIntoView({ behavior: 'smooth' });
}

// ============================================================
//  CLEAR RESULTS  (Task 9)
// ============================================================
function clearResults() {
    clearClocks();
    const panel     = document.getElementById('results-panel');
    const container = document.getElementById('results-container');
    const input     = document.getElementById('search-input');

    panel.classList.remove('visible');
    container.innerHTML = '';
    input.value = '';
    input.style.borderColor = '';
}

// ============================================================
//  LIVE CLOCK PER TIMEZONE  (Task 10)
// ============================================================
function startClock(elId, timezone) {
    function tick() {
        const el = document.getElementById(elId);
        if (!el) return;
        try {
            const str = new Date().toLocaleTimeString('en-US', {
                timeZone: timezone,
                hour12: true,
                weekday: 'short',
                month:   'short',
                day:     'numeric',
                hour:    'numeric',
                minute:  'numeric',
                second:  'numeric',
            });
            el.textContent = '🕐 Local time: ' + str;
        } catch (_) { el.textContent = ''; }
    }
    tick();
    clockTimers.push(setInterval(tick, 1000));
}

function clearClocks() {
    clockTimers.forEach(id => clearInterval(id));
    clockTimers = [];
}

// ============================================================
//  CONTACT FORM SUBMIT
// ============================================================
function submitForm() {
    const name  = document.getElementById('c-name').value.trim();
    const email = document.getElementById('c-email').value.trim();
    const msg   = document.getElementById('c-message').value.trim();
    const btn   = document.getElementById('submit-btn');

    if (!name || !email || !msg) {
        alert('Please fill in all fields before submitting.');
        return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
        alert('Please enter a valid email address.');
        return;
    }

    btn.textContent = '✓ Message Sent!';
    btn.classList.add('success');
    btn.disabled = true;

    setTimeout(() => {
        document.getElementById('c-name').value    = '';
        document.getElementById('c-email').value   = '';
        document.getElementById('c-message').value = '';
        btn.textContent = 'Submit';
        btn.classList.remove('success');
        btn.disabled = false;
    }, 3000);
}

// ============================================================
//  SCROLL SPY
//  – highlights correct nav link
//  – hides search bar when NOT on home section
// ============================================================
function initScrollSpy() {
    const sections   = document.querySelectorAll('section[id]');
    const navLinks   = document.querySelectorAll('.nav-bar a');
    const searchBox  = document.getElementById('search-box');
    const navbar     = document.getElementById('navbar');

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;

        // navbar shadow
        navbar.classList.toggle('scrolled', scrollY > 10);

        // find current section
        let current = '';
        sections.forEach(sec => {
            const top = sec.offsetTop - 80;
            if (scrollY >= top) current = sec.id;
        });

        // update active link
        navLinks.forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === '#' + current);
        });

        // show search box only when on home section
        if (current === 'home' || current === '') {
            searchBox.classList.remove('hidden-search');
        } else {
            searchBox.classList.add('hidden-search');
        }
    });
}

// ============================================================
//  ENTER KEY → SEARCH
// ============================================================
function bindEnterKey() {
    document.getElementById('search-input')
        .addEventListener('keydown', e => {
            if (e.key === 'Enter') searchRecommendations();
        });
}

// ============================================================
//  HELPERS
// ============================================================
function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
}

function markInputError(input, msg) {
    input.placeholder = msg;
    input.style.borderColor = '#e53935';
    setTimeout(() => {
        input.placeholder = 'Enter a destination or keyword';
        input.style.borderColor = '';
    }, 2500);
}

// Map placeholder image names → real Unsplash URLs
const IMAGE_MAP = {
    sydney:      'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=800&q=80',
    melbourne:   'https://images.unsplash.com/photo-1514395462725-fb4566210144?w=800&q=80',
    tokyo:       'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80',
    kyoto:       'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80',
    rio:         'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=800&q=80',
    'sao-paulo': 'https://images.unsplash.com/photo-1578632292335-df3abbb0d586?w=800&q=80',
    'angkor-wat':'https://images.unsplash.com/photo-1508759073847-9b2f94e41f6d?w=800&q=80',
    'taj-mahal': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&q=80',
    'bora-bora': 'https://images.unsplash.com/photo-1501426026826-31c667bdf23d?w=800&q=80',
    copacabana:  'https://images.unsplash.com/photo-1518639192441-8fce0a366e2e?w=800&q=80',
};

function resolveImage(url, name) {
    if (!url || url.startsWith('enter_your')) {
        // try to match by URL key
        for (const [key, real] of Object.entries(IMAGE_MAP)) {
            if (url && url.toLowerCase().includes(key)) return real;
            if (name && name.toLowerCase().includes(key))  return real;
        }
        return 'https://images.unsplash.com/photo-1488085061387-422e29b40080?w=800&q=80';
    }
    return url;
}
