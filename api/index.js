export default async function handler(req, res) {
  const BASE = 'https://ivoire.pro/api/v1/site';
  const PK = 'ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL';
  const TELEGRAM_BOT_URL = 'https://t.me/TeyaLab_bot';
  const headers = { Authorization: `Bearer ${PK}` };

  const stripJunk = (v) =>
    String(v ?? '')
      .replace(/\b(dev|opojih|lkjkhj)\b/gi, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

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

  const services = (Array.isArray(servicesData)
    ? servicesData
    : (Array.isArray(profileData?.services) ? profileData.services : [])
  ).map((s) => ({
    ...s,
    name: stripJunk(s.name),
    description: stripJunk(s.description),
    duration: stripJunk(s.duration),
    price_display: stripJunk(s.price_display)
  }));

  const projects = (Array.isArray(projectsData) ? projectsData : []).map((p) => ({
    ...p,
    title: stripJunk(p.title),
    name: stripJunk(p.name),
    description: stripJunk(p.description),
    technologies: Array.isArray(p.technologies)
      ? p.technologies.map((t) => stripJunk(t)).filter(Boolean)
      : stripJunk(p.technologies)
  }));

  const skills = (Array.isArray(skillsData)
    ? skillsData
    : (Array.isArray(profileData?.skills) ? profileData.skills : [])
  ).map((sk) => {
    if (typeof sk === 'string') return { name: stripJunk(sk), level: '', category: '' };
    return {
      ...sk,
      name: stripJunk(sk.name),
      level: stripJunk(sk.level),
      category: stripJunk(sk.category || sk.group || sk.type || '')
    };
  }).filter((sk) => sk.name);

  const experiences = (Array.isArray(expData) ? expData : []).map((exp) => ({
    ...exp,
    job_title: stripJunk(exp.job_title),
    title: stripJunk(exp.title),
    company: stripJunk(exp.company),
    period: stripJunk(exp.period),
    description: stripJunk(exp.description)
  }));

  const educations = (Array.isArray(eduData) ? eduData : []).map((ed) => ({
    ...ed,
    degree: stripJunk(ed.degree),
    title: stripJunk(ed.title),
    school: stripJunk(ed.school),
    institution: stripJunk(ed.institution),
    period: stripJunk(ed.period),
    description: stripJunk(ed.description)
  }));

  const posts = (Array.isArray(postsData?.data || postsData)
    ? (postsData?.data || postsData)
    : []
  ).map((post) => ({
    ...post,
    title: stripJunk(post.title),
    excerpt: stripJunk(post.excerpt)
  }));

  const fullName = stripJunk(profile.full_name || '');
  const headline = stripJunk(profile.headline || '');
  const bioHtml = stripJunk(profile.bio || '');
  const photoUrl = stripJunk(profile.photo_url || '');
  const cvUrl = stripJunk(profile.cv_url || '');
  const city = stripJunk(profile.location?.city || '');
  const countryCode = stripJunk(profile.location?.country_code || '');
  const locationLabel = [city, countryCode].filter(Boolean).join(', ');
  const whatsappLink = stripJunk(contact.whatsapp_link || '');
  const email = stripJunk(contact.email || '');
  const phone = stripJunk(contact.phone || '');

  const reqUrl = String(req.url || '');
  if (reqUrl.includes('/llms.txt') || req.query?.format === 'llms') {
    const llmsMarkdown = [
      `# ${fullName || 'Portfolio'}`,
      headline ? `> ${headline}` : '',
      locationLabel ? `Location: ${locationLabel}` : '',
      bioHtml ? `\n## Bio\n${bioHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}` : '',
      projects.length
        ? `\n## Projets\n${projects.map((p) => `- **${p.title || p.name || ''}**: ${p.description || ''}`).join('\n')}`
        : '',
      skills.length
        ? `\n## Compétences\n${skills.map((s) => `- ${s.name}${s.category ? ` (${s.category})` : ''}${s.level ? ` — ${s.level}` : ''}`).join('\n')}`
        : '',
      services.length
        ? `\n## Services\n${services.map((s) => `- **${s.name || ''}**: ${s.description || ''}`).join('\n')}`
        : '',
      posts.length
        ? `\n## Articles\n${posts.map((pt) => `- **${pt.title || ''}**: ${pt.excerpt || ''}`).join('\n')}`
        : ''
    ].filter(Boolean).join('\n\n');

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=1800');
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return res.status(200).send(llmsMarkdown);
  }

  const esc = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const formatPrice = (s) => {
    if (s.price_display) return esc(s.price_display);
    if (s.price !== undefined && s.price !== null && s.price !== '') {
      const amount = Number(s.price).toLocaleString('fr-FR');
      const curr = s.currency === 'XOF' ? 'FCFA' : (s.currency || 'FCFA');
      const unit = s.unit ? ` / ${esc(s.unit)}` : '';
      return `${amount} ${esc(curr)}${unit}`;
    }
    return '';
  };

  // Regroupement des compétences par catégorie pour l'échelle verticale neurones/billes
  const groupedSkillsMap = new Map();
  skills.forEach((sk) => {
    const cat = sk.category || 'Général';
    if (!groupedSkillsMap.has(cat)) groupedSkillsMap.set(cat, []);
    groupedSkillsMap.get(cat).push(sk);
  });
  const skillGroups = Array.from(groupedSkillsMap.entries()).map(([category, items], idx) => ({
    category,
    items,
    side: idx % 2 === 0 ? 'left' : 'right'
  }));

  const html = `<!DOCTYPE html>
<html lang="fr" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(fullName)}${headline ? ` — ${esc(headline)}` : ''}</title>
  <meta name="description" content="Organisatrice GDG Cloud Abidjan et Women Techmakers (WTM) Ambassador. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT.">
  <link rel="canonical" href="https://teya-ama.ivoire.pro/">
  ${photoUrl ? `<link rel="preload" as="image" href="${esc(photoUrl)}">` : ''}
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
        <a href="#construisons-ensemble" class="hover:text-white">Construisons ensemble</a>
        <a href="#contact" class="hover:text-white">Contact</a>
      </nav>
      <a href="#construisons-ensemble" class="relative z-10 mercury-pill-btn px-4 py-2 text-xs">Construisons</a>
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
          <a href="#construisons-ensemble" class="mercury-pill-btn px-7 py-3.5 text-sm">Construisons</a>
          ${cvUrl ? `<a href="${esc(cvUrl)}" target="_blank" rel="noopener" class="mirror-card px-6 py-3.5 !rounded-full text-sm font-medium hover:bg-white/10"><span class="relative z-10">Télécharger le CV (PDF)</span></a>` : ''}
        </div>
      </div>
      ${photoUrl ? `
      <div class="lg:col-span-5 flex justify-center relative">
        <div class="magnetic-drop-3d w-11 h-11 absolute top-2 left-4 z-20 pointer-events-none hidden sm:block"></div>
        <div class="magnetic-drop-3d w-7 h-7 absolute bottom-12 right-4 z-20 pointer-events-none hidden sm:block"></div>
        <div class="portrait-clean-mask">
          <img src="${esc(photoUrl)}" alt="${esc(fullName)}" fetchpriority="high" decoding="async" class="w-full h-full object-cover object-top" onerror="this.parentElement.style.display='none'">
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
                ${cover ? `<img src="${esc(cover)}" alt="${esc(p.title || p.name || '')}" loading="lazy" decoding="async" class="w-full h-56 object-cover rounded-xl border border-white/10" onerror="this.style.display='none'">` : ''}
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

    <!-- 4. COMPÉTENCES : ÉCHELLE CHRONOLOGIQUE-VERTICALE NEURONES / BILLES -->
    <section id="competences" class="relative mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-10">Compétences</h2>
      ${skillGroups.length ? `
      <div id="skills-neural-wrapper" class="relative py-6">
        <canvas id="skills-neural-canvas" class="absolute inset-0 w-full h-full pointer-events-none z-0"></canvas>
        <div class="relative z-10 space-y-10">
          ${skillGroups.map((grp) => {
            const isLeft = grp.side === 'left';
            return `
            <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div class="${isLeft ? 'md:col-span-5 md:col-start-1 md:text-right' : 'hidden md:block md:col-span-5'}">
                ${isLeft ? `
                <div class="mirror-card p-5 inline-block w-full text-left md:text-right">
                  <div class="relative z-10">
                    <p class="text-xs font-mono-tech uppercase tracking-wider mirror-chrome-text mb-3">${esc(grp.category)}</p>
                    <div class="flex flex-wrap gap-2 md:justify-end">
                      ${grp.items.map((sk) => `
                        <span class="px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-xs sm:text-sm text-white">
                          ${esc(sk.name)}${sk.level ? ` <span class="text-zinc-400 font-mono-tech text-[11px]">• ${esc(sk.level)}</span>` : ''}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                </div>` : ''}
              </div>

              <div class="hidden md:flex md:col-span-2 justify-center items-center">
                <span class="w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)] border border-zinc-300"></span>
              </div>

              <div class="${!isLeft ? 'md:col-span-5 md:col-start-8 md:text-left' : 'hidden md:block md:col-span-5'}">
                ${!isLeft ? `
                <div class="mirror-card p-5 inline-block w-full text-left">
                  <div class="relative z-10">
                    <p class="text-xs font-mono-tech uppercase tracking-wider mirror-chrome-text mb-3">${esc(grp.category)}</p>
                    <div class="flex flex-wrap gap-2">
                      ${grp.items.map((sk) => `
                        <span class="px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-xs sm:text-sm text-white">
                          ${esc(sk.name)}${sk.level ? ` <span class="text-zinc-400 font-mono-tech text-[11px]">• ${esc(sk.level)}</span>` : ''}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                </div>` : ''}
              </div>

              <!-- Mobile : même rendu lisible aligné -->
              <div class="md:hidden col-span-1">
                <div class="mirror-card p-5 text-left">
                  <div class="relative z-10">
                    <p class="text-xs font-mono-tech uppercase tracking-wider mirror-chrome-text mb-3">${esc(grp.category)}</p>
                    <div class="flex flex-wrap gap-2">
                      ${grp.items.map((sk) => `
                        <span class="px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-xs text-white">
                          ${esc(sk.name)}${sk.level ? ` <span class="text-zinc-400 font-mono-tech text-[11px]">• ${esc(sk.level)}</span>` : ''}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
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

    <!-- 6. CONSTRUIRE ENSEMBLE (SERVICES + RDV / AUTRE SERVICE + MAIL / WHATSAPP / TELEGRAM) -->
    <section id="construisons-ensemble" class="mb-24">
      <div class="mirror-card p-6 sm:p-8 space-y-6">
        <div class="relative z-10 space-y-2">
          <h2 class="font-display text-2xl sm:text-4xl font-bold">Construisons ensemble</h2>
          <p class="text-sm sm:text-base text-zinc-200 leading-relaxed">
            Le main and manus, ici l'idee c'est vous, les mains c'est moi votre (craftwoman)
          </p>
        </div>

        <div class="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${services.map((s) => {
            const priceStr = formatPrice(s);
            return `
            <article class="mirror-card p-5 flex flex-col justify-between !rounded-2xl">
              <div class="relative z-10">
                ${s.duration ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(s.duration)}</span>` : ''}
                <h3 class="font-display text-lg font-bold mt-1 mb-2">${esc(s.name)}</h3>
                <p class="text-sm text-zinc-300 clamp-3 mb-4">${esc(s.description || '')}</p>
              </div>
              <div class="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <span class="text-xs font-mono-tech font-bold mirror-chrome-text">${priceStr}</span>
                <button type="button" onclick="selectServiceForBooking(${JSON.stringify(s.name || '').replace(/"/g, '&quot;')})" class="mercury-pill-btn px-4 py-1.5 text-xs">
                  Prendre RDV
                </button>
              </div>
            </article>`;
          }).join('')}

          <article class="mirror-card p-5 flex flex-col justify-between !rounded-2xl border border-white/25">
            <div class="relative z-10">
              <span class="text-xs font-mono-tech text-zinc-400">Sur mesure</span>
              <h3 class="font-display text-lg font-bold mt-1 mb-2">Autre service</h3>
              <p class="text-sm text-zinc-300 mb-4">Proposez votre propre idée ou besoin spécifique avec tous les détails.</p>
            </div>
            <div class="relative z-10 pt-3 border-t border-white/10 flex justify-end">
              <button type="button" onclick="selectCustomService()" class="mercury-pill-btn px-4 py-1.5 text-xs">
                Demander ce service
              </button>
            </div>
          </article>
        </div>

        <div id="service-booking-box" class="relative z-10 pt-6 border-t border-white/15 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p id="selected-service-label" class="text-sm font-mono-tech mirror-chrome-text">
              Sélectionnez un service ou « Autre service »
            </p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input id="booking-client-name" type="text" placeholder="Votre nom" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
            <input id="booking-slot" type="text" placeholder="Date / créneau souhaité" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
          </div>
          <div id="custom-service-wrap" class="hidden">
            <input id="custom-service-title" type="text" placeholder="Titre de votre service demandé" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
          </div>
          <textarea id="booking-messages" rows="4" placeholder="Ajoutez tous vos messages et détails..." class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white"></textarea>

          <div class="flex flex-wrap gap-3 pt-1">
            <button type="button" onclick="dispatchBooking('mail')" class="mercury-pill-btn px-5 py-2.5 text-xs sm:text-sm">
              Envoyer par mail
            </button>
            <button type="button" onclick="dispatchBooking('whatsapp')" class="mercury-pill-btn px-5 py-2.5 text-xs sm:text-sm">
              Continuer sur WhatsApp
            </button>
            <button type="button" onclick="dispatchBooking('telegram')" class="mercury-pill-btn px-5 py-2.5 text-xs sm:text-sm">
              Continuer sur Telegram
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 7. BLOG / ARTICLES -->
    <section id="blog" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Articles &amp; Blog</h2>
      ${posts.length ? `
      <div id="blog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        ${posts.map((post, idx) => {
          const img = post.featured_image_thumb || post.featured_image || '';
          return `
          <article id="blog-card-${idx}" onclick="expandBlogCard(${idx})" class="blog-mirror-card mirror-card p-6 flex flex-col justify-between cursor-pointer">
            <div class="relative z-10">
              <h3 class="font-display text-lg font-bold mb-2">${esc(post.title || '')}</h3>
              <p class="blog-excerpt text-sm text-zinc-300 leading-relaxed clamp-3">${esc(post.excerpt || '')}</p>
            </div>
            <div class="blog-full-content hidden relative z-10 mt-4 pt-4 border-t border-white/15 space-y-3 cursor-default" onclick="event.stopPropagation()">
              ${img ? `<img src="${esc(img)}" alt="${esc(post.title || '')}" loading="lazy" decoding="async" class="w-full h-44 object-cover rounded-xl border border-white/10" onerror="this.style.display='none'">` : ''}
              <p class="text-sm text-zinc-200 leading-relaxed">${esc(post.excerpt || '')}</p>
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

    <!-- 8. CONTACT & RÉSEAUX SOCIAUX -->
    <section id="contact" class="mirror-card p-8 max-w-2xl mx-auto mb-20">
      <div class="relative z-10">
        <h2 class="font-display text-2xl font-bold mb-2">Démarrer un projet</h2>
        <p class="text-sm text-zinc-400 mb-4">
          Votre demande arrive directement dans mon espace professionnel Ivoire.pro${whatsappLink ? ` ou via <a href="${esc(whatsappLink)}" target="_blank" rel="noopener" class="text-white underline">WhatsApp</a>` : ''}.
        </p>
        <div class="flex flex-wrap gap-4 text-xs text-zinc-300 mb-6">
          ${email ? `<span>Email : <a href="mailto:${esc(email)}" class="underline text-white">${esc(email)}</a></span>` : ''}
          ${phone ? `<span>Tél : <a href="tel:${esc(phone)}" class="underline text-white">${esc(phone)}</a></span>` : ''}
          ${Object.entries(socials).filter(([, u]) => Boolean(u)).map(([net, u]) => `
            <a href="${esc(String(u).trim())}" target="_blank" rel="noopener" class="underline text-white capitalize">${esc(net)}</a>
          `).join('')}
        </div>
        <form id="ivoire-contact-form" class="space-y-4">
          <input type="text" name="name" placeholder="Votre nom complet *" required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
          <input type="tel" name="phone" placeholder="Votre numéro WhatsApp / Téléphone *" required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
          <input type="email" name="email" placeholder="Votre email (optionnel)" class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white">
          <textarea name="message" rows="4" placeholder="Décrivez votre besoin *" required class="w-full px-4 py-3 rounded-xl bg-black/80 border border-white/15 text-sm text-white"></textarea>
          <button type="submit" class="mercury-pill-btn w-full py-3.5 text-sm">Envoyer la demande</button>
          <p id="form-feedback" class="text-xs text-center text-zinc-300 hidden"></p>
        </form>
      </div>
    </section>

    <!-- 9. FOOTER -->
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
          <a href="#construisons-ensemble" class="hover:text-white">Construisons ensemble</a>
          <a href="#blog" class="hover:text-white">Blog</a>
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

  <!-- WIDGET WHATSAPP FLOTTANT -->
  ${whatsappLink ? `
  <a href="${esc(whatsappLink)}" target="_blank" rel="noopener" aria-label="Contacter sur WhatsApp" class="fixed bottom-6 right-6 z-50 animate-bounce mercury-pill-btn px-5 py-3.5 text-xs shadow-2xl flex items-center gap-2">
    <span>WhatsApp</span>
  </a>` : ''}

  <script>
    const CONTACT_EMAIL = ${JSON.stringify(email || '')};
    const CONTACT_WHATSAPP = ${JSON.stringify(whatsappLink || '')};
    const TELEGRAM_BOT_URL = ${JSON.stringify(TELEGRAM_BOT_URL)};

    const isMobileDevice = window.matchMedia('(max-width: 767px)').matches;
    let isPageVisible = !document.hidden;
    document.addEventListener('visibilitychange', () => {
      isPageVisible = !document.hidden;
    });

    const rootEl = document.documentElement;
    const allMirrorCards = document.querySelectorAll('.mirror-card');
    let targetSweep = 48;
    let currentSweep = 48;
    let lastMoveTime = Date.now();

    if (!isMobileDevice) {
      window.addEventListener('pointermove', (e) => {
        lastMoveTime = Date.now();
        targetSweep = (e.clientX / Math.max(1, window.innerWidth)) * 100;
        allMirrorCards.forEach(card => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--card-x', \`\${e.clientX - rect.left}px\`);
          card.style.setProperty('--card-y', \`\${e.clientY - rect.top}px\`);
        });
      }, { passive: true });
    }

    function animateChromeSweep() {
      if (isPageVisible) {
        if (Date.now() - lastMoveTime > 2400) {
          targetSweep = 50 + Math.sin(Date.now() * 0.0012) * 26;
        }
        currentSweep += (targetSweep - currentSweep) * 0.1;
        const angle = Math.round(112 + (currentSweep - 50) * 0.9);
        rootEl.style.setProperty('--sweep-pos', \`\${Math.round(currentSweep)}%\`);
        rootEl.style.setProperty('--light-angle', \`\${angle}deg\`);
      }
      requestAnimationFrame(animateChromeSweep);
    }
    requestAnimationFrame(animateChromeSweep);

    // Arbre binaire (0 & 1) sur les projets
    const treeCanvas = document.getElementById('binary-tree-canvas');
    const treeCtx = treeCanvas ? treeCanvas.getContext('2d') : null;
    const treeWrapper = document.getElementById('binary-tree-wrapper');

    function resizeTreeCanvas() {
      if (!treeWrapper || !treeCanvas || !treeCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);
      const rect = treeWrapper.getBoundingClientRect();
      treeCanvas.width = Math.max(1, rect.width) * dpr;
      treeCanvas.height = Math.max(1, rect.height) * dpr;
      treeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resizeTreeCanvas, { passive: true });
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
      if (isPageVisible && treeWrapper && treeCanvas && treeCtx) {
        const w = treeWrapper.clientWidth;
        const h = treeWrapper.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);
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
        for (let y = topY; y <= collarY; y += (isMobile ? 22 : 17)) {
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
      }
      requestAnimationFrame(renderBinaryTree);
    }
    requestAnimationFrame(renderBinaryTree);

    // Échelle chronologique-verticale façon neurones / billes (sans chiffres binaires)
    const neuralCanvas = document.getElementById('skills-neural-canvas');
    const neuralCtx = neuralCanvas ? neuralCanvas.getContext('2d') : null;
    const neuralWrapper = document.getElementById('skills-neural-wrapper');

    function resizeNeuralCanvas() {
      if (!neuralWrapper || !neuralCanvas || !neuralCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);
      const rect = neuralWrapper.getBoundingClientRect();
      neuralCanvas.width = Math.max(1, rect.width) * dpr;
      neuralCanvas.height = Math.max(1, rect.height) * dpr;
      neuralCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resizeNeuralCanvas, { passive: true });
    resizeNeuralCanvas();

    function renderSkillsNeural(timeMs) {
      if (isPageVisible && neuralWrapper && neuralCanvas && neuralCtx) {
        const w = neuralWrapper.clientWidth;
        const h = neuralWrapper.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);
        if (neuralCanvas.height !== Math.round(h * dpr) || neuralCanvas.width !== Math.round(w * dpr)) {
          resizeNeuralCanvas();
        }
        neuralCtx.clearRect(0, 0, w, h);
        const t = timeMs * 0.0014;
        const centerX = w * 0.5;
        const stepY = isMobileDevice ? 22 : 16;

        for (let y = 12; y <= h - 12; y += stepY) {
          const phase = y * 0.032 - t;
          const waveX = Math.sin(phase) * (isMobileDevice ? 8 : 16);
          const waveX2 = -Math.sin(phase) * (isMobileDevice ? 8 : 16);
          const r = 2.6 + Math.cos(phase) * 0.9;

          neuralCtx.save();
          neuralCtx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
          neuralCtx.lineWidth = 1;
          neuralCtx.beginPath();
          neuralCtx.moveTo(centerX + waveX, y);
          neuralCtx.lineTo(centerX + waveX2, y);
          neuralCtx.stroke();

          neuralCtx.fillStyle = '#FFFFFF';
          neuralCtx.beginPath();
          neuralCtx.arc(centerX + waveX, y, Math.max(1.5, r), 0, Math.PI * 2);
          neuralCtx.fill();

          neuralCtx.fillStyle = '#94A3B8';
          neuralCtx.beginPath();
          neuralCtx.arc(centerX + waveX2, y, Math.max(1.5, r), 0, Math.PI * 2);
          neuralCtx.fill();
          neuralCtx.restore();
        }
      }
      requestAnimationFrame(renderSkillsNeural);
    }
    requestAnimationFrame(renderSkillsNeural);

    // Poussière argentée au clic sur Réduire
    const dustCanvas = document.getElementById('dust-dissipation-canvas');
    const dustCtx = dustCanvas ? dustCanvas.getContext('2d') : null;
    let dustParticles = [];

    function resizeDustCanvas() {
      if (!dustCanvas || !dustCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);
      dustCanvas.width = window.innerWidth * dpr;
      dustCanvas.height = window.innerHeight * dpr;
      dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resizeDustCanvas, { passive: true });
    resizeDustCanvas();

    function emitSilverDust(element) {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const count = isMobileDevice ? 70 : 150;
      for (let i = 0; i < count; i++) {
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
      if (isPageVisible && dustCtx && dustParticles.length > 0) {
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
      } else if (dustCtx && dustParticles.length === 0) {
        dustCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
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

    // Construisons ensemble : RDV ou Autre service -> Mail / WhatsApp / Telegram
    let bookingMode = 'rdv';
    let selectedServiceName = '';

    function selectServiceForBooking(serviceName) {
      bookingMode = 'rdv';
      selectedServiceName = serviceName || '';
      const wrap = document.getElementById('custom-service-wrap');
      const label = document.getElementById('selected-service-label');
      if (wrap) wrap.classList.add('hidden');
      if (label) label.textContent = \`RDV — \${selectedServiceName}\`;
      document.getElementById('service-booking-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function selectCustomService() {
      bookingMode = 'custom';
      selectedServiceName = 'Autre service';
      const wrap = document.getElementById('custom-service-wrap');
      const label = document.getElementById('selected-service-label');
      if (wrap) wrap.classList.remove('hidden');
      if (label) label.textContent = 'Autre service — Demande personnalisée';
      document.getElementById('service-booking-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function buildBookingSummary() {
      const clientName = document.getElementById('booking-client-name')?.value?.trim() || '';
      const slot = document.getElementById('booking-slot')?.value?.trim() || '';
      const customTitle = document.getElementById('custom-service-title')?.value?.trim() || '';
      const msgs = document.getElementById('booking-messages')?.value?.trim() || '';
      const serviceLabel = bookingMode === 'custom' ? (customTitle || 'Autre service') : (selectedServiceName || 'Service');
      return [
        \`Service : \${serviceLabel}\`,
        clientName ? \`Nom : \${clientName}\` : '',
        slot ? \`Créneau : \${slot}\` : '',
        msgs ? \`Détails : \${msgs}\` : ''
      ].filter(Boolean).join('\\n');
    }

    function dispatchBooking(channel) {
      const summary = buildBookingSummary();
      const encoded = encodeURIComponent(summary);
      if (channel === 'mail') {
        const subject = encodeURIComponent('Construisons ensemble');
        window.location.href = \`mailto:\${CONTACT_EMAIL}?subject=\${subject}&body=\${encoded}\`;
        return;
      }
      if (channel === 'whatsapp') {
        const baseWa = CONTACT_WHATSAPP || 'https://wa.me/';
        const sep = baseWa.includes('?') ? '&' : '?';
        window.open(\`\${baseWa}\${sep}text=\${encoded}\`, '_blank', 'noopener');
        return;
      }
      if (channel === 'telegram') {
        window.open(\`\${TELEGRAM_BOT_URL}?text=\${encoded}\`, '_blank', 'noopener');
      }
    }

    navigator.sendBeacon(
      'https://ivoire.pro/api/v1/site/events?pk=ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL',
      new Blob([JSON.stringify({ type: 'view' })], { type: 'application/json' })
    );

    document.getElementById('ivoire-contact-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fb = document.getElementById('form-feedback');
      fb.classList.remove('hidden');
      fb.textContent = 'Envoi en cours...';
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
          message: fd.get('message')
        })
      });
      if (res.ok) {
        fb.textContent = 'Message envoyé avec succès !';
        e.target.reset();
      } else {
        fb.textContent = 'Erreur lors de l’envoi. Cliquez sur WhatsApp pour un contact direct.';
      }
    });
  </script>
</body>
</html>`;

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(html);
}