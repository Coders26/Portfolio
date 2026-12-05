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
  const pageUrl = contact.page_url || 'https://teya-ama.ivoire.pro';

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

  // 2. Génération du HTML Obsidian Mirror complet (300+ mots garantis côté serveur)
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
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background-color: #020203;
      color: #FFFFFF;
      background-image:
        radial-gradient(ellipse 85% 45% at 50% -6%, rgba(255, 255, 255, 0.08) 0%, transparent 72%),
        radial-gradient(circle at 84% 20%, rgba(226, 232, 240, 0.07) 0%, transparent 48%);
    }
    .font-display {
      font-family: 'Playfair Display', Georgia, 'Times New Roman', serif;
      letter-spacing: -0.015em;
    }
    .font-mono-tech {
      font-family: 'JetBrains Mono', monospace;
    }
    .mirror-chrome-text {
      background: linear-gradient(125deg, #FFFFFF 0%, #E2E8F0 30%, #94A3B8 55%, #FFFFFF 80%);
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
  </style>
</head>
<body class="antialiased selection:bg-white/25 selection:text-white">
  <div class="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-28">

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
              <p class="text-sm text-zinc-300 mb-6">${esc(s.description || '')}</p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <span class="font-bold mirror-chrome-text">${priceStr}</span>
              ${cta ? `<a href="${esc(cta)}" target="_blank" rel="noopener" class="text-xs underline text-white">Réserver →</a>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>` : `<p class="text-sm text-zinc-400">Aucun service publié pour le moment sur Ivoire.pro.</p>`}
    </section>

    <!-- 4. GRILLE DE PROJETS / PORTFOLIO -->
    <section id="projets" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Projets &amp; Réalisations</h2>
      ${projects.length ? `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${projects.map((p, i) => {
          const cover = p.cover_url || p.image_url || '';
          const techs = Array.isArray(p.technologies) ? p.technologies.join(' • ') : (p.technologies || '');
          const link = p.url || p.live_url || '';
          return `
          <article class="mirror-card p-6 sm:p-7 flex flex-col justify-between hover:scale-[1.02]">
            <div>
              <div class="flex justify-between items-center mb-3">
                <span class="text-xs font-mono-tech px-3 py-1 rounded-full bg-white/10">0${i + 1}</span>
                ${techs ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(techs)}</span>` : ''}
              </div>
              ${cover ? `<img src="${esc(cover)}" alt="${esc(p.title || p.name || '')}" class="w-full h-44 object-cover rounded-xl mb-4 border border-white/10">` : ''}
              <h3 class="font-display text-xl font-bold mb-2">${esc(p.title || p.name || '')}</h3>
              <p class="text-sm text-zinc-300 leading-relaxed">${esc(p.description || '')}</p>
            </div>
            ${link ? `
            <div class="pt-4 mt-5 border-t border-white/10 flex justify-end">
              <a href="${esc(link)}" target="_blank" rel="noopener" class="text-xs underline text-white">Découvrir →</a>
            </div>` : ''}
          </article>`;
        }).join('')}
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
            <p class="text-sm text-zinc-300 leading-relaxed">${esc(exp.description || '')}</p>
          </article>
        `).join('')}
        ${educations.map(ed => {
          const period = ed.period || [ed.start_year, ed.end_year].filter(Boolean).join(' — ');
          return `
          <article class="mirror-card p-6">
            ${period ? `<span class="text-xs font-mono-tech text-zinc-400">${esc(period)}</span>` : ''}
            <h3 class="font-display text-xl font-bold mt-1">${esc(ed.degree || ed.title || '')}</h3>
            ${(ed.school || ed.institution) ? `<p class="text-xs font-mono-tech text-zinc-400 mt-0.5 mb-3">${esc(ed.school || ed.institution)}</p>` : ''}
            <p class="text-sm text-zinc-300 leading-relaxed">${esc(ed.description || '')}</p>
          </article>`;
        }).join('')}
      </div>
    </section>

    <!-- 7. BLOG / ARTICLES -->
    <section id="blog" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Articles &amp; Blog</h2>
      ${posts.length ? `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        ${posts.map(post => {
          const img = post.featured_image_thumb || post.featured_image || '';
          return `
          <article class="mirror-card p-6 flex flex-col justify-between">
            <div>
              ${img ? `<img src="${esc(img)}" alt="${esc(post.featured_image_alt || post.title || '')}" class="w-full h-36 object-cover rounded-xl mb-4 border border-white/10">` : ''}
              <h3 class="font-display text-lg font-bold mb-2">${esc(post.title || '')}</h3>
              <p class="text-sm text-zinc-300 leading-relaxed">${esc(post.excerpt || '')}</p>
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

  <!-- SCRIPT VIVANT : ENVOI FORMULAIRE + BEACON AUDIENCE IVOIRE.PRO -->
  <script>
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