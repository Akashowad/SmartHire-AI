const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();
const inferWorkMode = (text, remote = false) => {
  if (remote) return 'Remote';
  if (/\bhybrid\b/i.test(text || '')) return 'Hybrid';
  if (/\b(remote|work from home|work-from-home|wfh)\b/i.test(text || '')) return 'Remote';
  if (/\b(on[ -]?site|in[ -]?office|office[ -]?based)\b/i.test(text || '')) return 'On-site';
  return '';
};
const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const BASE_URL = RAW_API_URL.replace(/\/$/, '').endsWith('/api')
  ? RAW_API_URL.replace(/\/$/, '')
  : `${RAW_API_URL.replace(/\/$/, '')}/api`;

const INDIAN_OPPORTUNITIES = [
  {
    id: 'india-tcs-software-engineer',
    title: 'Software Engineer',
    company: 'Tata Consultancy Services',
    location: 'India Remote - Bengaluru, Pune, Chennai',
    job_type: 'Full-time',
    salary: '₹8L - ₹18L',
    salary_min: 800000,
    salary_max: 1800000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Build scalable enterprise web applications using React, Node.js, Python, SQL, cloud services, APIs, and agile engineering practices.',
    apply_url: 'https://www.tcs.com/careers',
    tags: ['React', 'Node.js', 'Python', 'SQL', 'AWS', 'India'],
    publication_date: daysAgo(1),
  },
  {
    id: 'india-infosys-react-developer',
    title: 'React Frontend Developer',
    company: 'Infosys',
    location: 'India Remote - Hyderabad, Bengaluru, Mysuru',
    job_type: 'Full-time',
    salary: '₹7L - ₹16L',
    salary_min: 700000,
    salary_max: 1600000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Create accessible, high-performance React interfaces with TypeScript, REST APIs, reusable components, testing, and modern frontend tooling.',
    apply_url: 'https://www.infosys.com/careers/',
    tags: ['React', 'TypeScript', 'JavaScript', 'Frontend', 'India'],
    publication_date: daysAgo(2),
  },
  {
    id: 'india-wipro-python-backend',
    title: 'Python Backend Engineer',
    company: 'Wipro',
    location: 'India Hybrid - Bengaluru, Chennai, Noida',
    job_type: 'Full-time',
    salary: '₹9L - ₹20L',
    salary_min: 900000,
    salary_max: 2000000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Develop backend services with Python, FastAPI, PostgreSQL, Docker, cloud deployment, monitoring, and secure API integrations.',
    apply_url: 'https://careers.wipro.com/',
    tags: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'AWS', 'India'],
    publication_date: daysAgo(1),
  },
  {
    id: 'india-zoho-fullstack',
    title: 'Full Stack Developer',
    company: 'Zoho',
    location: 'India On-site/Hybrid - Chennai',
    job_type: 'Full-time',
    salary: '₹10L - ₹24L',
    salary_min: 1000000,
    salary_max: 2400000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Own product features across frontend and backend using JavaScript, React, Node.js, databases, APIs, debugging, and product-minded engineering.',
    apply_url: 'https://www.zoho.com/careers/',
    tags: ['React', 'Node.js', 'JavaScript', 'SQL', 'Product', 'India'],
    publication_date: daysAgo(3),
  },
  {
    id: 'india-freshworks-devops',
    title: 'DevOps Engineer',
    company: 'Freshworks',
    location: 'India Hybrid - Chennai, Bengaluru, Hyderabad',
    job_type: 'Full-time',
    salary: '₹12L - ₹28L',
    salary_min: 1200000,
    salary_max: 2800000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Improve cloud reliability with AWS, Docker, Kubernetes, CI/CD, observability, incident response, automation, and production operations.',
    apply_url: 'https://www.freshworks.com/company/careers/',
    tags: ['AWS', 'Docker', 'Kubernetes', 'DevOps', 'CI/CD', 'India'],
    publication_date: daysAgo(2),
  },
  {
    id: 'india-razorpay-data-analyst',
    title: 'Data Analyst',
    company: 'Razorpay',
    location: 'India Hybrid - Bengaluru',
    job_type: 'Full-time',
    salary: '₹8L - ₹22L',
    salary_min: 800000,
    salary_max: 2200000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Analyze product and business data using SQL, dashboards, experimentation, metrics, stakeholder communication, and analytical storytelling.',
    apply_url: 'https://razorpay.com/jobs/',
    tags: ['SQL', 'Analytics', 'Data', 'Communication', 'India'],
    publication_date: daysAgo(1),
  },
  {
    id: 'india-swiggy-software-engineer',
    title: 'Software Development Engineer',
    company: 'Swiggy',
    location: 'India Hybrid - Bengaluru',
    job_type: 'Full-time',
    salary: '₹14L - ₹35L',
    salary_min: 1400000,
    salary_max: 3500000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Build high-scale consumer systems using backend services, APIs, distributed systems, cloud infrastructure, databases, and product engineering.',
    apply_url: 'https://careers.swiggy.com/',
    tags: ['Software Engineer', 'Node.js', 'Python', 'AWS', 'SQL', 'India'],
    publication_date: daysAgo(2),
  },
  {
    id: 'india-meesho-frontend',
    title: 'Frontend Engineer',
    company: 'Meesho',
    location: 'India Remote/Hybrid - Bengaluru',
    job_type: 'Full-time',
    salary: '₹12L - ₹30L',
    salary_min: 1200000,
    salary_max: 3000000,
    source: 'SmartHire India',
    source_region: 'India',
    description: 'Ship fast, polished React experiences for ecommerce workflows with TypeScript, performance optimization, design systems, and experimentation.',
    apply_url: 'https://www.meesho.io/jobs',
    tags: ['React', 'TypeScript', 'Frontend', 'Performance', 'India'],
    publication_date: daysAgo(1),
  },
];

