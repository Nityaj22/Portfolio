// ============================================================
// Nitya Jhaveri — portfolio
// The page is one lap.
// ============================================================

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// sessionStorage can throw (private mode, blocked storage) — treat that as "not seen"
function seen(key) { try { return sessionStorage.getItem(key) === '1'; } catch (e) { return false; } }
function markSeen(key) { try { sessionStorage.setItem(key, '1'); } catch (e) { /* ignore */ } }

// ============================================================
// Start lights — five on, hold, lights out, away we go
// ============================================================
(function initLights() {
    const hero = document.getElementById('hero');
    const lights = document.querySelectorAll('.start-light');
    if (!hero) return;

    // Frequency of use: the sequence is a first-impression moment, not a toll on every visit
    if (reducedMotion || !lights.length || seen('lightsDone')) {
        hero.classList.add('go');
        return;
    }

    const box = document.getElementById('start-lights');
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'lights-skip';
    skip.textContent = 'skip';
    box.appendChild(skip);
    box.classList.add('running');

    const timers = [];
    lights.forEach((l, i) => timers.push(setTimeout(() => l.classList.add('on'), 200 + i * 180)));

    let done = false;
    function lightsOut() {
        if (done) return;
        done = true;
        timers.forEach(clearTimeout);
        lights.forEach(l => l.classList.remove('on'));
        hero.classList.add('go');
        box.classList.remove('running');
        skip.remove();
        markSeen('lightsDone');
        ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => window.removeEventListener(ev, lightsOut));
    }

    // all five on by ~1.1s, short hold, lights out
    timers.push(setTimeout(lightsOut, 200 + 5 * 180 + 350));
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, lightsOut, { passive: true }));
})();

// ============================================================
// The racing line — car follows scroll
// ============================================================
(function initTrack() {
    if (reducedMotion) return;

    const NS = 'http://www.w3.org/2000/svg';
    const railHost = document.getElementById('track-rail');
    const topHost = document.getElementById('track-top');
    if (!railHost || !topHost) return;

    function el(name, attrs) {
        const n = document.createElementNS(NS, name);
        for (const k in attrs) n.setAttribute(k, attrs[k]);
        return n;
    }

    // a simple top-down open-wheel car, pointing "up" (-y)
    function buildCar(scale) {
        const g = el('g', { class: 'car' });
        const s = scale;
        const shapes = [
            // tyres
            el('rect', { class: 'tyre', x: -9 * s, y: -12 * s, width: 4 * s, height: 7 * s, rx: 1.5 * s }),
            el('rect', { class: 'tyre', x: 5 * s, y: -12 * s, width: 4 * s, height: 7 * s, rx: 1.5 * s }),
            el('rect', { class: 'tyre', x: -10 * s, y: 5 * s, width: 5 * s, height: 8 * s, rx: 1.5 * s }),
            el('rect', { class: 'tyre', x: 5 * s, y: 5 * s, width: 5 * s, height: 8 * s, rx: 1.5 * s }),
            // wings
            el('rect', { class: 'wing', x: -8 * s, y: -19 * s, width: 16 * s, height: 3 * s, rx: 1 * s }),
            el('rect', { class: 'wing', x: -8 * s, y: 13.5 * s, width: 16 * s, height: 3.5 * s, rx: 1 * s }),
            // body
            el('path', { class: 'body', d:
                `M0,${-17 * s} L${2.6 * s},${-8 * s} L${2.6 * s},${1 * s} L${5 * s},${5 * s} L${5 * s},${12 * s} ` +
                `L${-5 * s},${12 * s} L${-5 * s},${5 * s} L${-2.6 * s},${1 * s} L${-2.6 * s},${-8 * s} Z` }),
            // cockpit
            el('circle', { class: 'cockpit', cx: 0, cy: 2.5 * s, r: 1.9 * s })
        ];
        shapes.forEach(sh => g.appendChild(sh));
        return g;
    }

    function checkeredFlag(scale) {
        const g = el('g', { class: 'track-finish' });
        const sq = 4 * scale;
        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 6; c++) {
                g.appendChild(el('rect', {
                    x: (c - 3) * sq, y: r * sq, width: sq, height: sq,
                    fill: (r + c) % 2 === 0 ? 'var(--ink)' : 'var(--paper)',
                    stroke: 'var(--ink)', 'stroke-width': 0.4
                }));
            }
        }
        return g;
    }

    function makeTrack(host, mode) {
        host.innerHTML = '';
        const w = mode === 'rail' ? host.clientWidth : window.innerWidth;
        const h = mode === 'rail' ? host.clientHeight : 34;
        if (!w || !h) return null;

        const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h });

        // wavy path: vertical for the rail, horizontal for the top bar
        let d = '';
        if (mode === 'rail') {
            const cx = w * 0.5, amp = Math.min(24, w * 0.22), wl = 340;
            const top = 22, bottom = h - 16; // keep the car's nose and the flag inside the rail
            d = `M ${cx + amp * Math.sin((top / wl) * Math.PI * 2)} ${top}`;
            for (let y = top + 14; y <= bottom; y += 14) {
                d += ` L ${cx + amp * Math.sin((y / wl) * Math.PI * 2)} ${y}`;
            }
        } else {
            const cy = h * 0.5, amp = 6, wl = 420;
            const left = 16, right = w - 14; // keep the car and the flag on screen
            d = `M ${left} ${cy + amp * Math.sin((left / wl) * Math.PI * 2)}`;
            for (let x = left + 12; x <= right; x += 12) {
                d += ` L ${x} ${cy + amp * Math.sin((x / wl) * Math.PI * 2)}`;
            }
        }

        const asphalt = el('path', { class: 'track-asphalt', d });
        const center = el('path', { class: 'track-center', d });
        if (mode === 'top') {
            asphalt.setAttribute('stroke-width', 14);
            center.setAttribute('stroke-dasharray', '5 7');
        }
        svg.appendChild(asphalt);
        svg.appendChild(center);

        const len = center.getTotalLength();

        // finish flag at the end of the line
        const endPt = center.getPointAtLength(len);
        const beforeEnd = center.getPointAtLength(Math.max(0, len - 4));
        const endAng = Math.atan2(endPt.y - beforeEnd.y, endPt.x - beforeEnd.x) * 180 / Math.PI;
        const flag = checkeredFlag(mode === 'rail' ? 1 : 0.7);
        flag.setAttribute('transform', `translate(${endPt.x}, ${endPt.y}) rotate(${endAng + 90})`);
        svg.appendChild(flag);

        // turn markers
        const markers = [];
        document.querySelectorAll('[data-turn]').forEach(sec => {
            const dot = el('circle', { class: 'track-turn-dot', r: mode === 'rail' ? 4.5 : 3 });
            svg.appendChild(dot);
            let label = null;
            if (mode === 'rail') {
                label = el('text', { class: 'track-turn-label' });
                label.textContent = sec.dataset.turn;
                svg.appendChild(label);
            }
            markers.push({ sec, dot, label, p: 0 });
        });

        const car = buildCar(mode === 'rail' ? 1 : 0.62);
        svg.appendChild(car);
        host.appendChild(svg);

        return { svg, path: center, len, car, markers, mode };
    }

    let tracks = [];

    function maxScroll() {
        return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    }

    function placeMarkers() {
        const ms = maxScroll();
        tracks.forEach(t => {
            if (!t) return;
            t.markers.forEach(m => {
                m.p = Math.min(1, Math.max(0, (m.sec.offsetTop - 90) / ms));
            });
            // the last sections all sit inside the final screen, so their raw positions pile up
            // on the finish line; walk back from the end and keep a minimum gap between turns
            let ceiling = 0.985;
            for (let i = t.markers.length - 1; i >= 0; i--) {
                t.markers[i].p = Math.min(t.markers[i].p, ceiling);
                ceiling = t.markers[i].p - 0.04;
            }
            t.markers.forEach(m => {
                const pt = t.path.getPointAtLength(m.p * t.len);
                m.dot.setAttribute('cx', pt.x);
                m.dot.setAttribute('cy', pt.y);
                if (m.label) {
                    m.label.setAttribute('x', pt.x + 14);
                    m.label.setAttribute('y', pt.y + 3.5);
                }
            });
        });
    }

    function build() {
        tracks = [
            makeTrack(railHost, 'rail'),
            makeTrack(topHost, 'top')
        ];
        placeMarkers();
    }

    build();
    window.addEventListener('load', placeMarkers);

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(build, 180);
    });

    // recompute marker positions when content height changes (details open/close)
    document.querySelectorAll('details').forEach(d =>
        d.addEventListener('toggle', () => setTimeout(placeMarkers, 50))
    );

    // ---- drive the car ----
    let current = 0;

    function frame() {
        const target = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
        current += (target - current) * 0.085;
        if (Math.abs(target - current) < 0.0004) current = target;

        tracks.forEach(t => {
            if (!t) return;
            const at = current * t.len;
            const pt = t.path.getPointAtLength(at);
            const ahead = t.path.getPointAtLength(Math.min(t.len, at + 6));
            let ang;
            if (ahead.x === pt.x && ahead.y === pt.y) {
                ang = t.mode === 'rail' ? 180 : 90; // pointing down / right
            } else {
                ang = Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180 / Math.PI + 90;
            }
            t.car.setAttribute('transform', `translate(${pt.x}, ${pt.y}) rotate(${ang})`);
            t.markers.forEach(m => m.dot.classList.toggle('passed', current >= m.p));
        });

        requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
})();

