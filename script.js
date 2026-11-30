const DEFAULT_PROJECTS = [
  {
    id: 'p1',
    title: 'Urban Housing Complex',
    category: 'Residential / 2025',
    image_url: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=80',
    description: 'A mixed-income housing prototype designed around daylight, social interaction, and climate-sensitive planning.'
  },
  {
    id: 'p2',
    title: 'Cultural Learning Hub',
    category: 'Institutional / 2024',
    image_url: 'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80',
    description: 'A civic space that blends public library, exhibition gallery, and community classrooms into one porous campus.'
  },
  {
    id: 'p3',
    title: 'Coastal Habitat Studio',
    category: 'Adaptive Reuse / 2023',
    image_url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
    description: 'A resilient coastal retreat exploring vernacular rhythms, natural ventilation, and low-impact material use.'
  }
];

const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

reveals.forEach((section) => observer.observe(section));

function getSupabaseClient() {
  const config = window.SUPABASE_CONFIG;

  if (!window.supabase) {
    console.warn('Supabase script failed to load. Check the CDN or project script order.');
    return null;
  }

  if (!config || !config.url || !config.anonKey || config.url.includes('YOUR_PROJECT_ID') || config.anonKey.includes('YOUR_SUPABASE_ANON_KEY')) {
    return null;
  }

  return window.supabase.createClient(config.url, config.anonKey);
}

function normalizeProject(project) {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    imageUrl: project.image_url || project.imageUrl,
    description: project.description
  };
}

function buildProjectCard(project) {
  return `
    <article class="project-card">
      <img src="${project.imageUrl}" alt="${project.title}" />
      <div class="project-info">
        <span>${project.category}</span>
        <h3>${project.title}</h3>
        <p>${project.description}</p>
      </div>
    </article>
  `;
}

function renderProjectGrid(projects) {
  const projectGrid = document.getElementById('portfolioProjectsGrid');
  if (!projectGrid) return;

  const normalizedProjects = projects.map(normalizeProject);
  projectGrid.innerHTML = normalizedProjects.map(buildProjectCard).join('');
}

