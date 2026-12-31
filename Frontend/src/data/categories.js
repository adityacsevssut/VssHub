export const GD_TEMPLATE_TYPES = [
  { id: 'resume', label: 'Resume' },
  { id: 'cv', label: 'CV' },
  { id: 'festival-posters', label: 'Festival Posters' },
  { id: 'tournament-posters', label: 'Tournament Posters' },
  { id: 'achievement-certificates', label: 'Achievement Certificates' },
  { id: 'logos', label: 'Logos' },
  { id: 'social-media-templates', label: 'Social Media Templates' },
  { id: 'thumbnails', label: 'Thumbnails' },
  { id: 'ppt', label: 'PPT' },
];

export const PORTFOLIO_UI_TYPES = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'ui-projects', label: 'UI Projects' },
];

export const AI_PRODUCT_TYPES = [
  { id: 'llm-chatbots', label: 'LLM Chatbots' },
  { id: 'genai-models', label: 'GenAI Models' },
  { id: 'ai-automation', label: 'AI Automation' },
  { id: 'rag-assistants', label: 'RAG & Knowledge Assistants' },
  { id: 'cv-nlp', label: 'Computer Vision & NLP' },
  { id: 'ai-agents', label: 'AI Agents & Workflows' },
];

export const CATEGORIES = [
  {
    id: 'resume-cv',
    slug: 'gd',
    aliases: ['gd', 'gd-templates', 'resume-cv', 'ppt', 'ppt-templates'],
    name: 'GD Templates',
    shortDesc:
      'Get editable Resume, CV, Poster, Certificate, Logo, Social Media, Thumbnail, and PPT templates at the lowest price.',
    image: '/images/categories/cat-gd.jpg',
  },
  {
    id: 'personal-portfolio',
    slug: 'portfolio',
    aliases: ['portfolio', 'personal-portfolio', 'ui-templates', 'portfolio-ui'],
    name: 'Portfolio & UI Templates',
    shortDesc:
      'Get responsive portfolio templates and modern UI projects ready to customize at the lowest price.',
    image: '/images/categories/cat-portfolio.jpg',
  },
  {
    id: 'dsa-coding',
    slug: 'dsa',
    aliases: ['dsa', 'dsa-coding'],
    name: 'DSA and Coding Resources',
    shortDesc:
      'Get curated coding practice sheets, top interview questions, and notes at the lowest price.',
    image: '/images/categories/cat-dsa.jpg',
  },
  {
    id: 'ai-products',
    slug: 'ai-products',
    aliases: ['ai', 'ai-products'],
    name: 'AI Products',
    shortDesc:
      'Ready-to-use LLM chatbots, GenAI models, AI automation workflows, RAG assistants, and ML tools built for students.',
    image: '/images/categories/cat-ai-products.jpg',
  },
];

export function findStoreCategory(slugOrId) {
  const key = String(slugOrId || '').trim().toLowerCase();
  if (!key) return null;
  return (
    CATEGORIES.find(
      (c) =>
        c.slug === key ||
        c.id === key ||
        (Array.isArray(c.aliases) && c.aliases.includes(key))
    ) || null
  );
}