// ============================================================
// Regime timeline — my four years, classified
// ============================================================
const regimeData = {
    foundation: {
        name: 'Foundation',
        years: '2023',
        prob: 'p(regime) = 0.97 · features: java, c++, one_macro_class',
        color: 'var(--rg-foundation)',
        text: 'The summer before Purdue, I taught Java to 30 students back home in Ahmedabad — 100% pass rate — then landed in West Lafayette as a pure CS major, determined not to spend my life just coding 9-to-5. First semester I took macroeconomics on a whim, watched the Fed steer entire markets with a rate decision, and that was that: minor, then double major. At Purdue I also cracked the top 200 of 12,000+ in the IMC Prosperity trading challenge — confirmation that markets were the noisy system I wanted to work on.'
    },
    data: {
        name: 'Data',
        years: '2024',
        prob: 'p(regime) = 0.94 · features: clustering, tableau, real_stakes',
        color: 'var(--rg-data)',
        text: 'First dataset with real stakes: The Data Mine partnership with AgReliant Genetics. Engineered 80+ features down to ~20, raced K-means against DBSCAN against hierarchical clustering, and learned the lesson that defines my work since — a model nobody can act on is just an expensive chart. Also one of 12–15 students selected for the Economic Scholars Program, researching digital currencies.'
    },
    build: {
        name: 'Build',
        years: '2025',
        prob: 'p(regime) = 0.96 · features: shipping, monte_carlo, fastf1',
        color: 'var(--rg-build)',
        text: 'The shipping year. Industry internship at Cygnet.One migrating legacy systems and building KPI dashboards. Built the Monte Carlo portfolio simulator and both F1 strategy projects — the year I proved to myself that a pit-wall call and a portfolio call are the same math. Joined Purdue\u2019s Federal Reserve Challenge team, became a macro TA, and took over the books at F1@Purdue.'
    },
    analyst: {
        name: 'Analyst',
        years: '2026',
        prob: 'p(regime) = 0.99 · features: gmm, lasso, rtds, healthcare_data',
        color: 'var(--rg-analyst)',
        text: 'Everything converges. Built the Macro Regime Dashboard — GMM on 30 years of FRED data — while forecasting the U.S. alcohol market for Molson Coors, where I owned the Beer and RTD categories and helped show that RTDs are recession-resistant. Now: Business Analyst Intern at Abacus Insights, pointing the same toolkit at healthcare.'
    },
    launch: {
        name: 'Launch',
        years: '2027 →',
        prob: 'p(regime) = out-of-sample · target: data × strategy',
        color: 'var(--rg-launch)',
        text: 'Graduation, May 2027. The forecast: a Business Analyst, Data Analyst, or consulting seat where models meet real decisions — fintech, tech, healthcare, or consulting. Every regime above was training data for this one.'
    }
};