export const MOCK_JOBS = INDIAN_OPPORTUNITIES;

// ─── Real Job API Fetchers ───

async function fetchRemotiveJobs(keyword = '', limit = 50) {
  const url = new URL('https://remotive.com/api/remote-jobs');
  if (keyword) url.searchParams.set('search', keyword);
  url.searchParams.set('limit', String(limit));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Remotive API failed');
  const data = await res.json();

  return (data.jobs || []).map(job => {
    const plainDesc = job.description
      ? job.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      : '';
    return {
      id: `remotive-${job.id}`,
      title: job.title,
      company: job.company_name || 'Unknown',
      company_logo: job.company_logo_url || null,
      location: job.candidate_required_location || 'Remote',
      job_type: job.job_type === 'full_time' ? 'Full-time' : job.job_type === 'contract' ? 'Contract' : job.job_type || 'Full-time',
      work_mode: 'Remote',
      salary: job.salary || '',
      source: 'Remotive',
      provider: 'Remotive',
      source_region: 'Global',
      excerpt: plainDesc.slice(0, 200) + (plainDesc.length > 200 ? '...' : ''),
      description: plainDesc,
      apply_url: job.url || '#',
      tags: job.tags || [],
      publication_date: job.publication_date,
    };
  });
}

async function fetchRemoteOKJobs() {
  const res = await fetch('https://remoteok.com/api');
  if (!res.ok) throw new Error('RemoteOK API failed');
  const data = await res.json();
  const jobs = Array.isArray(data) ? data.slice(1) : [];

  return jobs.map((job, idx) => {
    const desc = job.description || job.position || '';
    const plainDesc = desc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      id: `remoteok-${job.id || idx}`,
      title: job.position || 'Unknown',
      company: job.company || 'Unknown',
      company_logo: job.logo || null,
      location: job.location || 'Remote',
      job_type: 'Full-time',
      work_mode: 'Remote',
      salary: job.salary || '',
      source: 'RemoteOK',
      provider: 'RemoteOK',
      source_region: 'Global',
      excerpt: plainDesc.slice(0, 200) + (plainDesc.length > 200 ? '...' : ''),
      description: plainDesc,
      apply_url: job.apply_url || job.url || '#',
      tags: job.tags || [],
      publication_date: job.date,
    };
  });
}

