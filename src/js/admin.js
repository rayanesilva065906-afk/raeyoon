
import { supabase } from './supabase.js';
import '../css/admin.css';

const app = document.querySelector('#admin-app');
const BUCKET = 'raeyoon-images';

let currentSettings = {};
let currentSocials = [];

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function showMessage(elementId, message, error = false) {
  const element = document.getElementById(elementId);

  if (!element) return;

  element.textContent = message;
  element.style.color = error ? '#b34d4d' : '#64866a';
}

function renderLogin() {
  app.innerHTML = `
    <main class="admin-container">
      <header class="admin-heading">
        <h1>Raeyoon</h1>
        <p>Painel administrativo</p>
      </header>

      <section class="login-card">
        <h2>Entrar</h2>
        <p>Acesse sua conta para administrar o site.</p>

        <form id="login-form">
          <div class="admin-field">
            <label for="login-email">E-mail</label>
            <input id="login-email" type="email" required autocomplete="username">
          </div>

          <div class="admin-field">
            <label for="login-password">Senha</label>
            <input id="login-password" type="password" required autocomplete="current-password">
          </div>

          <button class="admin-button" type="submit">Entrar no painel</button>
          <p id="login-message" class="admin-message"></p>
        </form>
      </section>
    </main>
  `;

  document.getElementById('login-form').addEventListener('submit', login);
}

async function login(event) {
  event.preventDefault();

  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  showMessage('login-message', 'Verificando acesso...');

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage('login-message', 'Não foi possível entrar. Confira seus dados.', true);
    return;
  }

  await loadDashboard();
}

async function logout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert('Não foi possível sair da conta.');
    return;
  }

  renderLogin();
}