export const CUSTOM_TEMPLATE_CATEGORIES = [
  {
    id: 'graphic-design',
    name: 'Graphic Design',
    shortDesc:
      'Work directly with campus designers for custom logos, PPT decks, event posters, resumes, CVs, and thumbnails.',
    image: '/images/categories/cat-custom-gd.jpg',
    filters: [
      'Logo Design',
      'PPT Design',
      'Poster Design',
      'Resume Design',
      'CV Design',
      'Thumbnail Design',
    ],
  },
  {
    id: 'website-design',
    name: 'Website Design',
    shortDesc:
      'Collaborate with student developers on frontend UI designs, custom portfolios, MERN apps, Python, and Java full-stack sites.',
    image: '/images/categories/cat-custom-web.jpg',
    filters: [
      'Frontend UI Design',
      'Custom Portfolio',
      'Full Stack Websites (MERN)',
      'Fullstack Websites (Python)',
      'Java Full Stack Website',
    ],
  },
  {
    id: 'video-editing',
    name: 'Video Editing',
    shortDesc:
      'Hire campus video editors for reels, fest aftermovies, hackathon demos, YouTube edits, and motion graphics.',
    image: '/images/categories/cat-custom-video.jpg',
    filters: [
      'Reels & Short-Form Editing',
      'Fest & Event Aftermovies',
      'Hackathon & Demo Videos',
      'YouTube Video Editing',
      'Motion Graphics & Intros',
    ],
  },
  {
    id: 'ai-models',
    name: 'Design Your Own AI Model',
    shortDesc:
      'Work with student ML engineers to build custom AI models, RAG chatbots, and computer vision or NLP pipelines.',
    image: '/images/categories/cat-custom-ai.jpg',
    filters: [
      'Custom ML & Prediction Models',
      'LLM & RAG Chatbots',
      'Computer Vision & NLP',
    ],
  },
  {
    id: 'app-development',
    name: 'App Development',
    shortDesc:
      'Hire campus app developers for Android, iOS, Flutter, React Native, mobile UI/UX, and full-stack backend-connected mobile apps.',
    image: '/images/categories/cat-custom-app.jpg',
    filters: [
      'App UI/UX & Frontend',
      'Flutter App Development',
      'React Native Apps',
      'Android App (Kotlin / Java)',
      'iOS App (SwiftUI)',
      'App Backend & APIs (Firebase / Node / Supabase)',
      'Full Stack Mobile Apps',
    ],
  },
];

export const CUSTOM_SKILL_TO_CATEGORY = {
  'Logo Design': 'graphic-design',
  'PPT Design': 'graphic-design',
  'Poster Design': 'graphic-design',
  'Resume Design': 'graphic-design',
  'CV Design': 'graphic-design',
  'Thumbnail Design': 'graphic-design',
  'Frontend UI Design': 'website-design',
  'Custom Portfolio': 'website-design',
  'Full Stack Websites (MERN)': 'website-design',
  'Fullstack Websites (Python)': 'website-design',
  'Java Full Stack Website': 'website-design',
  'Video Editing': 'video-editing',
  'Reels & Short-Form Editing': 'video-editing',
  'Fest & Event Aftermovies': 'video-editing',
  'Hackathon & Demo Videos': 'video-editing',
  'YouTube Video Editing': 'video-editing',
  'Motion Graphics & Intros': 'video-editing',
  'Design Your Own AI Model': 'ai-models',
  'Custom ML & Prediction Models': 'ai-models',
  'LLM & RAG Chatbots': 'ai-models',
  'Computer Vision & NLP': 'ai-models',
  'App Development': 'app-development',
  'App UI/UX & Frontend': 'app-development',
  'Flutter App Development': 'app-development',
  'React Native Apps': 'app-development',
  'Android App (Kotlin / Java)': 'app-development',
  'iOS App (SwiftUI)': 'app-development',
  'App Backend & APIs (Firebase / Node / Supabase)': 'app-development',
  'Full Stack Mobile Apps': 'app-development',
};

export const FREELANCER_DOMAIN_OPTIONS = [
  {
    id: 'graphic-design',
    domain: 'Graphic Design',
    hint: 'Logos, PPT decks, posters, resumes, CVs & thumbnails',
    specialists: [
      'Logo Design',
      'PPT Design',
      'Poster Design',
      'Resume Design',
      'CV Design',
      'Thumbnail Design',
    ],
  },
  {
    id: 'website-design',
    domain: 'Website Design',
    hint: 'Frontend UI sites, portfolios, MERN, Python & Java web apps',
    specialists: [
      'Frontend UI Design',
      'Custom Portfolio',
      'Full Stack Websites (MERN)',
      'Fullstack Websites (Python)',
      'Java Full Stack Website',
    ],
  },
  {
    id: 'video-editing',
    domain: 'Video Editing',
    hint: 'Reels, fest aftermovies, demo cuts & motion edits',
    specialists: [
      'Reels & Short-Form Editing',
      'Fest & Event Aftermovies',
      'Hackathon & Demo Videos',
      'YouTube Video Editing',
      'Motion Graphics & Intros',
    ],
  },
  {
    id: 'ai-models',
    domain: 'Design Your Own AI Model',
    hint: 'Custom ML models, RAG chatbots & computer vision / NLP',
    specialists: [
      'Custom ML & Prediction Models',
      'LLM & RAG Chatbots',
      'Computer Vision & NLP',
    ],
  },
  {
    id: 'app-development',
    domain: 'App Development',
    hint: 'Android, iOS, Flutter, React Native, UI/UX & mobile APIs',
    specialists: [
      'App UI/UX & Frontend',
      'Flutter App Development',
      'React Native Apps',
      'Android App (Kotlin / Java)',
      'iOS App (SwiftUI)',
      'App Backend & APIs (Firebase / Node / Supabase)',
      'Full Stack Mobile Apps',
    ],
  },
];