function renderAdminProjectList(projects) {
  const projectList = document.getElementById('projectList');
  if (!projectList) return;

  if (!projects.length) {
    projectList.innerHTML = '<p class="empty-state">No projects added yet.</p>';
    return;
  }

  projectList.innerHTML = projects.map((project) => {
    const item = normalizeProject(project);
    return `
      <div class="project-list-item" data-id="${item.id}">
        <div>
          <strong>${item.title}</strong>
          <small>${item.category}</small>
        </div>
        <div class="list-actions">
          <button type="button" class="edit-btn" data-action="edit" data-id="${item.id}">Edit</button>
          <button type="button" class="delete-btn" data-action="delete" data-id="${item.id}">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

async function fetchProjects() {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return DEFAULT_PROJECTS.map(normalizeProject);
  }

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetch error:', error.message);
    return DEFAULT_PROJECTS.map(normalizeProject);
  }

  return data || [];
}

async function refreshProjects() {
  const projects = await fetchProjects();
  renderProjectGrid(projects);
  renderAdminProjectList(projects);
}

function populateProjectForm(project) {
  const hiddenId = document.getElementById('projectId');
  const titleInput = document.getElementById('projectTitle');
  const categoryInput = document.getElementById('projectCategory');
  const imageInput = document.getElementById('projectImage');
  const descriptionInput = document.getElementById('projectDescription');

  hiddenId.value = project.id;
  titleInput.value = project.title;
  categoryInput.value = project.category;
  imageInput.value = project.image_url || project.imageUrl;
  descriptionInput.value = project.description;
}

function resetProjectForm() {
  document.getElementById('projectForm').reset();
  document.getElementById('projectId').value = '';
}

function toggleAdminVisibility(isLoggedIn, adminToggle) {
  const adminPanel = document.getElementById('adminPanel');
  if (!adminPanel || !adminToggle) return;

  if (isLoggedIn) {
    adminPanel.classList.remove('hidden');
    adminToggle.textContent = 'Admin On';
  } else {
    adminPanel.classList.add('hidden');
    adminToggle.textContent = 'Admin';
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const supabase = getSupabaseClient();
  if (!supabase) {
    alert('Add your Supabase URL and anon key to supabase-config.js before logging in.');
    return;
  }

  const email = document.getElementById('adminEmail').value.trim();
  const password = document.getElementById('adminPassword').value.trim();

  if (!email || !password) {
    alert('Please enter both email and password.');
    return;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    alert(error.message);
    return;
  }

  if (data?.session) {
    document.getElementById('adminLoginModal').classList.add('hidden');
    document.getElementById('loginForm').reset();
    toggleAdminVisibility(true, document.getElementById('adminToggle'));
  }
}

async function handleLogout() {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.auth.signOut();
  if (error) {
    alert(error.message);
    return;
  }

  toggleAdminVisibility(false, document.getElementById('adminToggle'));
}

async function handleProjectSave(event) {
  event.preventDefault();

  const supabase = getSupabaseClient();
  if (!supabase) {
    alert('Please configure Supabase in supabase-config.js before creating projects.');
    return;
  }

  const projectId = document.getElementById('projectId').value;
  const title = document.getElementById('projectTitle').value.trim();
  const category = document.getElementById('projectCategory').value.trim();
  const imageUrl = document.getElementById('projectImage').value.trim();
  const description = document.getElementById('projectDescription').value.trim();

  if (!title || !category || !imageUrl || !description) {
    alert('Please complete all project fields.');
    return;
  }

  const payload = {
    title,
    category,
    image_url: imageUrl,
    description
  };

  let operation;

  if (projectId) {
    operation = supabase.from('projects').update(payload).eq('id', projectId);
  } else {
    operation = supabase.from('projects').insert(payload);
  }

  const { error } = await operation;

  if (error) {
    alert(error.message);
    return;
  }

  resetProjectForm();
  await refreshProjects();
}

async function handleProjectDelete(projectId) {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('projects').delete().eq('id', projectId);
  if (error) {
    alert(error.message);
    return;
  }

  await refreshProjects();
}

async function bindAdminEvents() {
  const adminToggle = document.getElementById('adminToggle');
  const loginForm = document.getElementById('loginForm');
  const projectForm = document.getElementById('projectForm');
  const projectList = document.getElementById('projectList');
  const logoutBtn = document.getElementById('logoutBtn');
  const resetBtn = document.getElementById('resetProjectForm');
  const closeButtons = document.querySelectorAll('[data-close="login"]');

  if (!adminToggle || !loginForm || !projectForm || !projectList) return;

  adminToggle.addEventListener('click', async () => {
    const modal = document.getElementById('adminLoginModal');
    const panel = document.getElementById('adminPanel');
    if (modal) {
      modal.classList.remove('hidden');
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      alert('Supabase is not configured yet. Add your project URL and anon key in supabase-config.js.');
      return;
    }

    const { data } = await supabase.auth.getSession();
    if (data?.session) {
      if (panel) {
        panel.classList.remove('hidden');
      }
      adminToggle.textContent = 'Admin On';
    } else {
      if (modal) {
        modal.classList.remove('hidden');
      }
    }
  });

  closeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      document.getElementById('adminLoginModal').classList.add('hidden');
    });
  });

  loginForm.addEventListener('submit', handleLogin);
  logoutBtn.addEventListener('click', handleLogout);
  projectForm.addEventListener('submit', handleProjectSave);
  resetBtn.addEventListener('click', resetProjectForm);

  projectList.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === 'delete' && id) {
      await handleProjectDelete(id);
      return;
    }

    if (action === 'edit' && id) {
      const projects = await fetchProjects();
      const project = projects.find((item) => item.id === id);
      if (project) {
        populateProjectForm(project);
        document.getElementById('projectTitle').focus();
      }
    }
  });
}

async function initializePortfolio() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    renderProjectGrid(DEFAULT_PROJECTS.map(normalizeProject));
    renderAdminProjectList(DEFAULT_PROJECTS.map(normalizeProject));
    return;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const isLoggedIn = Boolean(sessionData?.session);
  toggleAdminVisibility(isLoggedIn, document.getElementById('adminToggle'));

  supabase.auth.onAuthStateChange((event, session) => {
    const loggedIn = Boolean(session);
    toggleAdminVisibility(loggedIn, document.getElementById('adminToggle'));
  });

  await refreshProjects();
}

function bindPortfolioSearch() {
  const form = document.getElementById('siteSearch');
  const input = document.getElementById('siteSearchInput');
  const results = document.getElementById('siteSearchResults');
  if (!form || !input || !results) return;

  const readText = (element) => element ? (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const closeResults = () => {
    results.hidden = true;
    results.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
  };

  const search = () => {
    const query = input.value.trim().toLocaleLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    results.replaceChildren();

    if (!terms.length) {
      closeResults();
      return;
    }

    const candidates = Array.from(document.querySelectorAll('main section, .project-card, .wonder-card, footer#contact'));
    const matches = candidates.filter((candidate) => {
      const text = readText(candidate).toLocaleLowerCase();
      return terms.every((term) => text.includes(term));
    });
    const matchingCards = matches.filter((candidate) => candidate.matches('.project-card, .wonder-card'));
    const filteredMatches = matches
      .filter((candidate) => !candidate.matches('section, footer#contact') || !matchingCards.some((card) => candidate.contains(card)))
      .slice(0, 8);

    if (!filteredMatches.length) {
      const emptyState = document.createElement('p');
      emptyState.className = 'search-empty';
      emptyState.setAttribute('role', 'status');
      emptyState.textContent = 'No matching portfolio content found.';
      results.appendChild(emptyState);
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    filteredMatches.forEach((target) => {
      const heading = target.matches('.project-card, .wonder-card')
        ? target.querySelector('h3')
        : target.querySelector('h1, h2, h3');
      const title = readText(heading) || 'Portfolio';
      const textBlocks = Array.from(target.querySelectorAll('h1, h2, h3, p, span, a'));
      const snippetBlock = textBlocks.find((block) => {
        const text = readText(block).toLocaleLowerCase();
        return terms.every((term) => text.includes(term));
      }) || textBlocks.find((block) => {
        const text = readText(block).toLocaleLowerCase();
        return terms.some((term) => text.includes(term));
      });
      const snippet = readText(snippetBlock || target);
      const button = document.createElement('button');
      const titleElement = document.createElement('strong');
      const snippetElement = document.createElement('span');

      button.type = 'button';
      button.className = 'search-result';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', 'false');
      titleElement.textContent = title;
      snippetElement.textContent = snippet.length > 140 ? `${snippet.slice(0, 137)}...` : snippet;
      button.append(titleElement, snippetElement);
      button.addEventListener('click', () => {
        closeResults();
        const navToggle = document.getElementById('navToggle');
        if (window.innerWidth <= 720 && navToggle?.getAttribute('aria-expanded') === 'true') {
          navToggle.click();
        }

        target.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'center'
        });
        target.classList.add('search-target-highlight');
        window.setTimeout(() => target.classList.remove('search-target-highlight'), 1800);
      });
      results.appendChild(button);
    });

    results.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  input.addEventListener('input', search);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeResults();
    } else if (event.key === 'ArrowDown' && !results.hidden) {
      const firstResult = results.querySelector('.search-result');
      if (firstResult) {
        event.preventDefault();
        firstResult.focus();
      }
    }
  });

  results.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeResults();
      input.focus();
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    const options = Array.from(results.querySelectorAll('.search-result'));
    const currentIndex = options.indexOf(document.activeElement);
    const nextIndex = currentIndex + (event.key === 'ArrowDown' ? 1 : -1);
    event.preventDefault();

    if (nextIndex < 0) input.focus();
    else if (options[nextIndex]) options[nextIndex].focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const firstResult = results.querySelector('.search-result');
    if (firstResult) firstResult.click();
    else search();
  });

  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) closeResults();
  });
}

function bindMobileNavigation() {
  const navToggle = document.getElementById('navToggle');
  const nav = document.getElementById('siteNav');
  const navOverlay = document.getElementById('navOverlay');

  if (!navToggle || !nav || !navOverlay) return;

  const closeMenu = () => {
    nav.classList.remove('is-open');
    navOverlay.classList.remove('is-visible');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
  };

  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    navOverlay.classList.toggle('is-visible', isOpen);
    navToggle.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  navOverlay.addEventListener('click', closeMenu);

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 720) {
      closeMenu();
    }
  });
}

function bindThemeToggle() {
  const themeToggle = document.getElementById('themeToggle');
  if (!themeToggle) return;

  themeToggle.checked = document.documentElement.dataset.theme === 'dark';
  themeToggle.addEventListener('change', () => {
    const nextTheme = themeToggle.checked ? 'dark' : 'light';
    document.documentElement.dataset.theme = nextTheme;

    try {
      localStorage.setItem('portfolio-theme', nextTheme);
    } catch (error) {
      console.warn('Theme preference could not be saved.', error);
    }
  });
}

function initializeWonderCarousel() {
  const track = document.getElementById('wondersTrack');
  if (!track) return;

  const buttons = document.querySelectorAll('.wonder-carousel-button');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const updateButtons = () => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    buttons.forEach((button) => {
      const direction = Number(button.dataset.direction);
      button.disabled = direction < 0 ? track.scrollLeft <= 4 : track.scrollLeft >= maxScroll - 4;
    });
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      track.scrollBy({ left: Number(button.dataset.direction) * track.clientWidth, behavior: 'smooth' });
    });
  });

  const advanceAutomatically = () => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft >= maxScroll - 4) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }

    const cards = track.querySelectorAll('.wonder-card');
    const cardStep = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
    track.scrollBy({ left: Math.min(cardStep, maxScroll - track.scrollLeft), behavior: 'smooth' });
  };

  window.setInterval(() => {
    if (document.hidden || reducedMotion.matches || track.matches(':hover') || track.contains(document.activeElement)) return;
    advanceAutomatically();
  }, 4500);

  track.addEventListener('scroll', updateButtons, { passive: true });
  window.addEventListener('resize', updateButtons);
  updateButtons();
}

window.addEventListener('DOMContentLoaded', async () => {
  bindThemeToggle();
  bindPortfolioSearch();
  bindMobileNavigation();
  await initializePortfolio();
  bindAdminEvents();
  initializeWonderCarousel();
});
