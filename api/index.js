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
  const [profileData, servicesData, projectsData, skillsData, expData, postsData] = await Promise.all([
    fetchEndpoint('/profile'),
    fetchEndpoint('/services'),
    fetchEndpoint('/projects'),
    fetchEndpoint('/skills'),
    fetchEndpoint('/experiences'),
    fetchEndpoint('/posts?per_page=3')
  ]);

  const profile = profileData?.profile || {
    full_name: "Teya Ama Phoebé",
    headline: "Développeuse Fullstack • IoT & Edge AI",
    bio: "<p>Organisatrice <strong>GDG Cloud Abidjan</strong> et <strong>Women Techmakers (WTM) Ambassador</strong>. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT et des programmes techniques à fort impact.</p>",
    photo_url: "https://ivoire.pro/storage/163/01M8XG81EB8QCAS3G3FA5TZ2ZB.jpg",
    cv_url: "https://ivoire.pro/storage/164/01M8XG81V0S8MSQWCK8QAW9E1Q.pdf",
    location: { city: "Abidjan" }
  };

  const contact = profileData?.contact || {
    email: "amaphoebeteya2@gmail.com",
    whatsapp_link: "https://wa.me/2250586382631",
    socials: { linkedin: "https://www.linkedin.com/in/teya-a-952280206" }
  };

  const services = Array.isArray(servicesData) && servicesData.length ? servicesData : [
    { name: "Développement de Site web", description: "Architecture moderne, SEO IA et haute performance.", price: 500000, currency: "FCFA", unit: "à partir de" }
  ];

  const projects = Array.isArray(projectsData) ? projectsData : [];
  const skills = Array.isArray(skillsData) ? skillsData : [];
  const experiences = Array.isArray(expData) ? expData : [];
  const posts = Array.isArray(postsData?.data || postsData) ? (postsData?.data || postsData) : [];

  // 2. Génération du HTML Obsidian Mirror complet (300+ mots garantis)
  const html = `<!DOCTYPE html>
<html lang="fr" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${profile.full_name} — ${profile.headline}</title>
  <meta name="description" content="Organisatrice GDG Cloud Abidjan et Women Techmakers (WTM) Ambassador. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT.">
  <link rel="canonical" href="https://teya-ama.ivoire.pro/">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "${profile.full_name}",
    "jobTitle": "${profile.headline}",
    "description": "Organisatrice GDG Cloud Abidjan et Women Techmakers (WTM) Ambassador. Je conçois des architectures logicielles robustes, des systèmes embarqués Edge AI & IoT et des programmes techniques à fort impact.",
    "inLanguage": "fr",
    "url": "https://teya-ama.ivoire.pro",
    "image": "${profile.photo_url}"
  }
  </script>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Syne:wght@700;800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #020203; color: #FFFFFF; }
    .font-display { font-family: 'Syne', sans-serif; }
    .mirror-chrome-text {
      background: linear-gradient(125deg, #FFFFFF 0%, #E2E8F0 30%, #94A3B8 55%, #FFFFFF 80%);
      -webkit-background-clip: text; background-clip: text; color: transparent;
    }
    .mirror-card {
      background: linear-gradient(155deg, #121318 0%, #060608 55%, #020203 100%);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 20px 40px -15px rgba(0,0,0,0.9);
      border-radius: 1.5rem;
    }
    .mercury-pill-btn {
      background: linear-gradient(125deg, #FFFFFF 0%, #E2E8F0 50%, #94A3B8 100%);
      color: #020203; font-weight: 700; border-radius: 9999px;
    }
    .portrait-clean-mask {
      -webkit-mask-image: radial-gradient(ellipse 70% 68% at 50% 45%, #000 50%, transparent 96%);
      mask-image: radial-gradient(ellipse 70% 68% at 50% 45%, #000 50%, transparent 96%);
    }
  </style>
</head>
<body class="antialiased">
  <div class="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-24">
    <!-- HEADER -->
    <header class="sticky top-4 z-40 flex items-center justify-between px-6 py-3 mb-14 rounded-full mirror-card backdrop-blur-xl">
      <a href="#hero" class="flex items-center gap-3">
        <span class="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center font-display font-bold text-xs mirror-chrome-text">ΦBE</span>
        <span class="font-display font-bold text-sm sm:text-base">${profile.full_name}</span>
      </a>
      <nav class="hidden md:flex items-center gap-6 text-xs text-zinc-300">
        <a href="#services" class="hover:text-white">Services & Tarifs</a>
        <a href="#projets" class="hover:text-white">Réalisations</a>
        <a href="#parcours" class="hover:text-white">Parcours</a>
        <a href="#contact" class="hover:text-white">Contact</a>
      </nav>
      <a href="${contact.whatsapp_link}" target="_blank" class="mercury-pill-btn px-4 py-2 text-xs">WhatsApp</a>
    </header>

    <!-- HERO -->
    <section id="hero" class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-24">
      <div class="lg:col-span-7 space-y-6">
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-mono text-zinc-300">
          <span class="w-2 h-2 rounded-full bg-white"></span>
          <span>ΦBE • ${profile.location?.city || 'Abidjan'}, Côte d'Ivoire</span>
        </div>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold tracking-tight">${profile.full_name}</h1>
        <p class="font-display text-xl sm:text-2xl font-bold mirror-chrome-text">${profile.headline}</p>
        <div class="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">${profile.bio}</div>
        <div class="flex flex-wrap gap-4 pt-2">
          <a href="${contact.whatsapp_link}" target="_blank" class="mercury-pill-btn px-7 py-3.5 text-sm">Discuter sur WhatsApp</a>
          ${profile.cv_url ? `<a href="${profile.cv_url}" target="_blank" class="mirror-card px-6 py-3.5 !rounded-full text-sm font-medium hover:bg-white/10">Télécharger le CV (PDF)</a>` : ''}
        </div>
      </div>
      <div class="lg:col-span-5 flex justify-center">
        <div class="portrait-clean-mask w-80 h-96 sm:w-96 sm:h-[440px]">
          <img src="${profile.photo_url}" alt="${profile.full_name}" class="w-full h-full object-cover object-top">
        </div>
      </div>
    </section>

    <!-- SERVICES & TARIFS -->
    <section id="services" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Services & Tarifs</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${services.map(s => `
          <article class="mirror-card p-6 flex flex-col justify-between">
            <div>
              <span class="text-xs font-mono text-zinc-400">${s.unit || 'Prestation'}</span>
              <h3 class="font-display text-xl font-bold mt-1 mb-3">${s.name}</h3>
              <p class="text-sm text-zinc-300 mb-6">${s.description || ''}</p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between">
              <span class="font-bold mirror-chrome-text">${s.price ? `${Number(s.price).toLocaleString('fr-FR')} ${s.currency || 'FCFA'}` : 'Sur devis'}</span>
              <a href="${contact.whatsapp_link}" target="_blank" class="text-xs underline text-white">Réserver →</a>
            </div>
          </article>
        `).join('')}
      </div>
    </section>

    <!-- PROJETS & RÉALISATIONS -->
    <section id="projets" class="mb-24">
      <h2 class="font-display text-2xl sm:text-4xl font-bold mb-8">Projets & Architectures</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${(projects.length ? projects : [
          { title: "DomoSo Agri-Watch", description: "Système Edge-to-Cloud Offline-First de surveillance sanitaire du bétail sur Raspberry Pi avec vision par ordinateur YOLOv11n et télémétrie LoRaWAN." },
          { title: "Système de Gestion de Parc Informatique — Mairie de Cocody", description: "Application centralisée d'inventaire, d'affectation, de traçabilité et de maintenance des équipements informatiques municipaux." },
          { title: "Smart NFC Nail Extensions & ESP32 DIY", description: "Intégration de puces NFC flexibles sous gel magnétique et conception de prototypes électroniques ESP32 avec capteurs." },
          { title: "Plateforme & Architecture Backend Scalable", description: "Conception d'APIs, services backend et architectures cloud fiables pour applications web, mobiles et programmes multi-pays." }
        ]).map((p, i) => `
          <article class="mirror-card p-6 sm:p-7">
            <div class="flex justify-between items-center mb-3">
              <span class="text-xs font-mono px-3 py-1 rounded-full bg-white/10">0${i + 1}</span>
            </div>
            <h3 class="font-display text-xl font-bold mb-2">${p.title || p.name}</h3>
            <p class="text-sm text-zinc-300 leading-relaxed">${p.description || ''}</p>
          </article>
        `).join('')}
      </div>
    </section>

    <!-- FORMULAIRE DE CONTACT CONNECTÉ À IVOIRE.PRO -->
    <section id="contact" class="mirror-card p-8 max-w-2xl mx-auto">
      <h2 class="font-display text-2xl font-bold mb-2">Démarrer un projet</h2>
      <p class="text-sm text-zinc-400 mb-6">Votre demande arrive directement dans mon espace professionnel Ivoire.pro ou via <a href="${contact.whatsapp_link}" class="text-white underline">WhatsApp</a>.</p>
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
  <a href="${contact.whatsapp_link}" target="_blank" aria-label="Contacter sur WhatsApp" class="fixed bottom-6 right-6 z-50 mercury-pill-btn px-5 py-3.5 text-xs shadow-2xl flex items-center gap-2">
    <span>WhatsApp</span>
  </a>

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