export const CUSTOM_DOMAIN_TO_CATEGORY = {
  'graphic design': 'graphic-design',
  'website design': 'website-design',
  'video editing': 'video-editing',
  'design your own ai model': 'ai-models',
  'app development': 'app-development',
};

export const CUSTOM_SKILL_PATTERNS = [
  [/\blogo\b|brand/i, 'Logo Design'],
  [/\bppt\b|deck|slide|presentation/i, 'PPT Design'],
  [/poster|flyer|banner/i, 'Poster Design'],
  [/resume/i, 'Resume Design'],
  [/\bcv\b/i, 'CV Design'],
  [/thumbnail/i, 'Thumbnail Design'],
  [/ui\/ux|figma|frontend/i, 'Frontend UI Design'],
  [/portfolio/i, 'Custom Portfolio'],
  [/mern|pern|next\.?js|react(?!\s*native)/i, 'Full Stack Websites (MERN)'],
  [/python|django|fastapi|streamlit/i, 'Fullstack Websites (Python)'],
  [/spring\s*boot|java\s*full\s*stack|jsp|servlet/i, 'Java Full Stack Website'],
  [/video|reel|aftermovie|premiere|editing/i, 'Video Editing'],
  [
    /flutter|react\s*native|android|kotlin|swiftui|\bios\b|mobile\s*app|app\s*dev/i,
    'App Development',
  ],
  [
    /\bai\b|\bml\b|machine learning|deep learning|llm|rag|chatbot|neural|nlp|computer vision|pytorch|tensorflow/i,
    'Design Your Own AI Model',
  ],
];

export const DSA_FILTER_GROUPS = [
  {
    id: 'languages',
    label: 'Languages',
    subs: [
      { id: 'python', label: 'Python' },
      { id: 'c', label: 'C' },
      { id: 'cpp', label: 'C++' },
      { id: 'js', label: 'JavaScript' },
      { id: 'java', label: 'Java' },
    ],
  },
  {
    id: 'frontend',
    label: 'Frontend (Webdev)',
    subs: [
      { id: 'html', label: 'HTML' },
      { id: 'css', label: 'CSS' },
      { id: 'react', label: 'React' },
      { id: 'nextjs', label: 'Next.js' },
      { id: 'tailwind', label: 'Tailwind' },
      { id: 'python-frontend', label: 'Python Frontend' },
    ],
  },
  {
    id: 'backend',
    label: 'Backend (Webdev)',
    subs: [
      { id: 'node', label: 'Node.js' },
      { id: 'express', label: 'Express / NestJS' },
      { id: 'java', label: 'Java' },
      { id: 'python', label: 'Python' },
      { id: 'go', label: 'Go (Golang)' },
      { id: 'php', label: 'PHP / Laravel' },
      { id: 'dotnet', label: 'C# / .NET' },
      { id: 'apis', label: 'REST & GraphQL' },
    ],
  },
  {
    id: 'appFrontend',
    label: 'App Development (Frontend)',
    subs: [
      { id: 'react-native', label: 'React Native' },
      { id: 'flutter', label: 'Flutter' },
      { id: 'kotlin-ui', label: 'Kotlin / Android UI' },
      { id: 'swiftui', label: 'SwiftUI (iOS)' },
      { id: 'app-ui', label: 'Mobile UI & Navigation' },
    ],
  },
  {
    id: 'appBackend',
    label: 'App Development (Backend)',
    subs: [
      { id: 'firebase', label: 'Firebase & Firestore' },
      { id: 'node-app', label: 'Node.js Mobile APIs' },
      { id: 'supabase', label: 'Supabase' },
      { id: 'java-app', label: 'Java Mobile API' },
      { id: 'fastapi-app', label: 'Python FastAPI' },
    ],
  },
  {
    id: 'dataAnalytics',
    label: 'Data Analytics',
    subs: [
      { id: 'python-da', label: 'Python for DA' },
      { id: 'sql-da', label: 'SQL for DA' },
      { id: 'powerbi-da', label: 'Power BI for DA' },
      { id: 'dataviz-da', label: 'Data Visualisations for DA' },
      { id: 'pandas-numpy', label: 'Pandas & NumPy' },
      { id: 'da-interview', label: 'DA Interview Prep' },
    ],
  },
  {
    id: 'devops',
    label: 'DevOps',
    subs: [
      { id: 'docker', label: 'Docker' },
      { id: 'kubernetes', label: 'Kubernetes' },
      { id: 'cicd', label: 'CI/CD' },
      { id: 'linux-git', label: 'Linux & Git' },
      { id: 'aws', label: 'AWS & Cloud' },
    ],
  },
  {
    id: 'database',
    label: 'Master DB Operations',
    subs: [
      { id: 'sql', label: 'SQL' },
      { id: 'mongodb', label: 'MongoDB' },
    ],
  },
  {
    id: 'interview',
    label: 'Interview Preparations',
    subs: [
      { id: 'mern', label: 'MERN' },
      { id: 'devops', label: 'DevOps' },
      { id: 'cs-core', label: 'CS Core Prep' },
      { id: 'java-fullstack', label: 'Java Full Stack' },
      { id: 'python-fullstack', label: 'Python Full Stack' },
      { id: 'dsa-sheets', label: 'DSA Sheets' },
    ],
  },
];