async function uploadImage(file, folder) {
  if (!file) return null;

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Use uma imagem JPG, PNG ou WebP.');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }

  const extension = file.name.split('.').pop().toLowerCase();
  const filePath = `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

async function loadDashboard() {
  app.innerHTML = `
    <main class="admin-container">
      <header class="admin-heading">
        <h1>Raeyoon</h1>
        <p>Gerencie as informações do seu site.</p>
        <button id="logout-button" class="admin-button logout-button">
          Sair da conta
        </button>
      </header>

      <p id="dashboard-message" class="admin-message"></p>

      <section class="admin-panel admin-section">
        <h2>Informações principais</h2>

        <form id="settings-form">
          <div class="admin-field">
            <label for="display-name">Nome do site</label>
            <input id="display-name" type="text">
          </div>

          <div class="admin-field">
            <label for="description">Apresentação</label>
            <input id="description" type="text">
          </div>

          <div class="admin-field">
            <label for="profile-image">Foto principal</label>
            <input id="profile-image" type="file" accept="image/png,image/jpeg,image/webp">
          </div>

          <div class="admin-field">
            <label for="contact-whatsapp">WhatsApp (com DDI e DDD)</label>
            <input id="contact-whatsapp" type="text" placeholder="Ex.: 5588999999999">
          </div>

          <div class="admin-field">
            <label for="contact-email">E-mail de contato</label>
            <input id="contact-email" type="email">
          </div>

          <button class="admin-button" type="submit">Salvar informações</button>
        </form>
      </section>

      <section class="admin-panel admin-section">
        <h2>Redes sociais</h2>
        <div id="social-list">
          <p>Carregando redes sociais...</p>
        </div>
      </section>
    </main>
  `;

  document.getElementById('logout-button').addEventListener('click', logout);
  document.getElementById('settings-form').addEventListener('submit', saveSettings);

  await loadData();
}

async function loadData() {
  showMessage('dashboard-message', 'Carregando informações...');

  const { data: settings, error: settingsError } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle();

  if (settingsError) {
    showMessage('dashboard-message', 'Erro ao carregar as informações do site.', true);
    return;
  }

  if (settings) {
    currentSettings = settings;

    document.getElementById('display-name').value = settings.display_name || '';
    document.getElementById('description').value = settings.description || '';
    document.getElementById('contact-whatsapp').value = settings.contact_whatsapp || '';
    document.getElementById('contact-email').value = settings.contact_email || '';
  }

  const { data: socials, error: socialsError } = await supabase
    .from('social_links')
    .select('*')
    .order('display_order', { ascending: true });

  if (socialsError) {
    showMessage('dashboard-message', 'Erro ao carregar as redes sociais.', true);
    return;
  }

  currentSocials = socials || [];

  renderSocials();
  showMessage('dashboard-message', 'Informações carregadas.');
}

async function saveSettings(event) {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;
  button.textContent = 'Salvando...';

  try {
    const file = document.getElementById('profile-image').files[0];
    let profileImage = currentSettings.profile_image || '';

    if (file) {
      profileImage = await uploadImage(file, 'perfil');
    }

    const updates = {
      display_name: document.getElementById('display-name').value.trim(),
      description: document.getElementById('description').value.trim(),
      contact_whatsapp: document.getElementById('contact-whatsapp').value.trim(),
      contact_email: document.getElementById('contact-email').value.trim(),
      profile_image: profileImage,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('site_settings')
      .update(updates)
      .eq('id', true);

    if (error) throw error;

    currentSettings = { ...currentSettings, ...updates };

    showMessage('dashboard-message', 'Informações salvas com sucesso!');
    document.getElementById('profile-image').value = '';

  } catch (error) {
    showMessage('dashboard-message', error.message || 'Erro ao salvar.', true);
  } finally {
    button.disabled = false;
    button.textContent = 'Salvar informações';
  }
}

function renderSocials() {
  const container = document.getElementById('social-list');

  if (!currentSocials.length) {
    container.innerHTML = '<p>Nenhuma rede social cadastrada.</p>';
    return;
  }

  container.innerHTML = currentSocials.map(social => `
    <form class="social-edit-form admin-section" data-id="${escapeHTML(social.id)}">
      <h3>${escapeHTML(social.title || social.platform)}</h3>

      <div class="admin-field">
        <label>Nome exibido</label>
        <input name="title" type="text" value="${escapeHTML(social.title || '')}">
      </div>

      <div class="admin-field">
        <label>Descrição</label>
        <input name="description" type="text" value="${escapeHTML(social.description || '')}">
      </div>

      <div class="admin-field">
        <label>Link da rede social</label>
        <input name="link_url" type="url" value="${escapeHTML(social.link_url || '')}">
      </div>

      <div class="admin-field">
        <label>Foto da rede social</label>
        <input name="image" type="file" accept="image/png,image/jpeg,image/webp">
      </div>

      <button class="admin-button" type="submit">Salvar ${escapeHTML(social.title || 'rede')}</button>
      <p class="admin-message social-message"></p>
    </form>
  `).join('');

  container.querySelectorAll('.social-edit-form').forEach(form => {
    form.addEventListener('submit', saveSocial);
  });
}

async function saveSocial(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const id = form.dataset.id;
  const button = form.querySelector('button');
  const message = form.querySelector('.social-message');

  const social = currentSocials.find(item => String(item.id) === id);

  if (!social) return;

  button.disabled = true;
  button.textContent = 'Salvando...';

  try {
    const file = form.elements.image.files[0];
    let imageUrl = social.image_url || '';

    if (file) {
      imageUrl = await uploadImage(file, `redes/${social.platform}`);
    }

    const updates = {
      title: form.elements.title.value.trim(),
      description: form.elements.description.value.trim(),
      link_url: form.elements.link_url.value.trim(),
      image_url: imageUrl
    };

    const { error } = await supabase
      .from('social_links')
      .update(updates)
      .eq('id', social.id);

    if (error) throw error;

    Object.assign(social, updates);

    message.textContent = 'Alterações salvas com sucesso!';
    message.style.color = '#64866a';
    form.elements.image.value = '';

  } catch (error) {
    message.textContent = error.message || 'Erro ao salvar as alterações.';
    message.style.color = '#b34d4d';
  } finally {
    button.disabled = false;
    button.textContent = `Salvar ${social.title || 'rede'}`;
  }
}

async function initialize() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    renderLogin();
    showMessage('login-message', 'Não foi possível verificar a sessão.', true);
    return;
  }

  if (data.session) {
    await loadDashboard();
  } else {
    renderLogin();
  }
}

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    renderLogin();
  }
});

initialize();