(function initRegimes() {
    const buttons = document.querySelectorAll('.regime');
    const detail = document.getElementById('regime-detail');
    if (!buttons.length || !detail) return;

    function render(key) {
        const r = regimeData[key];
        if (!r) return;
        detail.style.setProperty('--rg-active', r.color);
        detail.innerHTML = `
            <h3>${r.name}, ${r.years}</h3>
            <span class="rd-prob">${r.prob}</span>
            <p>${r.text}</p>
        `;
    }

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('is-active'));
            btn.classList.add('is-active');
            render(btn.dataset.regime);
        });
    });

    render('foundation');
})();

// ============================================================
// Reveal on scroll
// ============================================================
(function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (reducedMotion) { els.forEach(e => e.classList.add('in')); return; }
    if (!('IntersectionObserver' in window)) {
        els.forEach(e => e.classList.add('in'));
        return;
    }
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('in');
                obs.unobserve(e.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => obs.observe(e));
})();

// ============================================================
// Mobile nav
// ============================================================
(function initNav() {
    const nav = document.querySelector('.nav');
    const toggle = document.getElementById('nav-toggle');
    const links = document.querySelectorAll('.nav-link');
    if (!nav || !toggle) return;

    toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('menu-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    links.forEach(l => l.addEventListener('click', () => {
        nav.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
    }));
})();

// ============================================================
// Project filters
// ============================================================
(function initFilters() {
    const filters = document.querySelectorAll('.filter');
    const cards = document.querySelectorAll('.project');
    filters.forEach(f => {
        f.addEventListener('click', () => {
            filters.forEach(x => x.classList.remove('is-active'));
            f.classList.add('is-active');
            const val = f.dataset.filter;
            cards.forEach(card => {
                const cats = (card.dataset.category || '').split(' ');
                card.style.display = (val === 'all' || cats.includes(val)) ? '' : 'none';
            });
        });
    });
})();

// ============================================================
// Modal
// ============================================================
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

const modalBox = modal ? modal.querySelector('.modal-box') : null;
let modalOrigin = null;   // the card the modal grew out of
let modalAnim = null;

// The box grows from the side the clicked card is on: transform-origin = card centre
// (in box coordinates) + a uniform scale, so text never stretches.
function originFrom(card) {
    if (!card || !card.isConnected) return 'center';
    const c = card.getBoundingClientRect();
    const b = modalBox.getBoundingClientRect();
    return `${c.left + c.width / 2 - b.left}px ${c.top + c.height / 2 - b.top}px`;
}