export const STREAM_OPTIONS = ['B.Tech', 'M.Tech', 'Other'];

export const BTECH_BRANCH_OPTIONS = [
  'Computer Science and Engineering (CSE)',
  'Information Technology (IT)',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electronics and Communication Engineering (ECE)',
  'Electrical and Electronics Engineering (EEE)',
  'Electrical Engineering (EE)',
  'Artificial Intelligence and Machine Learning (AI & ML)',
  'Artificial Intelligence and Data Science (AI & DS)',
  'Chemical Engineering',
  'Biotechnology',
  'Aerospace Engineering',
  'Automobile Engineering',
  'Agricultural Engineering',
  'Biomedical Engineering',
  'Mechatronics Engineering',
  'Robotics and Automation',
  'Mining Engineering',
  'Production Engineering',
  'Metallurgical Engineering',
  'Other',
];

export const MTECH_BRANCH_OPTIONS = [
  'Computer Science and Engineering',
  'Artificial Intelligence and Machine Learning',
  'Data Science',
  'Information Technology',
  'Cyber Security',
  'Software Engineering',
  'VLSI Design',
  'Embedded Systems',
  'Electronics and Communication Engineering',
  'Electrical Engineering',
  'Power Systems',
  'Power Electronics',
  'Mechanical Engineering',
  'Structural Engineering',
  'Transportation Engineering',
  'Geotechnical Engineering',
  'Thermal Engineering',
  'Manufacturing Engineering',
  'Robotics and Automation',
  'Biotechnology',
  'Chemical Engineering',
  'Environmental Engineering',
  'Aerospace Engineering',
  'Mechatronics',
  'Other',
];

export const BTECH_YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Other',
];

export const MTECH_YEAR_OPTIONS = ['1st Year', '2nd Year', 'Other'];

export function getBranchOptionsForStream(stream) {
  if (stream === 'M.Tech') return MTECH_BRANCH_OPTIONS;
  if (stream === 'B.Tech') return BTECH_BRANCH_OPTIONS;
  return ['Other'];
}

export function getYearOptionsForStream(stream) {
  if (stream === 'M.Tech') return MTECH_YEAR_OPTIONS;
  if (stream === 'B.Tech') return BTECH_YEAR_OPTIONS;
  return ['Other'];
}

export const BRANCH_OPTIONS = BTECH_BRANCH_OPTIONS;
export const YEAR_OPTIONS = BTECH_YEAR_OPTIONS;
export const FREELANCER_STATUS_OPTIONS = [
  'On Campus',
  'In Class',
  'Available Online',
];
export const FREELANCER_RESPONSE_OPTIONS = ['~10m', '~15m', '~20m', '~30m'];