async function fetchArbeitnowJobs(keyword = '') {
  const res = await fetch('https://www.arbeitnow.com/api/job-board-api');
  if (!res.ok) throw new Error('Arbeitnow API failed');
  const data = await res.json();
  const search = keyword.toLowerCase().trim();

  return (data.data || []).map((job) => {
    const plainDesc = job.description
      ? job.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      : '';
    const tags = job.tags || [];
    const jobTypes = job.job_types || [];

    return {
      id: `arbeitnow-${job.slug || job.url}`,
      title: job.title || 'Unknown',
      company: job.company_name || 'Unknown',
      company_logo: null,
      location: job.location || (job.remote ? 'Remote' : 'Worldwide'),
      job_type: jobTypes[0] || (job.remote ? 'Remote' : 'Full-time'),
      work_mode: inferWorkMode(`${job.title || ''} ${job.location || ''} ${plainDesc}`, job.remote),
      salary: '',
      source: 'Arbeitnow',
      provider: 'Arbeitnow',
      source_region: 'Global',
      excerpt: plainDesc.slice(0, 200) + (plainDesc.length > 200 ? '...' : ''),
      description: plainDesc,
      apply_url: job.url || '#',
      tags,
      publication_date: job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString(),
    };
  }).filter((job) => {
    if (!search) return true;
    const haystack = `${job.title} ${job.company} ${job.location} ${job.description} ${job.tags.join(' ')}`.toLowerCase();
    return haystack.includes(search);
  });
}

async function fetchWeWorkRemotelyJobs() {
  try {
    await fetch('https://weworkremotely.com/feed', { mode: 'no-cors' });
    return [];
  } catch {
    return [];
  }
}

// ─── Adzuna India API ───
// Free tier: 100 calls/day. Set VITE_ADZUNA_APP_ID and VITE_ADZUNA_APP_KEY in .env
async function fetchAdzunaIndiaJobs(keyword = '', location = '') {
  const APP_ID = import.meta.env?.VITE_ADZUNA_APP_ID || '';
  const APP_KEY = import.meta.env?.VITE_ADZUNA_APP_KEY || '';

  if (!APP_ID || !APP_KEY) {
    console.warn('Adzuna India: No API keys provided. Set VITE_ADZUNA_APP_ID and VITE_ADZUNA_APP_KEY.');
    return [];
  }

  try {
    const url = new URL('https://api.adzuna.com/v1/api/jobs/in/search/1');
    url.searchParams.set('app_id', APP_ID);
    url.searchParams.set('app_key', APP_KEY);
    url.searchParams.set('results_per_page', '50');
    if (keyword) url.searchParams.set('what', keyword);
    if (location) url.searchParams.set('where', location);

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error('Adzuna India API failed');
    const data = await res.json();

    return (data.results || []).map((job, idx) => {
      const company = job.company?.display_name || 'Unknown';
      const loc = job.location?.display_name || 'India';
      const title = job.title || 'Unknown';
      // Adzuna redirect_url goes directly to the company's job page (Naukri, LinkedIn, etc.)
      const applyUrl = job.redirect_url || '#';
      const desc = job.description || '';
      const plainDesc = desc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

      return {
        id: `adzuna-in-${job.id || idx}`,
        title: title,
        company: company,
        company_logo: null,
        location: loc,
        job_type: job.contract_type === 'contract' ? 'Contract' : 'Full-time',
        work_mode: inferWorkMode(`${title} ${loc} ${plainDesc}`),
        salary: job.salary_max
          ? `₹${(job.salary_min / 100000).toFixed(1)}L – ₹${(job.salary_max / 100000).toFixed(1)}L`
          : '',
        source: 'Adzuna India',
        provider: 'Adzuna',
        source_region: 'India',
        excerpt: plainDesc.slice(0, 200) + (plainDesc.length > 200 ? '...' : ''),
        description: plainDesc,
        apply_url: applyUrl,
        tags: job.category?.tag ? [job.category.tag] : [],
        publication_date: job.created_at,
      };
    });
  } catch (err) {
    console.warn('Adzuna India fetch failed:', err.message);
    return [];
  }
}

// ─── Remotive India search ───
async function fetchRemotiveIndiaJobs(keyword = '') {
  try {
    const searchKw = keyword ? `${keyword} India` : 'India';
    const jobs = await fetchRemotiveJobs(searchKw, 50);
    // Filter to India-specific jobs
    return jobs.filter(j =>
      j.location.toLowerCase().includes('india') ||
      j.title.toLowerCase().includes('india') ||
      j.tags.some(t => t.toLowerCase().includes('india'))
    ).map(j => ({ ...j, source_region: 'India' }));
  } catch {
    return [];
  }
}

