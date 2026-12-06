export default async function handler(req, res) {
  const BASE = 'https://ivoire.pro/api/v1/site';
  const PK = 'ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL';
  const headers = { Authorization: `Bearer ${PK}` };

  // Remplace par l'URL exacte de ton bot Telegram si besoin (ex. 'https://t.me/TonBot')
  const TELEGRAM_BOT_URL = 'https://t.me/phicraftslab_bot';

  const fetchEndpoint = async (path) => {
    try {
      const r = await fetch(`${BASE}${path}`, { headers });
      if (!r.ok) return null;
      const json = await r.json();
      return json.data ?? json;
    } catch {
      return null;
    }
  };

  // 1. Récupération parallèle des données Ivoire.pro
  const [
    profileData,
    servicesData,
    projectsData,
    skillsData,
    expData,
    eduData,
    postsData
  ] = await Promise.all([
    fetchEndpoint('/profile'),
    fetchEndpoint('/services'),
    fetchEndpoint('/projects'),
    fetchEndpoint('/skills'),
    fetchEndpoint('/experiences'),
    fetchEndpoint('/educations'),
    fetchEndpoint('/posts?per_page=6')
  ]);

  const profile = profileData?.profile || {};
  const contact = profileData?.contact || {};
  const socials = contact.socials || {};

  const services = Array.isArray(servicesData)
    ? servicesData
    : (Array.isArray(profileData?.services) ? profileData.services : []);

  const projects = Array.isArray(projectsData) ? projectsData : [];

  const rawSkills = Array.isArray(skillsData)
    ? skillsData
    : (Array.isArray(skillsData?.items)
      ? skillsData.items
      : (Array.isArray(profileData?.skills)
        ? profileData.skills
        : (Array.isArray(profileData?.skills?.items) ? profileData.skills.items : [])));

  const experiences = Array.isArray(expData) ? expData : [];
  const educations = Array.isArray(eduData) ? eduData : [];

  const postsList = Array.isArray(postsData?.data || postsData)
    ? (postsData?.data || postsData)
    : [];

  // La liste /posts ne renvoie que l'extrait : on va chercher le contenu
  // complet de chaque article via /posts/{slug}.
  const posts = await Promise.all(
    postsList.map(async (post) => {
      if (!post?.slug) return post;
      const detail = await fetchEndpoint(`/posts/${post.slug}`);
      const full = detail?.post || detail?.data || detail;
      if (!full) return post;
      return { ...post, ...full };
    })
  );

  const fullName = profile.full_name || '';
  const headline = profile.headline || '';
  const bioHtml = profile.bio || '';
  const photoUrl = profile.photo_url || '';
  const cvUrl = profile.cv_url || '';
  const city = profile.location?.city || '';
  const countryCode = profile.location?.country_code || '';
  const locationLabel = [city, countryCode].filter(Boolean).join(', ');
  const whatsappLink = contact.whatsapp_link || '';
  const email = contact.email || '';
  const phone = contact.phone || '';

  const esc = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const stripHtml = (v) => String(v ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .trim();

  // Extraction robuste de la valeur réelle du niveau depuis Ivoire.pro (90, 80, 60, etc.)
  const extractSkillData = (sk) => {
    if (typeof sk === 'string') {
      const m = sk.match(/^(.*?)\s*(?:\||:|-)\s*(\d+(?:[.,]\d+)?%?)$/);
      if (m) {
        const pct = Math.max(0, Math.min(100, Math.round(parseFloat(m[2].replace(',', '.')))));
        return { name: m[1].trim(), percent: pct, displayValue: `${pct}%` };
      }
      return { name: sk.trim(), percent: 75, displayValue: '' };
    }

    const name = String(sk?.name || sk?.title || sk?.label || '').trim();
    const candidateKeys = [
      'level', 'percentage', 'percent', 'score', 'value',
      'rating', 'mastery', 'proficiency', 'progress', 'rate', 'note'
    ];

    let rawVal = null;
    for (const k of candidateKeys) {
      if (sk && sk[k] !== undefined && sk[k] !== null && String(sk[k]).trim() !== '') {
        rawVal = sk[k];
        break;
      }
    }

    if (rawVal === null && sk && typeof sk === 'object') {
      for (const [k, v] of Object.entries(sk)) {
        if (['id', 'order', 'sort_order', 'position', 'user_id'].includes(k)) continue;
        if (typeof v === 'number' && v >= 0 && v <= 100) {
          rawVal = v;
          break;
        }
        if (typeof v === 'string' && /^\d+(?:[.,]\d+)?\s*%?$/.test(v.trim())) {
          rawVal = v;
          break;
        }
      }
    }

    if (rawVal === null) {
      return { name, percent: 0, displayValue: '' };
    }

    const str = String(rawVal).trim().replace(',', '.');
    const fracMatch = str.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    if (fracMatch) {
      const num = parseFloat(fracMatch[1]);
      const den = parseFloat(fracMatch[2]) || 100;
      const pct = Math.max(0, Math.min(100, Math.round((num / den) * 100)));
      return { name, percent: pct, displayValue: `${pct}%` };
    }

    const numMatch = str.match(/-?\d+(?:\.\d+)?/);
    if (numMatch) {
      let val = parseFloat(numMatch[0]);
      if (val > 0 && val <= 1 && !str.includes('%')) {
        val = val * 100;
      } else if (val > 0 && val <= 10 && !str.includes('%')) {
        val = val * 10;
      }
      const pct = Math.max(0, Math.min(100, Math.round(val)));
      return { name, percent: pct, displayValue: `${pct}%` };
    }

    return { name, percent: 0, displayValue: str };
  };

  const normalizedSkills = rawSkills.map(extractSkillData).filter(s => s.name);

  const servicesJsonForClient = JSON.stringify(
    services.map((s, idx) => ({
      id: s.id ?? idx,
      name: String(s.name || `Service ${idx + 1}`),
      description: String(s.description || ''),
      duration: String(s.duration || '')
    }))
  ).replace(/</g, '\\u003c');

  // 2. Génération du HTML Obsidian Mirror complet
  const html = `<!DOCTYPE html>
<html lang="fr" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(fullName)}${headline ? ` — ${esc(headline)}` : ''}</title>
  <meta name="description" content="Organisatrice GDG Cloud Abidjan et Women Techmakers (WTM) Ambassador. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT.">
  <link rel="canonical" href="https://teya-ama.ivoire.pro/">
  <script type="application/ld+json">
  {
      "@context": "https://schema.org",
      "@type": "Person",
      "name": "Teya Ama Phoebé",
      "jobTitle": "Développeuse Fullstack",
      "description": "Organisatrice GDG Cloud Abidjan et Women Techmakers (WTM) Ambassador. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT et des programmes techniques à fort",
      "inLanguage": "fr",
      "url": "https://teya-ama.ivoire.pro",
      "image": "https://ivoire.pro/storage/163/01M8XG81EB8QCAS3G3FA5TZ2ZB.jpg"
  }
  </script>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --sweep-pos: 45%;
      --light-angle: 125deg;
      --bg-obsidian: #020203;
    }
    body {
      font-family: "Times New Roman", Times, Georgia, serif;
      background-color: var(--bg-obsidian);
      color: #FFFFFF;
      overflow-x: hidden;
      background-image:
        radial-gradient(ellipse 85% 45% at 50% -6%, rgba(255, 255, 255, 0.08) 0%, transparent 72%),
        radial-gradient(circle at 84% 20%, rgba(226, 232, 240, 0.07) 0%, transparent 48%);
    }
    .font-display {
      font-family: "Times New Roman", Times, Georgia, serif;
      letter-spacing: -0.015em;
    }
    .font-mono-tech {
      font-family: 'JetBrains Mono', monospace;
    }
    /* Effet Cat-Eye Miroir Chrome Liquide Noir / Gris / Argent */
    .mirror-chrome-text {
      background: linear-gradient(
        var(--light-angle),
        #FFFFFF 0%,
        #E2E8F0 24%,
        #94A3B8 46%,
        #FFFFFF 52%,
        #E2E8F0 75%,
        #94A3B8 100%
      );
      background-size: 220% 220%;
      background-position: var(--sweep-pos) 50%;
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    .mercury-pill-btn {
      position: relative;
      background: linear-gradient(
        var(--light-angle),
        #FFFFFF 0%,
        #E2E8F0 28%,
        #94A3B8 50%,
        #FFFFFF 56%,
        #E2E8F0 85%,
        #FFFFFF 100%
      );
      background-size: 200% 200%;
      background-position: var(--sweep-pos) 50%;
      color: #020203;
      font-weight: 700;
      border-radius: 9999px;
      box-shadow:
        inset 0 1.5px 1px #FFFFFF,
        inset 0 -2px 3px rgba(15, 23, 42, 0.45),
        0 10px 26px -6px rgba(255, 255, 255, 0.28);
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease;
    }
    .mercury-pill-btn:hover {
      transform: translateY(-1px) scale(1.02);
      box-shadow:
        inset 0 1.5px 1px #FFFFFF,
        inset 0 -2px 3px rgba(15, 23, 42, 0.45),
        0 14px 32px -4px rgba(255, 255, 255, 0.42);
    }
    /* Cartes Résine Obsidienne Vernis Cat-Eye Miroir */
    .mirror-card {
      position: relative;
      border-radius: 1.6rem;
      background: linear-gradient(155deg, #121318 0%, #060608 50%, #020203 100%);
      border: 1.5px solid transparent;
      background-clip: padding-box;
      box-shadow:
        inset 0 1.5px 0 rgba(255, 255, 255, 0.52),
        inset 0 -1px 0 rgba(255, 255, 255, 0.12),
        inset 0 14px 28px -12px rgba(255, 255, 255, 0.14),
        0 24px 48px -14px rgba(0, 0, 0, 0.96);
      transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease;
      overflow: hidden;
    }
    .mirror-card::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1.5px;
      background: linear-gradient(
        var(--light-angle),
        rgba(255, 255, 255, 0.82) 0%,
        rgba(255, 255, 255, 0.12) 30%,
        rgba(226, 232, 240, 0.3) 52%,
        rgba(255, 255, 255, 0.08) 74%,
        rgba(255, 255, 255, 0.72) 100%
      );
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
      z-index: 2;
    }
    .mirror-card::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: radial-gradient(
        360px circle at var(--card-x, 50%) var(--card-y, 50%),
        rgba(255, 255, 255, 0.16),
        rgba(148, 163, 184, 0.06) 45%,
        transparent 72%
      );
      pointer-events: none;
      z-index: 1;
    }
    .mirror-card:hover {
      transform: translateY(-3px);
      box-shadow:
        inset 0 2px 1px rgba(255, 255, 255, 0.78),
        inset 0 -1px 0 rgba(255, 255, 255, 0.2),
        inset 0 18px 34px -10px rgba(255, 255, 255, 0.2),
        0 30px 58px -14px rgba(0, 0, 0, 0.98);
    }
    /* Échelle Verticale Centrée des Compétences */
    .v-scale-segment {
      position: relative;
      width: 24px;
      height: 86px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.2);
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.9);
      overflow: hidden;
      display: flex;
      align-items: flex-end;
    }
    .v-scale-fill {
      width: 100%;
      background: linear-gradient(
        180deg,
        #FFFFFF 0%,
        #E2E8F0 45%,
        #64748B 100%
      );
      box-shadow: 0 -2px 14px rgba(255, 255, 255, 0.45);
      transition: height 0.7s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .v-scale-node {
      width: 13px;
      height: 13px;
      border-radius: 9999px;
      background: #020203;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 10px rgba(255, 255, 255, 0.65);
    }
    /* Gouttes 3D Vernis Magnétique Noir / Gris / Miroir */
    .magnetic-drop-3d {
      position: relative;
      border-radius: 50%;
      background:
        radial-gradient(ellipse 130% 60% at 50% 108%, rgba(255, 255, 255, 0.45) 0%, rgba(148, 163, 184, 0.16) 40%, transparent 66%),
        radial-gradient(circle at 35% 30%, #475569 0%, #121216 45%, #020203 88%);
      box-shadow:
        inset 0 2px 3px rgba(255, 255, 255, 0.9),
        inset 0 -2px 6px rgba(255, 255, 255, 0.25),
        0 20px 38px -10px rgba(0, 0, 0, 0.95);
      overflow: hidden;
    }
    .magnetic-drop-3d::before {
      content: "";
      position: absolute;
      top: 13%;
      left: 18%;
      width: 35%;
      height: 15%;
      border-radius: 50%;
      background: linear-gradient(180deg, #FFFFFF 0%, rgba(255, 255, 255, 0.15) 100%);
      transform: rotate(-24deg);
    }
    .portrait-clean-mask {
      position: relative;
      width: 100%;
      max-width: 400px;
      height: 440px;
      margin-left: auto;
      margin-right: auto;
      -webkit-mask-image:
        radial-gradient(ellipse 68% 66% at 50% 44%, #000000 48%, rgba(0, 0, 0, 0.55) 74%, transparent 96%),
        linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, #000000 14%, #000000 72%, transparent 98%),
        linear-gradient(to right, transparent 0%, #000000 16%, #000000 84%, transparent 100%);
      -webkit-mask-composite: source-in;
      mask-image:
        radial-gradient(ellipse 68% 66% at 50% 44%, #000000 48%, rgba(0, 0, 0, 0.55) 74%, transparent 96%),
        linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, #000000 14%, #000000 72%, transparent 98%),
        linear-gradient(to right, transparent 0%, #000000 16%, #000000 84%, transparent 100%);
      mask-composite: intersect;
    }
    .card-expanded-full {
      grid-column: 1 / -1 !important;
      z-index: 25;
    }
    .clamp-3 {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  </style>
</head>
<body class="antialiased selection:bg-white/25 selection:text-white">
  <canvas id="dust-dissipation-canvas" class="fixed inset-0 pointer-events-none z-50"></canvas>
  <div id="top" class="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-20">

    <!-- 1. STICKY HEADER -->
    <header class="sticky top-4 z-40 flex items-center justify-between px-6 py-3 mb-14 rounded-full mirror-card !bg-black/85 backdrop-blur-xl">
      <a href="#hero" class="relative z-10 flex items-center gap-3">
        <span class="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center font-display font-bold text-xs mirror-chrome-text">ΦBE</span>
        <span class="font-display font-bold text-sm sm:text-base">${esc(fullName)}</span>
      </a>
      <nav class="relative z-10 hidden md:flex items-center gap-6 text-xs text-zinc-300">
        <a href="#projets" class="hover:text-white">Projets</a>
        <a href="#competences" class="hover:text-white">Compétences</a>
        <a href="#parcours" class="hover:text-white">Parcours</a>
        <a href="#blog" class="hover:text-white">Blog</a>
        <a href="#services" class="hover:text-white">Services &amp; RDV</a>
      </nav>
      <a href="#services" class="relative z-10 mercury-pill-btn px-4 py-2 text-xs">Le ΦCrafts Lab</a>
    </header>

    <!-- 2. HERO SECTION -->
    <section id="hero" class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-24">
      <div class="lg:col-span-7 space-y-6 relative z-20">
        ${profile.is_verified || locationLabel ? `
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-mono-tech text-zinc-300">
          <span class="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#FFFFFF]"></span>
          <span>${profile.is_verified ? 'PROFIL VÉRIFIÉ • ' : ''}${esc(locationLabel)}</span>
        </div>` : ''}
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06]">${esc(fullName)}</h1>
        ${headline ? `<p class="font-display italic text-xl sm:text-3xl font-bold mirror-chrome-text">${esc(headline)}</p>` : ''}
        <div class="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">${bioHtml}</div>
        <div class="flex flex-wrap gap-4 pt-2">
          <a href="#services" class="mercury-pill-btn px-7 py-3.5 text-sm">Le ΦCrafts Lab</a>
          ${cvUrl ? `<a href="${esc(cvUrl)}" target="_blank" rel="noopener" class="mirror-card px-6 py-3.5 !rounded-full text-sm font-medium hover:bg-white/10"><span class="relative z-10">Télécharger le CV (PDF)</span></a>` : ''}
        </div>
      </div>
      ${photoUrl ? `
      <div class="lg:col-span-5 flex justify-center relative">
        <div class="magnetic-drop-3d w-11 h-11 absolute top-2 left-4 z-20 pointer-events-none"></div>
        <div class="magnetic-drop-3d w-7 h-7 absolute bottom-12 right-4 z-20 pointer-events-none"></div>
        <div class="portrait-clean-mask">
          <img src="${esc(photoUrl)}" alt="" class="w-full h-full object-cover object-top" onerror="this.parentElement.style.display='none'">
        </div>
      </div>` : ''}
    </section>

    <!-- 3. GRILLE DE PROJETS / PORTFOLIO + ARBRE BINAIRE (0 & 1) -->
    <section id="projets" class="relative mb-24">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <p class="text-xs uppercase tracking-widest font-semibold mb-1 mirror-chrome-text font-mono-tech">
            Le monde binaire
          </p>
          <h2 class="font-display text-2xl sm:text-4xl font-bold">Projets &amp; Réalisations</h2>
        </div>
        <p class="text-xs sm:text-sm text-zinc-400">
          Clique sur une carte pour développer les détails ; clique sur ← Réduire pour refermer .
        </p>
      </div>
      ${projects.length ? `
      <div id="binary-tree-wrapper" class="relative pt-4 pb-24">
        <canvas id="binary-tree-canvas" class="absolute inset-0 w-full h-full pointer-events-none z-0"></canvas>
        <div id="projects-grid" class="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-x-12 lg:gap-x-24 gap-y-12 items-start">
          ${projects.map((p, i) => {
            const cover = p.cover_url || p.image_url || '';
            const techs = Array.isArray(p.technologies) ? p.technologies.join(' • ') : (p.technologies || '');
            const link = p.url || p.live_url || '';
            const side = i % 2 === 0 ? 'left' : 'right';
            const offsetClass = i % 2 === 1 ? 'md:mt-14' : '';
            return `
            <article id="project-card-${i}" data-leaf-side="${side}" onclick="expandProjectCard(${i})" class="project-leaf-card mirror-card p-6 sm:p-7 flex flex-col justify-between cursor-pointer ${offsetClass}">
              <div class="relative z-10">
                <div class="flex justify-between items-center mb-3">
                  <span class="text-xs font-mono-tech px-3 py-1 rounded-full bg-white/10">0${i + 1}</span>
                  ${techs ? `<span class="text-xs font-mono-tech text-zinc-400 truncate max-w-[65%]">${esc(techs)}</span>` : ''}
                </div>
                <h3 class="font-display text-xl font-bold mb-2">${esc(p.title || p.name || '')}</h3>
                <p class="project-summary text-sm text-zinc-300 leading-relaxed clamp-3">${esc(p.description || '')}</p>
              </div>
              <div class="project-expanded-content hidden relative z-10 mt-5 pt-4 border-t border-white/15 space-y-4 cursor-default" onclick="event.stopPropagation()">
                ${cover ? `<img src="${esc(cover)}" alt="" class="w-full h-56 object-cover rounded-xl border border-white/10" onerror="this.style.display='none'">` : ''}
                <p class="text-sm text-zinc-200 leading-relaxed">${esc(p.description || '')}</p>
                <div class="flex items-center justify-between gap-3 pt-1">
                  ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" class="text-xs underline text-white">Découvrir le projet →</a>` : '<span></span>'}
                  <button type="button" onclick="collapseProjectCard(event, ${i})" class="mercury-pill-btn px-4 py-1.5 text-xs">← Réduire</button>
                </div>
              </div>
              <div class="project-footer relative z-10 pt-4 mt-5 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                <span>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="underline text-white">Lien →</a>` : 'Aperçu'}</span>
                <span class="mirror-chrome-text font-semibold">Développer →</span>
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>` : `<p class="text-sm text-zinc-400">Aucune réalisation publiée pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 4. COMPÉTENCES — TITRE À GAUCHE + ÉCHELLE VERTICALE CENTRÉE -->
    <section id="competences" class="mb-24">
      <div class="mb-10">
        <h2 class="font-display text-2xl sm:text-4xl font-bold">Compétences</h2>
      </div>

      ${normalizedSkills.length ? `
      <div class="max-w-3xl mx-auto">
        ${normalizedSkills.map((sk, idx) => {
          const isLeft = idx % 2 === 0;
          const numLabel = String(idx + 1).padStart(2, '0');
          const roundedTop = idx === 0 ? 'rounded-t-full' : '';
          const roundedBottom = idx === normalizedSkills.length - 1 ? 'rounded-b-full' : '';
          return `
          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
            <!-- Colonne gauche -->
            <div class="flex items-center justify-end ${isLeft ? '' : 'opacity-0 pointer-events-none select-none'}">
              ${isLeft ? `
              <div class="text-right max-w-[230px] sm:max-w-xs">
                <p class="font-display font-bold text-sm sm:text-lg text-white leading-snug">
                  <span class="font-mono-tech text-xs mirror-chrome-text mr-1">${numLabel} |</span>${esc(sk.name)}
                </p>
                ${sk.displayValue ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5">${esc(sk.displayValue)}</p>` : ''}
              </div>
              <div class="w-5 sm:w-9 h-[2px] bg-white/50 ml-2.5 sm:ml-3.5 shrink-0"></div>
              <div class="v-scale-node -mr-1.5 z-10 shrink-0"></div>
              ` : ''}
            </div>

            <!-- Colonne centrale verticale : segment d'échelle rempli selon le niveau Ivoire.pro -->
            <div class="flex flex-col items-center py-1">
              <div class="v-scale-segment ${roundedTop} ${roundedBottom}" role="progressbar" aria-valuenow="${sk.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(sk.name)}">
                <div class="v-scale-fill" style="height: ${sk.percent}%;"></div>
              </div>
            </div>

            <!-- Colonne droite -->
            <div class="flex items-center justify-start ${!isLeft ? '' : 'opacity-0 pointer-events-none select-none'}">
              ${!isLeft ? `
              <div class="v-scale-node -ml-1.5 z-10 shrink-0"></div>
              <div class="w-5 sm:w-9 h-[2px] bg-white/50 mr-2.5 sm:mr-3.5 shrink-0"></div>
              <div class="text-left max-w-[230px] sm:max-w-xs">
                <p class="font-display font-bold text-sm sm:text-lg text-white leading-snug">
                  <span class="font-mono-tech text-xs mirror-chrome-text mr-1">${numLabel} |</span>${esc(sk.name)}
                </p>
                ${sk.displayValue ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5">${esc(sk.displayValue)}</p>` : ''}
              </div>
              ` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucune compétence renseignée sur Ivoire.pro.</p>`}
    </section>

    <!-- 5. PARCOURS EXPÉRIENCES & FORMATIONS -->
    <section id="parcours" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Parcours : Expériences &amp; Formations</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${experiences.map(exp => `
          <article class="mirror-card p-6">
            <div class="relative z-10">
              ${exp.period ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(exp.period)}</span>` : ''}
              <h3 class="font-display text-xl font-bold mt-1">${esc(exp.job_title || exp.title || '')}</h3>
              ${exp.company ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5 mb-3">${esc(exp.company)}</p>` : ''}
              <p class="text-sm text-zinc-300 leading-relaxed clamp-3">${esc(exp.description || '')}</p>
            </div>
          </article>
        `).join('')}
        ${educations.map(ed => {
          const period = ed.period || [ed.start_year, ed.end_year].filter(Boolean).join(' — ');
          return `
          <article class="mirror-card p-6">
            <div class="relative z-10">
              ${period ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(period)}</span>` : ''}
              <h3 class="font-display text-xl font-bold mt-1">${esc(ed.degree || ed.title || '')}</h3>
              ${(ed.school || ed.institution) ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5 mb-3">${esc(ed.school || ed.institution)}</p>` : ''}
              <p class="text-sm text-zinc-300 leading-relaxed clamp-3">${esc(ed.description || '')}</p>
            </div>
          </article>`;
        }).join('')}
      </div>
    </section>

    <!-- 6. BLOG / ARTICLES -->
    <section id="blog" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Articles &amp; Blog</h2>
      ${posts.length ? `
      <div id="blog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        ${posts.map((post, idx) => {
          const img = post.featured_image_thumb || post.featured_image || '';
          const rawFull = stripHtml(post.content || post.body || post.description || post.excerpt || '');
          const rawExcerpt = stripHtml(post.excerpt || rawFull);
          return `
          <article id="blog-card-${idx}" onclick="expandBlogCard(${idx})" class="blog-mirror-card mirror-card p-6 flex flex-col justify-between cursor-pointer">
            <div class="relative z-10">
              <h3 class="font-display text-lg font-bold mb-2">${esc(post.title || '')}</h3>
              <p class="blog-excerpt text-sm text-zinc-300 leading-relaxed clamp-3">${esc(rawExcerpt)}</p>
            </div>
            <div class="blog-full-content hidden relative z-10 mt-4 pt-4 border-t border-white/15 space-y-3 cursor-default" onclick="event.stopPropagation()">
              ${img ? `<img src="${esc(img)}" alt="" class="w-full h-44 object-cover rounded-xl border border-white/10" onerror="this.style.display='none'">` : ''}
              <p class="text-sm text-zinc-200 leading-relaxed whitespace-pre-line">${esc(rawFull)}</p>
              <div class="flex justify-end">
                <button type="button" onclick="collapseBlogCard(event, ${idx})" class="mercury-pill-btn px-4 py-1.5 text-xs">← Réduire</button>
              </div>
            </div>
            <div class="blog-footer relative z-10 pt-4 mt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
              <span>Article</span>
              <span class="mirror-chrome-text font-semibold">Lire →</span>
            </div>
          </article>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucun article publié pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 7. SERVICES & DEMARRER UN PROJET (TOUT EN BAS APRÈS PARCOURS & BLOG) -->
    <section id="services" class="mb-20">
      <div class="mb-8 space-y-1.5">
        <h2 class="font-display text-2xl sm:text-4xl font-bold">Le ΦCrafts Lab • Services</h2>
        <p class="text-xs sm:text-sm italic text-zinc-400 leading-relaxed">
          Le main and manus, ici l'esprit c'est vous, les mains c'est moi votre (craftswoman)
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <!-- Colonne gauche : Services cliquables & Canaux directs -->
        <div class="lg:col-span-5 space-y-6">
          <p class="text-xs font-mono-tech uppercase tracking-widest text-zinc-400">
            Choisir un service pour un RDV ou « Autre service »
          </p>

          <div class="space-y-3">
            ${services.map((s, idx) => {
              const sName = String(s.name || `Service ${idx + 1}`);
              return `
              <button type="button" onclick="selectServiceForRdv(${idx})" class="w-full text-left mirror-card p-4 flex items-center justify-between gap-3 group">
                <div class="relative z-10">
                  <p class="font-display font-bold text-base text-white group-hover:underline">${esc(sName)}</p>
                  ${s.description ? `<p class="text-xs text-zinc-400 clamp-3 mt-0.5">${esc(s.description)}</p>` : ''}
                  <span class="inline-block text-[11px] font-mono-tech mirror-chrome-text mt-1.5">tarif sur mesure</span>
                </div>
                <span class="relative z-10 text-xs font-mono-tech shrink-0 mirror-chrome-text">RDV →</span>
              </button>`;
            }).join('')}

            <button type="button" onclick="selectCustomService()" class="w-full text-left mirror-card p-4 flex items-center justify-between gap-3 group">
              <div class="relative z-10">
                <p class="font-display font-bold text-base text-white group-hover:underline">Autre service</p>
                <p class="text-xs text-zinc-400 mt-0.5">Demande sur mesure avec messages et précisions additionnelles.</p>
                <span class="inline-block text-[11px] font-mono-tech mirror-chrome-text mt-1.5">tarif sur mesure</span>
              </div>
              <span class="relative z-10 text-xs font-mono-tech shrink-0 mirror-chrome-text">Sur mesure →</span>
            </button>
          </div>

          <!-- Canaux directs -->
          <div class="pt-3 space-y-3 text-xs text-zinc-300">
            ${email ? `
            <div class="flex items-center gap-3">
              <span class="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center font-mono-tech">@</span>
              <div>
                <p class="text-[10px] font-mono-tech uppercase text-zinc-500">Email</p>
                <a href="mailto:${esc(email)}" class="text-sm text-white underline">${esc(email)}</a>
              </div>
            </div>` : ''}
            ${phone ? `
            <div class="flex items-center gap-3">
              <span class="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center font-mono-tech">#</span>
              <div>
                <p class="text-[10px] font-mono-tech uppercase text-zinc-500">Téléphone / WhatsApp</p>
                <a href="tel:${esc(phone)}" class="text-sm text-white underline">${esc(phone)}</a>
              </div>
            </div>` : ''}
            ${locationLabel ? `
            <div class="mirror-card px-4 py-3 !rounded-2xl flex items-center gap-3">
              <span class="relative z-10 w-8 h-8 rounded-full border border-white/15 flex items-center justify-center font-mono-tech">◎</span>
              <div class="relative z-10">
                <p class="text-[10px] font-mono-tech uppercase text-zinc-500">Basée à</p>
                <p class="text-sm text-white">${esc(locationLabel)}</p>
              </div>
            </div>` : ''}
            ${Object.entries(socials).filter(([, u]) => Boolean(u)).length ? `
            <div class="flex flex-wrap gap-3 pt-1">
              ${Object.entries(socials).filter(([, u]) => Boolean(u)).map(([net, u]) => `
                <a href="${esc(String(u).trim())}" target="_blank" rel="noopener" class="underline text-white capitalize">${esc(net)}</a>
              `).join('')}
            </div>` : ''}
          </div>
        </div>

        <!-- Colonne droite : Formulaire RDV / Autre service + Choix Mail / WhatsApp / Bot Telegram -->
        <div id="rdv-atelier" class="lg:col-span-7 mirror-card p-6 sm:p-8">
          <form id="service-request-form" class="relative z-10 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Service *</label>
                <select id="service-choice-select" name="service_choice" onchange="handleServiceChoiceChange()" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
                  ${services.map((s, idx) => `<option value="${esc(String(s.name || `Service ${idx + 1}`))}">RDV — ${esc(String(s.name || `Service ${idx + 1}`))}</option>`).join('')}
                  <option value="Autre service">Autre service</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Créneau RDV (Optionnel)</label>
                <input type="text" name="slot" placeholder="Ex. Mardi 15h" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
              </div>
            </div>

            <div id="custom-service-fields" class="hidden p-4 rounded-2xl bg-white/[0.03] border border-white/15 space-y-3">
              <p class="text-xs font-mono-tech mirror-chrome-text">Précisions pour « Autre service »</p>
              <input type="text" name="custom_title" placeholder="Intitulé de votre autre service *" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
              <textarea name="extra_messages" rows="3" placeholder="Messages complémentaires, liens, détails techniques..." class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Nom complet *</label>
                <input type="text" name="name" placeholder="Votre nom *" required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
              </div>
              <div>
                <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Téléphone / WhatsApp *</label>
                <input type="tel" name="phone" placeholder="+225..." required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Email (Optionnel)</label>
              <input type="email" name="email" placeholder="vous@exemple.com" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
            </div>

            <div>
              <label class="block text-[11px] font-mono-tech uppercase text-zinc-400 mb-1.5">Message *</label>
              <textarea name="message" rows="4" placeholder="Décrivez votre besoin ou votre demande de RDV..." required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white"></textarea>
            </div>

            <div class="pt-2 space-y-3">
              <p class="text-xs text-zinc-400">Envoyer directement via :</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button type="button" onclick="sendViaChannel('email')" class="mirror-card py-3 px-4 text-xs font-semibold hover:bg-white/10">
                  <span class="relative z-10">Par Mail ↗</span>
                </button>
                <button type="button" onclick="sendViaChannel('whatsapp')" class="mercury-pill-btn py-3 px-4 text-xs">
                  WhatsApp ↗
                </button>
                <button type="button" onclick="sendViaChannel('telegram')" class="mirror-card py-3 px-4 text-xs font-semibold hover:bg-white/10">
                  <span class="relative z-10">Telegram ↗</span>
                </button>
              </div>
              <button type="submit" class="w-full py-2 text-xs font-mono-tech underline text-zinc-400 hover:text-white">
              </button>
            </div>
            <p id="form-feedback" class="text-xs text-center text-zinc-300 hidden"></p>
          </form>
        </div>
      </div>
    </section>

    <!-- 8. FOOTER -->
    <footer class="mirror-card px-6 sm:px-8 py-6">
      <div class="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div class="space-y-1">
          <div class="flex items-center gap-3">
            <span class="font-display font-bold text-base mirror-chrome-text">${esc(fullName)}</span>
            ${locationLabel ? `<span class="text-xs font-mono-tech text-zinc-400">• ${esc(locationLabel)}</span>` : ''}
          </div>
          ${headline ? `<p class="text-xs text-zinc-400 italic">${esc(headline)}</p>` : ''}
        </div>
        <div class="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
          <a href="#projets" class="hover:text-white">Projets</a>
          <a href="#competences" class="hover:text-white">Compétences</a>
          <a href="#parcours" class="hover:text-white">Parcours</a>
          <a href="#blog" class="hover:text-white">Blog</a>
          <a href="#services" class="hover:text-white">Le ΦCrafts Lab</a>
          ${Object.entries(socials).filter(([, u]) => Boolean(u)).map(([net, u]) => `
            <a href="${esc(String(u).trim())}" target="_blank" rel="noopener" class="underline text-white capitalize">${esc(net)}</a>
          `).join('')}
          <a href="#top" class="mercury-pill-btn px-3.5 py-1.5 text-xs">↑ Haut</a>
        </div>
      </div>
      <div class="relative z-10 mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono-tech text-zinc-500">
        <span>© ${new Date().getFullYear()} ${esc(fullName)}</span>
        <span>${email ? esc(email) : 'Ivoire.pro'}</span>
      </div>
    </footer>
  </div>

  <!-- BOUTON FLOTTANT LE ΦCRAFTS LAB -->
  <a href="#services" aria-label="Le ΦCrafts Lab" class="fixed bottom-6 right-6 z-50 animate-bounce mercury-pill-btn px-5 py-3.5 text-xs shadow-2xl flex items-center gap-2">
    <span>Le ΦCrafts Lab</span>
  </a>

  <!-- SCRIPT VIVANT : REFLET CAT-EYE + ARBRE BINAIRE (0 & 1) + POUSSIÈRE ARGENTÉE + SERVICES/RDV + BEACON -->
  <script>
    const SERVICES_DATA = ${servicesJsonForClient};
    const CONTACT_EMAIL = ${JSON.stringify(email || '')};
    const CONTACT_WHATSAPP = ${JSON.stringify(whatsappLink || '')};
    const TELEGRAM_BOT_URL = ${JSON.stringify(TELEGRAM_BOT_URL)};

    const rootEl = document.documentElement;
    const allMirrorCards = document.querySelectorAll('.mirror-card');
    let targetSweep = 48;
    let currentSweep = 48;
    let lastMoveTime = Date.now();

    window.addEventListener('pointermove', (e) => {
      lastMoveTime = Date.now();
      targetSweep = (e.clientX / Math.max(1, window.innerWidth)) * 100;
      allMirrorCards.forEach(card => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--card-x', \`\${e.clientX - rect.left}px\`);
        card.style.setProperty('--card-y', \`\${e.clientY - rect.top}px\`);
      });
    });

    function animateChromeSweep() {
      if (Date.now() - lastMoveTime > 2400) {
        targetSweep = 50 + Math.sin(Date.now() * 0.0012) * 26;
      }
      currentSweep += (targetSweep - currentSweep) * 0.1;
      const angle = Math.round(112 + (currentSweep - 50) * 0.9);
      rootEl.style.setProperty('--sweep-pos', \`\${Math.round(currentSweep)}%\`);
      rootEl.style.setProperty('--light-angle', \`\${angle}deg\`);
      requestAnimationFrame(animateChromeSweep);
    }
    requestAnimationFrame(animateChromeSweep);

    const treeCanvas = document.getElementById('binary-tree-canvas');
    const treeCtx = treeCanvas ? treeCanvas.getContext('2d') : null;
    const treeWrapper = document.getElementById('binary-tree-wrapper');

    function resizeTreeCanvas() {
      if (!treeWrapper || !treeCanvas || !treeCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = treeWrapper.getBoundingClientRect();
      treeCanvas.width = Math.max(1, rect.width) * dpr;
      treeCanvas.height = Math.max(1, rect.height) * dpr;
      treeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resizeTreeCanvas);
    resizeTreeCanvas();

    function drawBit(ctx, bit, x, y, size, alpha, bright) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
      ctx.font = \`700 \${size}px "JetBrains Mono", monospace\`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bright ? '#FFFFFF' : '#94A3B8';
      ctx.fillText(bit, x, y);
      ctx.restore();
    }

    function drawBinaryCurve(ctx, p0, p1, p2, count, t, amp, freq, baseSize, seed) {
      for (let i = 0; i <= count; i++) {
        const u = ((i / count) + t * 0.14) % 1;
        const inv = 1 - u;
        const x = inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x;
        const y = inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y;
        const dx = 2 * inv * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
        const dy = 2 * inv * (p1.y - p0.y) + 2 * u * (p2.y - p1.y);
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const phase = u * freq - t * 2.5 + seed;
        const sinV = Math.sin(phase);
        const cosV = Math.cos(phase);
        const waveOffset = sinV * amp * Math.sin(u * Math.PI);
        const bit = ((i + Math.floor(seed * 7)) % 2 === 0) ? '1' : '0';
        const alpha = (0.28 + (cosV + 1) * 0.34) * Math.sin(u * Math.PI * 0.92 + 0.08);
        const size = Math.round(baseSize + (cosV + 1) * 1.4);
        drawBit(ctx, bit, x + nx * waveOffset, y + ny * waveOffset, size, alpha, cosV > 0.35);
      }
    }

    function renderBinaryTree(timeMs) {
      if (!treeWrapper || !treeCanvas || !treeCtx) return;
      const w = treeWrapper.clientWidth;
      const h = treeWrapper.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (treeCanvas.height !== Math.round(h * dpr) || treeCanvas.width !== Math.round(w * dpr)) {
        resizeTreeCanvas();
      }
      treeCtx.clearRect(0, 0, w, h);
      const t = timeMs * 0.001;
      const isMobile = w < 768;
      const trunkX = isMobile ? 20 : w * 0.5;
      const topY = 24;
      const collarY = h - 78;
      const bottomY = h - 8;
      const trunkAmp = isMobile ? 9 : 19;

      let stepCount = 0;
      for (let y = topY; y <= collarY; y += 17) {
        stepCount++;
        const downRatio = (y - topY) / Math.max(1, collarY - topY);
        const localAmp = trunkAmp * (0.85 + Math.pow(downRatio, 2.2) * 0.6);
        const phase = y * 0.034 - t * 2.5;
        const sinV = Math.sin(phase);
        const cosV = Math.cos(phase);
        const x1 = trunkX + sinV * localAmp;
        const x2 = trunkX - sinV * localAmp;
        const bitA = (stepCount % 2 === 0) ? '1' : '0';
        const bitB = (stepCount % 2 === 0) ? '0' : '1';
        drawBit(treeCtx, bitA, x1, y, Math.round(10 + (cosV + 1) * 1.5), 0.36 + (cosV + 1) * 0.32, cosV > 0.25);
        drawBit(treeCtx, bitB, x2, y, Math.round(10 + (-cosV + 1) * 1.5), 0.36 + (-cosV + 1) * 0.32, -cosV > 0.25);
      }

      const spread = isMobile ? 76 : Math.min(230, w * 0.22);
      const roots = [
        { endX: trunkX - spread, endY: bottomY - 6, cpX: trunkX - spread * 0.45, cpY: collarY + 16, amp: 6, count: 14, seed: 1.1 },
        { endX: trunkX + spread, endY: bottomY - 6, cpX: trunkX + spread * 0.45, cpY: collarY + 16, amp: 6, count: 14, seed: 4.9 },
        { endX: trunkX, endY: bottomY + 2, cpX: trunkX + 4, cpY: collarY + 34, amp: 4, count: 10, seed: 6.1 }
      ];
      roots.forEach(r => {
        drawBinaryCurve(
          treeCtx,
          { x: trunkX, y: collarY - 4 },
          { x: r.cpX, y: r.cpY },
          { x: r.endX, y: r.endY },
          r.count,
          t * 0.85,
          r.amp,
          9,
          9,
          r.seed
        );
      });

      const wrapperRect = treeWrapper.getBoundingClientRect();
      const cards = document.querySelectorAll('.project-leaf-card');
      cards.forEach((card, idx) => {
        if (card.classList.contains('card-expanded-full')) return;
        const cRect = card.getBoundingClientRect();
        const cardCenterX = (cRect.left - wrapperRect.left) + cRect.width * 0.5;
        const isLeftOfTrunk = !isMobile && cardCenterX < trunkX;
        const leafY = (cRect.top - wrapperRect.top) + Math.min(72, cRect.height * 0.3);
        const startX = trunkX;
        const startY = Math.min(collarY - 20, leafY + 42);
        const endX = isMobile
          ? (cRect.left - wrapperRect.left) + 6
          : (isLeftOfTrunk ? (cRect.right - wrapperRect.left) : (cRect.left - wrapperRect.left));
        const endY = leafY;
        const cpX = (startX + endX) * 0.5;
        const cpY = endY - 14;
        drawBinaryCurve(treeCtx, { x: startX, y: startY }, { x: cpX, y: cpY }, { x: endX, y: endY }, 14, t, 5, 11, 10, idx * 1.7);
        drawBinaryCurve(treeCtx, { x: startX, y: startY }, { x: cpX, y: cpY }, { x: endX, y: endY }, 14, t, -5, 11, 10, idx * 1.7 + Math.PI);
      });

      requestAnimationFrame(renderBinaryTree);
    }
    requestAnimationFrame(renderBinaryTree);

    // Poussière argentée au clic sur Réduire
    const dustCanvas = document.getElementById('dust-dissipation-canvas');
    const dustCtx = dustCanvas ? dustCanvas.getContext('2d') : null;
    let dustParticles = [];

    function resizeDustCanvas() {
      if (!dustCanvas || !dustCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dustCanvas.width = window.innerWidth * dpr;
      dustCanvas.height = window.innerHeight * dpr;
      dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resizeDustCanvas);
    resizeDustCanvas();

    function emitSilverDust(element) {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      for (let i = 0; i < 150; i++) {
        dustParticles.push({
          x: rect.left + Math.random() * rect.width,
          y: rect.top + Math.random() * rect.height,
          vx: (Math.random() - 0.5) * 3.2,
          vy: -0.6 - Math.random() * 2.6,
          size: 1 + Math.random() * 2.2,
          alpha: 0.8 + Math.random() * 0.2,
          decay: 0.015 + Math.random() * 0.015,
          bright: i % 3 === 0
        });
      }
    }

    function animateDust() {
      if (dustCtx) {
        dustCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = dustParticles.length - 1; i >= 0; i--) {
          const p = dustParticles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.98;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            dustParticles.splice(i, 1);
            continue;
          }
          dustCtx.save();
          dustCtx.globalAlpha = Math.max(0, p.alpha);
          dustCtx.fillStyle = p.bright ? '#FFFFFF' : '#CBD5E1';
          dustCtx.beginPath();
          dustCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          dustCtx.fill();
          dustCtx.restore();
        }
      }
      requestAnimationFrame(animateDust);
    }
    requestAnimationFrame(animateDust);

    function expandProjectCard(index) {
      const card = document.getElementById(\`project-card-\${index}\`);
      if (!card) return;
      const isExpanded = card.classList.contains('card-expanded-full');
      document.querySelectorAll('.project-leaf-card').forEach((other) => {
        other.classList.remove('card-expanded-full', '!md:mt-0');
        const exp = other.querySelector('.project-expanded-content');
        const foot = other.querySelector('.project-footer');
        const sum = other.querySelector('.project-summary');
        if (exp) exp.classList.add('hidden');
        if (foot) foot.classList.remove('hidden');
        if (sum) sum.classList.remove('hidden');
      });
      if (!isExpanded) {
        card.classList.add('card-expanded-full', '!md:mt-0');
        const exp = card.querySelector('.project-expanded-content');
        const foot = card.querySelector('.project-footer');
        const sum = card.querySelector('.project-summary');
        if (exp) exp.classList.remove('hidden');
        if (foot) foot.classList.add('hidden');
        if (sum) sum.classList.add('hidden');
      }
      setTimeout(resizeTreeCanvas, 60);
    }

    function collapseProjectCard(event, index) {
      if (event) event.stopPropagation();
      const card = document.getElementById(\`project-card-\${index}\`);
      if (!card) return;
      emitSilverDust(card);
      card.classList.remove('card-expanded-full', '!md:mt-0');
      const exp = card.querySelector('.project-expanded-content');
      const foot = card.querySelector('.project-footer');
      const sum = card.querySelector('.project-summary');
      if (exp) exp.classList.add('hidden');
      if (foot) foot.classList.remove('hidden');
      if (sum) sum.classList.remove('hidden');
      setTimeout(resizeTreeCanvas, 60);
    }

    function expandBlogCard(index) {
      const card = document.getElementById(\`blog-card-\${index}\`);
      if (!card) return;
      const isExpanded = card.classList.contains('card-expanded-full');
      document.querySelectorAll('.blog-mirror-card').forEach((other) => {
        other.classList.remove('card-expanded-full');
        const full = other.querySelector('.blog-full-content');
        const foot = other.querySelector('.blog-footer');
        const exc = other.querySelector('.blog-excerpt');
        if (full) full.classList.add('hidden');
        if (foot) foot.classList.remove('hidden');
        if (exc) exc.classList.remove('hidden');
      });
      if (!isExpanded) {
        card.classList.add('card-expanded-full');
        const full = card.querySelector('.blog-full-content');
        const foot = card.querySelector('.blog-footer');
        const exc = card.querySelector('.blog-excerpt');
        if (full) full.classList.remove('hidden');
        if (foot) foot.classList.add('hidden');
        if (exc) exc.classList.add('hidden');
      }
    }

    function collapseBlogCard(event, index) {
      if (event) event.stopPropagation();
      const card = document.getElementById(\`blog-card-\${index}\`);
      if (!card) return;
      emitSilverDust(card);
      card.classList.remove('card-expanded-full');
      const full = card.querySelector('.blog-full-content');
      const foot = card.querySelector('.blog-footer');
      const exc = card.querySelector('.blog-excerpt');
      if (full) full.classList.add('hidden');
      if (foot) foot.classList.remove('hidden');
      if (exc) exc.classList.remove('hidden');
    }

    // Gestion Services / RDV / Autre service / Canaux d'envoi
    function handleServiceChoiceChange() {
      const sel = document.getElementById('service-choice-select');
      const customBox = document.getElementById('custom-service-fields');
      if (!sel || !customBox) return;
      if (sel.value === 'Autre service') {
        customBox.classList.remove('hidden');
      } else {
        customBox.classList.add('hidden');
      }
    }

    function selectServiceForRdv(idx) {
      const item = SERVICES_DATA[idx];
      const sel = document.getElementById('service-choice-select');
      if (sel && item) {
        sel.value = item.name;
        handleServiceChoiceChange();
      }
      document.getElementById('rdv-atelier')?.scrollIntoView({ behavior: 'smooth' });
    }

    function selectCustomService() {
      const sel = document.getElementById('service-choice-select');
      if (sel) {
        sel.value = 'Autre service';
        handleServiceChoiceChange();
      }
      document.getElementById('rdv-atelier')?.scrollIntoView({ behavior: 'smooth' });
    }

    function buildFormattedRequestText(fd) {
      const service = fd.get('service_choice') || '';
      const slot = fd.get('slot') || '';
      const customTitle = fd.get('custom_title') || '';
      const extraMessages = fd.get('extra_messages') || '';
      const name = fd.get('name') || '';
      const phone = fd.get('phone') || '';
      const emailVal = fd.get('email') || '';
      const msg = fd.get('message') || '';

      return [
        'Le ΦCrafts Lab — Demande / RDV',
        \`Service : \${service}\`,
        customTitle ? \`Intitulé autre service : \${customTitle}\` : '',
        slot ? \`Créneau souhaité : \${slot}\` : '',
        \`Nom : \${name}\`,
        \`Téléphone / WhatsApp : \${phone}\`,
        emailVal ? \`Email : \${emailVal}\` : '',
        msg ? \`Message : \${msg}\` : '',
        extraMessages ? \`Messages additionnels : \${extraMessages}\` : ''
      ].filter(Boolean).join('\\n');
    }

    function sendViaChannel(channel) {
      const form = document.getElementById('service-request-form');
      if (!form) return;
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const formatted = buildFormattedRequestText(fd);
      const encoded = encodeURIComponent(formatted);

      if (channel === 'email') {
        const subject = encodeURIComponent(\`Le ΦCrafts Lab — \${fd.get('service_choice') || 'Demande'}\`);
        const targetMail = CONTACT_EMAIL || '';
        window.location.href = \`mailto:\${encodeURIComponent(targetMail)}?subject=\${subject}&body=\${encoded}\`;
      } else if (channel === 'whatsapp') {
        if (CONTACT_WHATSAPP) {
          const sep = CONTACT_WHATSAPP.includes('?') ? '&' : '?';
          window.open(\`\${CONTACT_WHATSAPP}\${sep}text=\${encoded}\`, '_blank', 'noopener');
        } else {
          window.open(\`https://wa.me/?text=\${encoded}\`, '_blank', 'noopener');
        }
      } else if (channel === 'telegram') {
        const botBase = TELEGRAM_BOT_URL || 'https://t.me';
        const url = botBase.includes('?')
          ? \`\${botBase}&text=\${encoded}\`
          : \`\${botBase}?text=\${encoded}\`;
        window.open(url, '_blank', 'noopener');
      }
    }

    navigator.sendBeacon(
      'https://ivoire.pro/api/v1/site/events?pk=ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL',
      new Blob([JSON.stringify({ type: 'view' })], { type: 'application/json' })
    );

    document.getElementById('service-request-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fb = document.getElementById('form-feedback');
      fb.classList.remove('hidden');
      fb.textContent = 'Envoi en cours...';
      const combinedMessage = buildFormattedRequestText(fd);
      const res = await fetch('https://ivoire.pro/api/v1/site/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL'
        },
        body: JSON.stringify({
          name: fd.get('name'),
          phone: fd.get('phone'),
          email: fd.get('email'),
          message: combinedMessage
        })
      });
      if (res.ok) {
        fb.textContent = 'Demande enregistrée avec succès !';
        e.target.reset();
        handleServiceChoiceChange();
      } else {
        fb.textContent = 'Enregistrement impossible pour le moment : utilisez Mail, WhatsApp ou le Bot Telegram ci-dessus.';
      }
    });
  </script>
</body>
</html>`;

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(html);
}