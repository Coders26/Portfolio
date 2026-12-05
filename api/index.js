export default async function handler(req, res) {
  const BASE = 'https://ivoire.pro/api/v1/site';
  const PK = 'ivp_pk_wdV4tlrramIjMhdjKppA468swPVgn4x23shvW7pL';
  const headers = { Authorization: `Bearer ${PK}` };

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

  const skills = Array.isArray(skillsData)
    ? skillsData
    : (Array.isArray(profileData?.skills) ? profileData.skills : []);

  const experiences = Array.isArray(expData) ? expData : [];
  const educations = Array.isArray(eduData) ? eduData : [];

  const posts = Array.isArray(postsData?.data || postsData)
    ? (postsData?.data || postsData)
    : [];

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
    .mirror-card {
      background: linear-gradient(155deg, #121318 0%, #060608 55%, #020203 100%);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 20px 40px -15px rgba(0, 0, 0, 0.9);
      border-radius: 1.5rem;
      transition: transform 0.25s ease, border-color 0.25s ease;
    }
    .mirror-card:hover {
      transform: translateY(-2px);
      border-color: rgba(255, 255, 255, 0.3);
    }
    .mercury-pill-btn {
      background: linear-gradient(125deg, #FFFFFF 0%, #E2E8F0 50%, #94A3B8 100%);
      color: #020203;
      font-weight: 700;
      border-radius: 9999px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .mercury-pill-btn:hover {
      transform: scale(1.03);
      box-shadow: 0 10px 26px -4px rgba(255, 255, 255, 0.35);
    }
    .portrait-clean-mask {
      -webkit-mask-image: radial-gradient(ellipse 70% 68% at 50% 45%, #000 50%, transparent 96%);
      mask-image: radial-gradient(ellipse 70% 68% at 50% 45%, #000 50%, transparent 96%);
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
  <div class="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-28">

    <!-- 1. STICKY HEADER -->
    <header class="sticky top-4 z-40 flex items-center justify-between px-6 py-3 mb-14 rounded-full mirror-card backdrop-blur-xl bg-black/85">
      <a href="#hero" class="flex items-center gap-3">
        <span class="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center font-display font-bold text-xs mirror-chrome-text">ΦBE</span>
        <span class="font-display font-bold text-sm sm:text-base">${esc(fullName)}</span>
      </a>
      <nav class="hidden md:flex items-center gap-6 text-xs text-zinc-300">
        <a href="#services" class="hover:text-white">Services &amp; Tarifs</a>
        <a href="#projets" class="hover:text-white">Projets</a>
        <a href="#competences" class="hover:text-white">Compétences</a>
        <a href="#parcours" class="hover:text-white">Parcours</a>
        <a href="#blog" class="hover:text-white">Blog</a>
        <a href="#contact" class="hover:text-white">Contact</a>
      </nav>
      ${whatsappLink ? `<a href="${esc(whatsappLink)}" target="_blank" rel="noopener" class="mercury-pill-btn px-4 py-2 text-xs">WhatsApp</a>` : ''}
    </header>

    <!-- 2. HERO SECTION -->
    <section id="hero" class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-24">
      <div class="lg:col-span-7 space-y-6">
        ${profile.is_verified || locationLabel ? `
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-mono-tech text-zinc-300">
          <span class="w-2 h-2 rounded-full bg-white"></span>
          <span>${profile.is_verified ? 'PROFIL VÉRIFIÉ • ' : ''}${esc(locationLabel)}</span>
        </div>` : ''}
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06]">${esc(fullName)}</h1>
        ${headline ? `<p class="font-display italic text-xl sm:text-3xl font-bold mirror-chrome-text">${esc(headline)}</p>` : ''}
        <div class="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">${bioHtml}</div>
        <div class="flex flex-wrap gap-4 pt-2">
          ${whatsappLink ? `<a href="${esc(whatsappLink)}" target="_blank" rel="noopener" class="mercury-pill-btn px-7 py-3.5 text-sm">Discuter sur WhatsApp</a>` : ''}
          ${cvUrl ? `<a href="${esc(cvUrl)}" target="_blank" rel="noopener" class="mirror-card px-6 py-3.5 !rounded-full text-sm font-medium hover:bg-white/10">Télécharger le CV (PDF)</a>` : ''}
        </div>
      </div>
      ${photoUrl ? `
      <div class="lg:col-span-5 flex justify-center">
        <div class="portrait-clean-mask w-80 h-96 sm:w-96 sm:h-[440px]">
          <img src="${esc(photoUrl)}" alt="${esc(fullName)}" class="w-full h-full object-cover object-top">
        </div>
      </div>` : ''}
    </section>

    <!-- 3. GRILLE DE SERVICES / TARIFS -->
    <section id="services" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Services &amp; Tarifs</h2>
      ${services.length ? `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${services.map(s => {
          const priceStr = formatPrice(s);
          const cta = s.cta_url || whatsappLink;
          return `
          <article class="mirror-card p-6 flex flex-col justify-between hover:scale-[1.02]">
            <div>
              ${s.duration ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(s.duration)}</span>` : ''}
              <h3 class="font-display text-xl font-bold mt-1 mb-3">${esc(s.name)}</h3>
              <p class="text-sm text-zinc-300 clamp-3 mb-6">${esc(s.description || '')}</p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <span class="font-bold mirror-chrome-text">${priceStr}</span>
              ${cta ? `<a href="${esc(cta)}" target="_blank" rel="noopener" class="text-xs underline text-white">Réserver →</a>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucun service publié pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 4. GRILLE DE PROJETS / PORTFOLIO + ARBRE BINAIRE (0 & 1) -->
    <section id="projets" class="relative mb-24">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <p class="text-xs uppercase tracking-widest font-semibold mb-1 mirror-chrome-text font-mono-tech">
            Arbre de Croissance Tech • Flux Binaires 0 &amp; 1
          </p>
          <h2 class="font-display text-2xl sm:text-4xl font-bold">Projets &amp; Réalisations</h2>
        </div>
        <p class="text-xs sm:text-sm text-zinc-400">
          Clique sur une carte pour développer les détails ; clique sur ← Réduire pour refermer avec poussière argentée.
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
              <div>
                <div class="flex justify-between items-center mb-3">
                  <span class="text-xs font-mono-tech px-3 py-1 rounded-full bg-white/10">0${i + 1}</span>
                  ${techs ? `<span class="text-xs font-mono-tech text-zinc-400 truncate max-w-[65%]">${esc(techs)}</span>` : ''}
                </div>
                <h3 class="font-display text-xl font-bold mb-2">${esc(p.title || p.name || '')}</h3>
                <p class="project-summary text-sm text-zinc-300 leading-relaxed clamp-3">${esc(p.description || '')}</p>
              </div>
              <div class="project-expanded-content hidden mt-5 pt-4 border-t border-white/15 space-y-4 cursor-default" onclick="event.stopPropagation()">
                ${cover ? `<img src="${esc(cover)}" alt="${esc(p.title || p.name || '')}" class="w-full h-56 object-cover rounded-xl border border-white/10">` : ''}
                <p class="text-sm text-zinc-200 leading-relaxed">${esc(p.description || '')}</p>
                <div class="flex items-center justify-between gap-3 pt-1">
                  ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" class="text-xs underline text-white">Découvrir le projet →</a>` : '<span></span>'}
                  <button type="button" onclick="collapseProjectCard(event, ${i})" class="mercury-pill-btn px-4 py-1.5 text-xs">← Réduire</button>
                </div>
              </div>
              <div class="project-footer pt-4 mt-5 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                <span>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="underline text-white">Lien →</a>` : 'Aperçu'}</span>
                <span class="mirror-chrome-text font-semibold">Développer →</span>
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>` : `<p class="text-sm text-zinc-400">Aucune réalisation publiée pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 5. COMPÉTENCES -->
    <section id="competences" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Compétences</h2>
      ${skills.length ? `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${skills.map(sk => {
          const skName = typeof sk === 'string' ? sk : (sk.name || '');
          const skLevel = typeof sk === 'object' && sk.level ? sk.level : '';
          return `
          <div class="mirror-card p-5 flex items-center justify-between">
            <span class="font-medium text-sm text-white">${esc(skName)}</span>
            ${skLevel ? `<span class="text-xs font-mono-tech mirror-chrome-text">${esc(skLevel)}</span>` : ''}
          </div>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucune compétence renseignée sur Ivoire.pro.</p>`}
    </section>

    <!-- 6. PARCOURS EXPÉRIENCES & FORMATIONS -->
    <section id="parcours" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Parcours : Expériences &amp; Formations</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${experiences.map(exp => `
          <article class="mirror-card p-6">
            ${exp.period ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(exp.period)}</span>` : ''}
            <h3 class="font-display text-xl font-bold mt-1">${esc(exp.job_title || exp.title || '')}</h3>
            ${exp.company ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5 mb-3">${esc(exp.company)}</p>` : ''}
            <p class="text-sm text-zinc-300 leading-relaxed clamp-3">${esc(exp.description || '')}</p>
          </article>
        `).join('')}
        ${educations.map(ed => {
          const period = ed.period || [ed.start_year, ed.end_year].filter(Boolean).join(' — ');
          return `
          <article class="mirror-card p-6">
            ${period ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(period)}</span>` : ''}
            <h3 class="font-display text-xl font-bold mt-1">${esc(ed.degree || ed.title || '')}</h3>
            ${(ed.school || ed.institution) ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5 mb-3">${esc(ed.school || ed.institution)}</p>` : ''}
            <p class="text-sm text-zinc-300 leading-relaxed clamp-3">${esc(ed.description || '')}</p>
          </article>`;
        }).join('')}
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
            <div>
              <h3 class="font-display text-lg font-bold mb-2">${esc(post.title || '')}</h3>
              <p class="blog-excerpt text-sm text-zinc-300 leading-relaxed clamp-3">${esc(post.excerpt || '')}</p>
            </div>
            <div class="blog-full-content hidden mt-4 pt-4 border-t border-white/15 space-y-3 cursor-default" onclick="event.stopPropagation()">
              ${img ? `<img src="${esc(img)}" alt="${esc(post.featured_image_alt || post.title || '')}" class="w-full h-44 object-cover rounded-xl border border-white/10">` : ''}
              <p class="text-sm text-zinc-200 leading-relaxed">${esc(post.excerpt || '')}</p>
              <div class="flex justify-end">
                <button type="button" onclick="collapseBlogCard(event, ${idx})" class="mercury-pill-btn px-4 py-1.5 text-xs">← Réduire</button>
              </div>
            </div>
            <div class="blog-footer pt-4 mt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
              <span>Article</span>
              <span class="mirror-chrome-text font-semibold">Lire →</span>
            </div>
          </article>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucun article publié pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 8. CONTACT & RÉSEAUX SOCIAUX -->
    <section id="contact" class="mirror-card p-8 max-w-2xl mx-auto">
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
    </section>
  </div>

  <!-- WIDGET WHATSAPP FLOTTANT -->
  ${whatsappLink ? `
  <a href="${esc(whatsappLink)}" target="_blank" rel="noopener" aria-label="Contacter sur WhatsApp" class="fixed bottom-6 right-6 z-50 animate-bounce mercury-pill-btn px-5 py-3.5 text-xs shadow-2xl flex items-center gap-2">
    <span>WhatsApp</span>
  </a>` : ''}

  <!-- SCRIPT VIVANT : ARBRE BINAIRE (0 & 1) + POUSSIÈRE ARGENTÉE + FORMULAIRE + BEACON -->
  <script>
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