export async function fetchRealJobs(keyword = '', location = '', filters = {}) {
  const isIndiaSearch = location.toLowerCase().includes('india') || keyword.toLowerCase().includes('india');

  const results = await Promise.allSettled([
    fetchRemotiveJobs(keyword),
    fetchRemoteOKJobs(),
    fetchArbeitnowJobs(keyword),
    fetchWeWorkRemotelyJobs(),
    // Always fetch Indian jobs when location=India or keyword contains India
    ...(isIndiaSearch ? [
      fetchAdzunaIndiaJobs(keyword, location),
      fetchRemotiveIndiaJobs(keyword),
    ] : [
      // Also silently fetch some Indian jobs for diversity
      fetchAdzunaIndiaJobs(keyword, location),
    ]),
  ]);

  let allJobs = [];
  for (const r of results) {
    if (r.status === 'fulfilled') allJobs = allJobs.concat(r.value);
    else console.warn('Job source failed:', r.reason);
  }

  if (allJobs.length === 0 && results.every(r => r.status === 'rejected')) {
    throw new Error('All job sources failed. Please check your internet connection.');
  }

  if (location) {
    const loc = location.toLowerCase();
    allJobs = allJobs.filter(j =>
      (loc === 'india' && j.source_region === 'India') ||
      j.location.toLowerCase().includes(loc) ||
      j.title.toLowerCase().includes(loc) ||
      j.tags.some(t => t.toLowerCase().includes(loc))
    );
  }

  if (filters.jobType) {
    allJobs = allJobs.filter(j => j.job_type?.toLowerCase() === filters.jobType.toLowerCase());
  }

  if (filters.minSalary) {
    allJobs = allJobs.filter(j => {
      if (!j.salary) return true;
      if (j.salary_max) return Number(j.salary_max) >= filters.minSalary;
      if (j.salary_min) return Number(j.salary_min) >= filters.minSalary;
      const nums = j.salary.match(/\d+/g);
      if (!nums) return true;
      const max = Math.max(...nums.map(n => parseInt(n, 10)));
      return max >= filters.minSalary;
    });
  }

  if (filters.datePosted) {
    const now = new Date();
    const daysMap = { '1d': 1, '3d': 3, '7d': 7, '14d': 14, '30d': 30 };
    const maxDays = daysMap[filters.datePosted];
    if (maxDays) {
      allJobs = allJobs.filter(j => {
        if (!j.publication_date) return true;
        const jobDate = new Date(j.publication_date);
        const diffDays = (now - jobDate) / (1000 * 60 * 60 * 24);
        return diffDays <= maxDays;
      });
    }
  }

  const seen = new Set();
  allJobs = allJobs.filter(j => {
    if (seen.has(j.apply_url)) return false;
    seen.add(j.apply_url);
    return true;
  });

  const checkedAt = new Date().toISOString();
  return allJobs.map((job) => ({ ...job, last_checked_at: job.last_checked_at || checkedAt }));
}

// ─── Mock API Client ───

export const apiClient = async (endpoint, options = {}) => {
  const token = localStorage.getItem('smarthire_token');

  const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method: options.method || (body ? 'POST' : 'GET'),
    headers,
    body,
  });

  if (!response.ok) {
    let message = `API request failed (${response.status})`;
    try {
      const data = await response.clone().json();
      message = data?.detail || data?.message || message;
    } catch {
      const errorText = await response.text();
      if (errorText) message = errorText;
    }
    throw new Error(message);
  }

  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return null;
  }

  return await response.json();
};

export const login = async (username, password) => {
  const data = await apiClient('/auth/login', { method: 'POST', body: { username, password } });
  if (data.access_token) localStorage.setItem('smarthire_token', data.access_token);
  return data;
};

export const signup = async (username, email, password) => {
  const data = await apiClient('/auth/signup', { method: 'POST', body: { username, email, password } });
  if (data.access_token) localStorage.setItem('smarthire_token', data.access_token);
  return data;
};

export const me = async () => apiClient('/auth/me');

export const logout = () => {
  localStorage.removeItem('smarthire_token');
  localStorage.removeItem('smarthire_resume');
  localStorage.removeItem('smarthire_applications');
  localStorage.removeItem('smarthire_jobs');
};
