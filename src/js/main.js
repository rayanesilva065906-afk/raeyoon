import { supabase } from './supabase.js';
import '../css/style.css';

const app = document.querySelector('#site-content');
console.log('MAIN.JS FOI CARREGADO');
console.log('Elemento do site:', app);
const defaultSettings = {
  display_name: '𝑅𝑎𝑒𝑦𝑜𝑜𝑛៹',
  description: 'Um cantinho meu pela internet.',
  profile_image: '',
  contact_whatsapp: '',
  contact_email: ''
};

const defaultSocials = [
  { platform: 'tiktok', title: 'TikTok', description: 'Um pouco dos meus momentos.', display_order: 1 },
  { platform: 'instagram', title: 'Instagram', description: 'Registros e pequenos detalhes.', display_order: 2 },
  { platform: 'wattpad', title: 'Wattpad', description: 'Histórias que ganham vida.', display_order: 3 },
  { platform: 'twitter', title: 'X / Twitter', description: 'Pensamentos e conversas.', display_order: 4 },
  { platform: 'youtube', title: 'YouTube', description: 'Vídeos e conteúdos.', display_order: 5 }
];

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function renderSocialCard(social) {
  const title = escapeHTML(social.title || 'Rede social');
  const description = escapeHTML(social.description || '');
  const image = social.image_url
    ? `<img class="social-photo" src="${escapeHTML(social.image_url)}" alt="Foto de perfil de ${title}">`
    : `<div class="social-photo photo-placeholder">${title.charAt(0)}</div>`;

  const link = social.link_url
    ? `<a class="social-link" href="${escapeHTML(social.link_url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${title}">Visitar perfil ↗</a>`
    : `<span class="social-link unavailable">Link em breve</span>`;

  return `
    <article class="social-card">
      ${image}
      <h2>${title}</h2>
      <p>${description}</p>
      ${link}
    </article>
  `;
}

function renderSite(settings, socials) {
  const socialCards = socials
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .map(renderSocialCard)
    .join('');

  const profile = settings.profile_image
    ? `<img class="profile-photo" src="${escapeHTML(settings.profile_image)}" alt="Foto principal do perfil">`
    : `<div class="profile-photo profile-placeholder">R</div>`;

  app.innerHTML = `
    <div class="page-wrapper">
      <header class="profile-header">
        ${profile}
        <h1>${escapeHTML(settings.display_name)}</h1>
        <p>${escapeHTML(settings.description)}</p>
      </header>

      
<section class="social-grid" aria-label="Redes sociais">
  ${socialCards}

  <article class="social-card contact-card">
    <div class="social-photo photo-placeholder">
      <span>✉</span>
    </div>

    <h2>Contato</h2>
    <p>Entre em contato comigo.</p>

    <button
      class="social-link contact-toggle"
      id="contact-toggle"
      type="button"
      aria-expanded="false"
      aria-controls="contact-options"
    >
      Entre em contato +
    </button>

    <div class="contact-options" id="contact-options" hidden>
      ${settings.contact_whatsapp
        ? `<a href="https://wa.me/${escapeHTML(settings.contact_whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>`
        : ''}
      ${settings.contact_email
        ? `<a href="mailto:${escapeHTML(settings.contact_email)}">E-mail ↗</a>`
        : ''}
      ${!settings.contact_whatsapp && !settings.contact_email
        ? '<p>Informações de contato em breve.</p>'
        : ''}
    </div>
  </article>
</section>

      <footer class="site-footer">
        <p>Feito com carinho · 𝑅𝑎𝑒𝑦𝑜𝑜𝑛៹</p>
      </footer>
    </div>
  `;

  const toggle = document.querySelector('#contact-toggle');
  const options = document.querySelector('#contact-options');

  toggle.addEventListener('click', () => {
    const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!isExpanded));
    options.hidden = isExpanded;
    toggle.querySelector('.contact-plus').textContent = isExpanded ? '+' : '−';
  });
}

async function loadSite() {
  try {
    const [settingsResult, socialsResult] = await Promise.all([
      supabase.from('site_settings').select('*').maybeSingle(),
      supabase.from('social_links').select('*').eq('active', true)
    ]);

    if (settingsResult.error) throw settingsResult.error;
    if (socialsResult.error) throw socialsResult.error;

    const settings = { ...defaultSettings, ...(settingsResult.data || {}) };
    const socials = socialsResult.data?.length
      ? socialsResult.data
      : defaultSocials;

    renderSite(settings, socials);
  } catch (error) {
    console.error('Erro ao carregar o Raeyoon:', error);
    renderSite(defaultSettings, defaultSocials);
  }
}

loadSite();