const FOCUSABLE = 'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function openModal(title, html, origin) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBox.scrollTop = 0;
    modalOrigin = origin || null;

    // clear anything left over from a previous close before showing again
    if (modalBox.getAnimations) modalBox.getAnimations().forEach(a => a.cancel());

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    if (!reducedMotion && modalBox.animate) {
        modalBox.style.transformOrigin = originFrom(modalOrigin);
        // ~260ms: well under the ~400ms where it stops feeling instant
        modalAnim = modalBox.animate(
            [{ transform: 'scale(0.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
            { duration: 260, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }
        );
    }
    modal.querySelector('.modal-close').focus({ preventScroll: true });
}

function closeModal() {
    if (!modal.classList.contains('active')) return;

    // One motion: the overlay fades (CSS, 0.2s) while the box settles back toward the card.
    // The held end frame is harmless: the modal is hidden, and the next open cancels it.
    if (modalBox.getAnimations) modalBox.getAnimations().forEach(a => a.cancel());
    if (!reducedMotion && modalBox.animate) {
        modalBox.style.transformOrigin = originFrom(modalOrigin);
        modalAnim = modalBox.animate(
            [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.94)', opacity: 0 }],
            { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
        );
    }

    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (modalOrigin && modalOrigin.isConnected) {
        const btn = modalOrigin.querySelector('.project-more, .xp-more');
        if (btn) btn.focus({ preventScroll: true });
    }
}

// keep Tab inside the open dialog
if (modal) {
    modal.addEventListener('keydown', e => {
        if (e.key !== 'Tab' || !modal.classList.contains('active')) return;
        const items = [...modalBox.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
}

if (modal) {
    modal.querySelectorAll('[data-close]').forEach(e => e.addEventListener('click', closeModal));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

// ============================================================
// Experience data
// ============================================================
const experienceData = {
    abacus: {
        title: 'Business Analyst Intern — Abacus Insights',
        content: `
            <h4>The company</h4>
            <p>Abacus builds healthcare data infrastructure for insurance payers — consolidating fragmented claims and clinical data so plans can actually use it. I sat on the Product team for the summer, reporting to a Senior Director of Product Strategy.</p>
            <h4>Project 1 — preparing a claims dataset for a GenAI product</h4>
            <p>An engineering proof-of-concept was blocked because the data underneath it wasn't complete, and nobody had established exactly what was missing or why.</p>
            <ul>
                <li>Profiled four linked claims tables — roughly 300 columns across 4M+ rows — in Databricks using Spark SQL, inventorying every null and missing field, split by claim type</li>
                <li>Built a field-availability matrix and classified each gap by cause: missing at the source, a mapping defect, or a formatting problem. Tracing it back confirmed the source data never contained the lifecycle dates the product needed</li>
                <li>Interviewed subject-matter experts on claims processing rules — prompt-pay windows, first-pass rates, adjudication ordering — and translated them into a probabilistic model of realistic claim scenarios</li>
                <li>Wrote a Python generator (pandas + PySpark) with validation built in, and populated six fields across 4,027,321 rows via a set-based Delta MERGE. Zero nulls and zero ordering violations after load</li>
                <li>Designed the write to be idempotent and non-destructive, keyed so engineering can re-run it on monthly data refreshes after I left</li>
                <li>Authored the gap-inventory and synthesis specification that became the project's main working document, used to structure the team's ticket backlog</li>
            </ul>
            <h4>Project 2 — backfilling a healthcare reference-data library</h4>
            <p>Building an in-house library of authoritative healthcare code sets, replacing reliance on an external reference-data vendor.</p>
            <ul>
                <li>Sourced, validated, and documented seven code sets from government and licensed origins — CMS geographic and rate files, Census geographies, diagnosis code sets — establishing the runbook template for the remaining library</li>
                <li>Caught wrong-artifact sourcing traps: geospatial boundary files linked where flat data tables were needed, and ZIP Code Tabulation Areas confused with postal ZIP codes</li>
                <li>Flagged ingestion traps that silently corrupt data — identifiers with leading zeros need string typing, not numeric — and ran format and loadability checks so sets land in Databricks intact</li>
                <li>Researched licensing for gated clinical vocabularies and proposed a compliant, non-person-dependent credential model rather than the convenient shortcut of using one individual's license</li>
                <li>Surfaced a definition-versus-file mismatch on one code set and documented the distinguishing criteria for the product owner to resolve</li>
            </ul>
            <h4>What I took from it</h4>
            <p>Most of the work in analytics happens before modeling. Profiling the data, understanding why it looks the way it does, and documenting it so the next person isn't starting over — that's the job. Also learned to diagnose root cause before proposing a fix, and that the difference between an analyst and a contributor is anticipating what happens after you hand something off.</p>
            <h4>Stack</h4>
            <p>Databricks (Spark SQL, PySpark, Delta Lake, Unity Catalog), Python (pandas), SQL, Jira, Confluence, Agile</p>
        `
    },
    sfab: {
        title: 'Board Member — Student Fee Activity Board, Purdue Student Government',
        content: `
            <h4>Role overview</h4>
            <p>SFAB is the subcommittee that allocates Purdue's mandatory undergraduate student activity fee — a multi-million-dollar annual budget distributed across student organizations campus-wide.</p>
            <h4>Responsibilities</h4>
            <ul>
                <li>Review 15–30 funding applications per cycle against written guidelines, assessing budget justification and event feasibility</li>
                <li>Deliberate allocations during the annual review weekend, where organizations present their cases directly to the board</li>
                <li>Conduct event audits and co-facilitate workshops helping student orgs navigate the funding process</li>
            </ul>
            <h4>Viewpoint neutrality</h4>
            <p>The core discipline of the role: decisions are made solely on guideline criteria, independent of an organization's identity, mission, or funding history. A vague application gets denied no matter how sympathetic the cause; a group that got funded last year gets no advantage this year. When funds run short, cuts are made neutrally across the board rather than by preference.</p>
            <h4>Why it pairs with the Treasurer job</h4>
            <p>Both sides of the table. At F1@Purdue I write the funding requests; at SFAB I evaluate them. Reading 30 applications a cycle teaches you fast what makes a budget credible — and what makes a reviewer stop reading.</p>
        `
    },
    econ260: {
        title: 'Teaching Assistant — ECON 260 Statistical Inference, Purdue',
        content: `
            <h4>Role overview</h4>
            <p>Supporting undergraduate statistical inference — my second TA appointment at Purdue, after two semesters with ECON 252 Macroeconomics.</p>
            <h4>Responsibilities</h4>
            <ul>
                <li>Weekly office hours and one-on-one support</li>
                <li>Leading review sessions ahead of exams</li>
                <li>Grading assignments with detailed feedback</li>
                <li>Working with the instructor to identify which concepts students struggle with most, and addressing them directly</li>
            </ul>
            <h4>Topics</h4>
            <p>Probability, sampling distributions, confidence intervals, hypothesis testing, and regression analysis — the statistical toolkit underneath most of what's in my garage.</p>
        `
    },
    search: {
        title: 'Social Media Lead — Purdue SEARCH Club',
        content: `
            <h4>Role overview</h4>
            <p>Managed digital engagement and outreach for the club across a spring semester.</p>
            <h4>Responsibilities</h4>
            <ul>
                <li>Planned and wrote content across the club's channels</li>
                <li>Ran outreach campaigns for events and recruitment</li>
                <li>Tracked what actually drove attendance rather than what drove likes</li>
            </ul>
        `
    },
    tye: {
        title: 'Team Lead — TiE TYE Program, Ahmedabad',
        content: `
            <h4>Role overview</h4>
            <p>TiE's Young Entrepreneurs program: a structured startup accelerator for students, run in Ahmedabad the year before I came to Purdue.</p>
            <h4>What we did</h4>
            <ul>
                <li>Led a team from a blank page through ideation, market research, and business model to a full pitch</li>
                <li>Reached the final round among 10+ competing teams</li>
                <li>My first time building a business case rather than just a product — figuring out who pays, why, and what it costs to reach them</li>
            </ul>
        `
    },
    f1purdue: {
        title: 'Treasurer — F1@Purdue',
        content: `
            <h4>Role overview</h4>
            <p>Financial operations for Purdue's Formula 1 student organization — the budget gets the same treatment as a pit-stop plan: every line accounted for, no time lost.</p>
            <h4>Responsibilities</h4>
            <ul>
                <li>Budget planning and transparent expense tracking for club activities and events</li>
                <li>Fundraising campaigns and grant applications with the executive board</li>
                <li>Allocating funds for race-event trips, an industry speaker series, and F1 sim competitions</li>
            </ul>
        `
    },
    molsoncoors: {
        title: 'U.S. Alcohol Market Forecast — The Data Mine × Molson Coors',
        content: `
            <h4>The ask</h4>
            <p>Molson Coors has historically struggled to forecast the U.S. alcohol market — the industry is shifting fast and traditional approaches weren't capturing it. They asked our 7-student Data Mine team for a fresh, data-driven 5-year forecast across all four major categories: Beer, Wine, Spirits, and RTDs.</p>
            <h4>The foundation</h4>
            <p>We consolidated 35 years of alcohol market data alongside macroeconomic indicators — DPI, unemployment, Fed Funds, CPI, GDP — into one master dataset. A significant lift given how messy and inconsistent the raw sources were, and the base everything else was built on. Each category then got the modeling method that fit it, not one approach forced across the board.</p>
            <h4>My categories — Beer &amp; RTDs</h4>
            <ul>
                <li><strong>Beer:</strong> declining-trend analysis with LASSO regression on economic drivers. Beer's story is straightforward — it's losing share, mostly to RTDs, and the model confirms continued decline through 2030. The hard part was the Beer Institute data itself: participating brewers change every few years, and full blackout periods (first 7 months of 2021, last 6 of 2024) forced workarounds.</li>
                <li><strong>RTDs:</strong> the most interesting category and the most technically stubborn. SARIMAX and XGBoost both failed outright (R² of −0.75 and −4.43) — ~35 annual data points just isn't ML territory. Pivoted to LASSO with macroeconomic features, which worked.</li>
            </ul>
            <h4>What the RTD model found</h4>
            <ul>
                <li>RTDs grow from 12% to 17% market share by 2030</li>
                <li>Economic forces explain 64% of year-to-year variation — but structural generational preference drives the long-term trend</li>
                <li>The strategic headline: RTDs hold ~54,000 barrels across all three economic scenarios. In a recession the total market shrinks 4% but RTDs hold their volume — so their share actually <em>rises</em> (19.3% in recession vs 17.7% in boom). Recession-resistant.</li>
            </ul>
            <h4>Team findings I'm proud to have been around</h4>
            <ul>
                <li>A 0.78 correlation between childhood sugar consumption and adult RTD preference at a 21-year lag — what kids ate in 1990 predicted RTD consumption in 2011. The boom isn't a fad; it's a generational shift already baked in.</li>
                <li>An experimental "vibes" analysis using Spotify and Billboard trends to quantify cultural drivers of beer consumption. It didn't work — and the null result is itself the finding: beer's decline is driven by cultural forces that are genuinely hard to measure.</li>
                <li>Teammates handled Wine (Holt-Winters, R²=0.9943) and Spirits (SARIMAX on the Iowa Liquor Sales transaction data).</li>
            </ul>
            <h4>Deliverables</h4>
            <p>52-slide final presentation, the master dataset, all model scripts, a 3-minute Data Mine Symposium trailer, and full technical documentation — built with TA Elisabeth Dunch and Molson Coors mentors Erin Schmidt and Nyssa Bulkes-McMurray.</p>
        `
    },
    teaching: {
        title: 'Teaching Assistant — ECON 252 Macroeconomics, Purdue',
        content: `
            <h4>Role overview</h4>
            <p>Supported course instruction for undergraduate macroeconomics across two semesters (Aug 2025 – May 2026).</p>
            <h4>Responsibilities</h4>
            <ul>
                <li>Weekly office hours and one-on-one support for challenging economic concepts</li>
                <li>Developed and graded assignments with detailed feedback</li>
                <li>Supported lecture materials and classroom activities</li>
            </ul>
            <h4>Topics</h4>
            <p>Aggregate demand and supply, inflation, unemployment, monetary and fiscal policy, international trade</p>
        `
    },
    cygnet: {
        title: 'Data Science & SWE Intern — Cygnet.One',
        content: `
            <h4>Role overview</h4>
            <p>Led front-end migration and dashboard development, working across ASP.NET MVC and SQL.</p>
            <h4>Key achievements</h4>
            <ul>
                <li>Migrated complex legacy ASPX modules to modern ASP.NET MVC — Razor views, controllers, and data models</li>
                <li>Built interactive delivery-status dashboards with real-time updates, dramatically improving stakeholder visibility</li>
                <li>Created KPI dashboards with role-based permissions for HR and management decision-making</li>
                <li>Integrated C# controllers with complex SQL stored procedures, with robust validation and conflict detection</li>
            </ul>
            <h4>Environment</h4>
            <p>ASP.NET MVC, C#, SQL Server, HTML/CSS/JavaScript, CI/CD pipeline</p>
        `
    },
    datamine: {
        title: 'Customer Segmentation — The Data Mine × AgReliant Genetics',
        content: `
            <h4>Project overview</h4>
            <p>Customer segmentation and predictive behavior modeling on real agricultural sales data — my first year in Purdue's Data Mine corporate-partners program.</p>
            <h4>Key achievements</h4>
            <ul>
                <li>Feature engineering: streamlined 80+ attributes to ~20 significant features</li>
                <li>Implemented K-means, DBSCAN, and hierarchical clustering with silhouette-score validation</li>
                <li>Delivered an 88%-accurate model for predicting customer purchasing patterns</li>
                <li>Built Tableau dashboards translating complex data into actionable business insights</li>
            </ul>
            <h4>Stack</h4>
            <p>Python (scikit-learn), R, Snowflake, Tableau</p>
        `
    },
    tutor: {
        title: 'Tutor — Shyam Sir Classes, Ahmedabad',
        content: `
            <h4>Role overview</h4>
            <p>Java programming instructor for a class of 30 students during an intensive summer course, back home in Ahmedabad.</p>
            <h4>Impact</h4>
            <ul>
                <li>100% pass rate on final Java assessments</li>
                <li>95% improvement in student proficiency on pre/post evaluations</li>
                <li>Recognized by the institution for exceptional teaching effectiveness</li>
            </ul>
            <h4>Approach</h4>
            <p>Hands-on learning with immediate feedback, real-world exercises, and personalized plans for different learning styles</p>
        `
    }
};

// ============================================================
// Project data
// ============================================================
const projectData = {
    'macro-regime': {
        title: 'Macro Regime Dashboard',
        tags: ['Python', 'GMM', 'scikit-learn', 'FRED API', 'yfinance', 'pandas'],
        github: 'https://github.com/Nityaj22/AI_ML_Projects/tree/main/Macro_Regime',
        content: `
            <h4>Overview</h4>
            <p>A full regime-classification pipeline that identifies which of four economic environments — Expansion, Slowdown, Stagflation, or Recession — the economy is in, across 352 months of Federal Reserve data (1996–2026), with a live dashboard showing the current regime and probability breakdown.</p>
            <h4>Regime timeline, 1996–2026</h4>
            <img src="assets/macro-regime.webp" alt="Regime timeline chart" loading="lazy">
            <p class="img-caption">green = expansion, orange = slowdown, purple = stagflation, red = recession</p>
            <h4>Method</h4>
            <ul>
                <li>Gaussian Mixture Model with full covariance, n_init=10; BIC analysis to select regime count (tested 2–7)</li>
                <li>5 features: yield-curve spread (T10Y2Y), CPI YoY, unemployment MoM change, INDPRO YoY, high-yield credit spread</li>
                <li>Soft probabilities per month instead of hard labels; StandardScaler with unscaled values kept for interpretability</li>
                <li>Sector rotation: average monthly returns per ETF across 9 S&amp;P 500 sectors, by regime</li>
            </ul>
            <h4>Feature heatmap</h4>
            <img src="assets/macro-heatmap.webp" alt="Feature heatmap" loading="lazy">
            <h4>Sector rotation</h4>
            <img src="assets/macro-sector-returns.webp" alt="Sector returns by regime" loading="lazy">
            <h4>Results</h4>
            <ul>
                <li>Correctly identifies the 2008 crisis, 2020 COVID crash, and 2022 stagflation</li>
                <li>Stagflation regime: energy (XLE) +2.1%/month while financials and discretionary turn negative — consistent with theory</li>
                <li>Phase 2 planned: Hidden Markov Models + FOMC sentiment via NLP</li>
            </ul>
        `
    },
    'monte-carlo': {
        title: 'Monte Carlo Portfolio Simulation',
        tags: ['Python', 'NumPy', 'GBM', 'yfinance', 'Risk'],
        github: 'https://github.com/Nityaj22/AI_ML_Projects/tree/main/Monte_Carlo_Models',
        content: `
            <h4>Overview</h4>
            <p>A financial modeling suite that simulates thousands of portfolio outcomes with Geometric Brownian Motion, helping evaluate risk and return probabilities with real market parameters.</p>
            <h4>Components</h4>
            <ul>
                <li>Basic simulation: 1,000 portfolio paths over 252 trading days</li>
                <li>GBM modeling with drift and volatility estimated from historical data</li>
                <li>Single-name analysis (NVDA) using realized returns and volatility</li>
                <li>Multi-asset comparison of SPY, QQQ, and DIA across 10,000 simulations</li>
            </ul>
            <h4>Risk metrics</h4>
            <ul>
                <li>Value at Risk (VaR) and maximum drawdown</li>
                <li>Probability of hitting price targets or avoiding loss thresholds</li>
                <li>Multi-asset correlation handling in portfolio paths</li>
            </ul>
        `
    },
    'f1-undercut': {
        title: 'F1 Undercut Strategy Analysis',
        tags: ['Python', 'FastF1', 'pandas', 'matplotlib', 'seaborn'],
        github: 'https://github.com/Nityaj22/AI_ML_Projects/tree/main/f1_undercut',
        content: `
            <h4>Overview</h4>
            <p>When a driver pits early to leapfrog a rival — the undercut — when does it actually work? This project extracts real race data via FastF1 to quantify undercut success across tracks, conditions, and tire compounds.</p>
            <h4>Visualization suite</h4>
            <ul>
                <li>Stint degradation: median lap time with IQR shading per compound — the core tire-wear deliverable</li>
                <li>Pit timeline: every stop per driver, colored by compound, exposing overlapping strategies</li>
                <li>Undercut heatmap: success probability binned by gap and tire age — effectively a playbook for when to trigger the call</li>
                <li>Plus lap-time distributions, gap-to-ahead traces, success breakdowns, and compound-change bar charts — nine visuals total</li>
            </ul>
            <h4>Why it matters beyond racing</h4>
            <p>It's the same problem as a portfolio rebalance: act early on incomplete information, or wait and risk losing the window. The data answers it either way.</p>
        `
    },
    'f1-race-replay': {
        title: 'F1 Race Replay Visualization',
        tags: ['Python', 'FastF1', 'Arcade', 'NumPy', 'Multiprocessing'],
        github: '',
        content: `
            <h4>Overview</h4>
            <p>Transforms raw F1 telemetry into interactive race replays — pause, rewind, and analyze every strategic decision. Click any driver for live speed, gear, DRS, and tire compound; qualifying mode maps throttle and braking against the circuit.</p>
            <h4>Technical highlights</h4>
            <ul>
                <li>Multiprocessing pipeline handles 20+ drivers in parallel — 80% faster compute, with pickle caching for instant reloads</li>
                <li>Resampling engine interpolates irregular telemetry onto a unified 25 fps timeline, handling pit stops, retirements, and gaps</li>
                <li>Scalable Arcade rendering that auto-rotates the circuit to the optimal viewing angle at any window size</li>
                <li>Live leaderboard via along-track distance projection; track status, weather, and 0.5×–4× playback controls</li>
            </ul>
        `
    },
    'unix-shell': {
        title: 'Custom Unix Shell',
        tags: ['C/C++', 'Systems', 'Processes', 'Signals'],
        github: '',
        content: `
            <h4>Overview</h4>
            <p>A fully functional Unix shell built from scratch — replicating and extending bash/csh behavior through direct OS interaction.</p>
            <h4>Features</h4>
            <ul>
                <li>Pipelines (ls | grep txt | wc -l), full I/O redirection, foreground and background processes</li>
                <li>Built-ins: cd, exit, setenv, unsetenv, printenv; environment variables, wildcards, and subshells</li>
                <li>Interactive line editor with history, tab completion, and cursor movement</li>
            </ul>
            <h4>Under the hood</h4>
            <ul>
                <li>Fork-exec process model with proper SIGINT/SIGCHLD handling to prevent zombies</li>
                <li>Custom lexer and parser for shell syntax, quoting, and escaping</li>
                <li>Careful file-descriptor management for pipes and redirection</li>
            </ul>
        `
    },
    'agreliant-dashboard': {
        title: 'Customer Segmentation — AgReliant Genetics',
        tags: ['Python', 'K-means', 'PCA', 'Tableau', 'Snowflake'],
        github: '',
        content: `
            <h4>Overview</h4>
            <p>Unsupervised customer segmentation on real agricultural sales data, built during The Data Mine partnership.</p>
            <h4>Method</h4>
            <ul>
                <li>Feature engineering from 80+ attributes down to ~20 key features</li>
                <li>K-means with elbow-method k selection, validated against DBSCAN and hierarchical clustering</li>
                <li>Silhouette score, Davies-Bouldin index, and WCSS for cluster quality</li>
                <li>PCA for structure and visualization; Tableau for the business-facing story</li>
            </ul>
            <h4>Impact</h4>
            <p>Distinct, actionable customer segments that gave AgReliant a data-driven foundation for targeted marketing and improved conversion.</p>
        `
    },
    'kra-kpi-platform': {
        title: 'KRA-KPI Management Platform',
        tags: ['MVC', 'JavaScript', 'HTML/CSS'],
        github: '',
        content: `
            <h4>Overview</h4>
            <p>A performance-management platform with role-specific interfaces for HR, managers, and employees — tracking Key Result Areas and KPIs end to end.</p>
            <h4>Features</h4>
            <ul>
                <li>Role-based dashboards: HR administration, manager team views, employee self-assessment</li>
                <li>KRA assignment, KPI tracking with progress visualization, and review workflows</li>
                <li>Reporting and analytics for data-driven evaluation</li>
            </ul>
            <h4>Architecture</h4>
            <p>Clean MVC separation — models for metrics and definitions, role-specific views, controllers coordinating the two — built for maintainability and scale.</p>
        `
    },
    'bankruptcy-prediction': {
        title: 'Warning Signs — Predicting Next-Year Bankruptcy to Limit Investment Risk',
        tags: ['Python', 'pandas', 'scikit-learn', 'Random Forest', 'Gradient Boosting', 'LASSO', 'PR-AUC'],
        github: 'https://github.com/Nityaj22/QM474',
        content: `
            <h4>Overview</h4>
            <p>Credit analysts still screen companies with the 1968 Altman Z-score, which in this data raises about 63 false alarms for every real bankruptcy. Our team of four built a machine-learning watch list that ranks public companies by next-year bankruptcy risk, using only each company's latest annual report, so analysts can review the right borrowers first.</p>
            <p>QM 47400 Predictive Analytics, Mitch Daniels School of Business, Purdue. Group 22-002: Jeffrey Wan, Nitya Jhaveri, Christopher Weng, Kyle Cuson. Presented at the 2026 Fall Undergraduate Research Expo, Purdue (Nov 17, 2026).</p>
            <h4>Data and the problems in it</h4>
            <ul>
                <li>78,682 annual reports from 8,971 NYSE/NASDAQ companies, 1999–2018 (Lombardo et al., 2022)</li>
                <li><strong>A leaky label:</strong> the raw data marks every year of an eventually-failed company as "failed", so a random split lets a model memorize companies — 99.4% of "failed" test rows belong to a company already seen as failed in training. We relabeled y = 1 only on each failed company's final annual report: 609 true positives, 0.77% of rows</li>
                <li><strong>Extreme imbalance:</strong> predicting "nobody fails" scores 99.3% accuracy, so the primary metric is PR-AUC (no skill ≈ 0.008)</li>
                <li><strong>Time drift:</strong> the split is chronological, never random — train 1999–2013, check 2014–16, and a 2017–18 test set that stayed locked until the final model was chosen</li>
            </ul>
            <h4>Where the signal is</h4>
            <img src="assets/bankruptcy-signal.webp" alt="Univariate ROC-AUC of the top ten ratios, failure rate by Altman zone, and failing firms' median ratios in the years before failure" loading="lazy">
            <p class="img-caption">market value / liabilities is the strongest single signal (0.81); distress builds for years, then accelerates</p>
            <h4>Method</h4>
            <ul>
                <li>17 engineered features: Altman's five ratios, leverage and liquidity, profitability and coverage, size, and four momentum features capturing change since the previous report</li>
                <li>One leakage-safe scikit-learn Pipeline (ratios → winsorize → impute + missing flags → standardize → model), refit inside every training fold</li>
                <li>5 time-ordered, expanding-window CV folds; LASSO logistic baseline vs random forest and gradient boosting tuned with GridSearchCV</li>
                <li>A pre-registered decision rule: a complex model replaces the baseline only if it wins all 5 folds and gains ≥ 0.02 mean PR-AUC — fixed before any complex model was fit</li>
            </ul>
            <h4>Results — held-out 2017–18, scored once</h4>
            <ul>
                <li><strong>Random forest:</strong> PR-AUC 0.283 (95% CI 0.19–0.41); its riskiest 5% caught 34 of 57 failures (60%)</li>
                <li><strong>LASSO logistic:</strong> PR-AUC 0.136; 29 of 57 (51%)</li>
                <li><strong>Altman Z:</strong> PR-AUC 0.031; 5 of 57 (9%)</li>
                <li>In the riskiest 1% of test firms, 18 of 59 of the forest's picks actually failed — about 1 in 3</li>
                <li>What drives it: market value / liabilities, then log market value and log total assets. The market's verdict dominates</li>
            </ul>
            <h4>Honest limits</h4>
            <p>At the 5% cutoff the forest still missed 23 of 57 failures, and about 2 of every 3 flags in its top 1% were false alarms. It narrows the review list rather than replacing analyst judgment. Data end in 2018, cover public U.S. companies only, and the scores aren't yet calibrated probabilities.</p>
            <h4>What I worked on</h4>
            <ul>
                <li>Rebuilt the preprocessing and EDA pipeline on the chronological split and verified every number in the abstract</li>
                <li>Built the baseline notebook: the 17-feature engineering with an impact test, the missing-value strategy comparison, and LASSO logistic regression with feature selection inside time-ordered cross-validation</li>
                <li>Diagnosed why log-scaled dollar features beat the raw ratios, which set up the move to tree models</li>
                <li>Caught and fixed a subtle look-ahead leak in the exploratory analysis</li>
                <li>Drafted the research poster and revised the abstract to answer instructor feedback</li>
            </ul>
        `
    }
};

// ============================================================
// Wire up modals
// ============================================================
function onCardClick(card, open) {
    card.addEventListener('click', e => {
        if (e.target.closest('a')) return;               // GitHub links etc. keep their own job
        if (window.getSelection && String(window.getSelection()).length) return; // let people select text
        open();
    });
}

document.querySelectorAll('.xp').forEach(card => {
    if (!card.querySelector('.xp-more')) return;
    onCardClick(card, () => {
        const d = experienceData[card.dataset.experience];
        if (d) openModal(d.title, d.content, card);
    });
});

document.querySelectorAll('.project').forEach(card => {
    if (!card.querySelector('.project-more')) return;
    onCardClick(card, () => {
        const d = projectData[card.dataset.project];
        if (!d) return;
        const tags = d.tags.map(t => `<span>${t}</span>`).join('');
        const gh = d.github
            ? `<a class="link-btn modal-gh" href="${d.github}" target="_blank" rel="noopener">View on GitHub</a>`
            : '';
        openModal(d.title, `<div class="modal-tags">${tags}</div>${gh}${d.content}`, card);
    });
});

// ============================================================
// Active nav link on scroll
// ============================================================
(function initActiveNav() {
    const sections = document.querySelectorAll('section[id]');
    const links = document.querySelectorAll('.nav-link');
    if (!sections.length) return;

    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(s => {
            if (window.scrollY >= s.offsetTop - 160) current = s.dataset.nav || s.id;
        });
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${current}`));
    }, { passive: true });
})();

// ============================================================
// Copy email — pulse + icon crossfade to confirm
// ============================================================
(function initCopy() {
    document.querySelectorAll('[data-copy]').forEach(btn => {
        const wrap = btn.closest('.email-split');
        const status = wrap ? wrap.querySelector('[data-copy-status]') : null;
        let t;
        btn.addEventListener('click', async () => {
            const text = btn.dataset.copy;
            let ok = false;
            try {
                await navigator.clipboard.writeText(text);
                ok = true;
            } catch (e) {
                // fallback for browsers without the async clipboard API
                const ta = document.createElement('textarea');
                ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
                ta.remove();
            }
            if (!wrap) return;
            if (status) status.textContent = ok ? 'Email copied' : 'Could not copy — email is ' + text;
            if (!ok) return;
            wrap.classList.remove('pulse');
            void wrap.offsetWidth; // restart the animation on repeat clicks
            wrap.classList.add('is-copied', 'pulse');
            btn.setAttribute('aria-label', 'Email copied');
            clearTimeout(t);
            t = setTimeout(() => {
                wrap.classList.remove('is-copied', 'pulse');
                btn.setAttribute('aria-label', 'Copy email address');
                if (status) status.textContent = '';
            }, 1800);
        });
    });
})();
