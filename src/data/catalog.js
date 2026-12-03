// Catalog metadata only. Learning content is owned by its roadmap.
export const mainTracks = [
  {
    id: 'frontend',
    title: 'Frontend Development',
    description: 'Build responsive interfaces with HTML, CSS, JavaScript, Bootstrap, and React — from first page to interactive apps.',
    level: 'beginner',
    kind: 'roadmap',
    roadmapId: 'frontend',
    stageCount: 7
  },
  {
    id: 'software-engineering',
    title: 'Software Engineering',
    description: 'Learn how real products are planned, versioned, tested, and shipped as a team.',
    level: 'beginner',
    kind: 'roadmap',
    roadmapId: 'software-engineering',
    stageCount: 10
  },
  {
    id: 'backend',
    title: 'Backend Development',
    description: 'Design APIs, store data, and handle auth so clients can trust the server.',
    level: 'beginner',
    kind: 'category',
    legacyRoadmapId: 'backend',
    stageCount: 6,
    specializations: [
      {
        roadmapId: 'backend-python',
        slug: 'python',
        title: 'Python Backend',
        status: 'active'
      },
      {
        roadmapId: 'backend-nodejs',
        slug: 'nodejs',
        title: 'Node.js Backend',
        status: 'active'
      },
      {
        roadmapId: 'backend-java',
        slug: 'java',
        title: 'Java / Spring Boot',
        status: 'active'
      },
      {
        roadmapId: 'backend-csharp',
        slug: 'csharp',
        title: 'C# / ASP.NET Core',
        status: 'active'
      },
      {
        roadmapId: 'backend-php',
        slug: 'php',
        title: 'PHP / Laravel',
        status: 'active'
      },
      {
        roadmapId: 'backend-go',
        slug: 'go',
        title: 'Go Backend',
        status: 'active'
      }
    ]
  },
  {
    id: 'data-analysis',
    title: 'Data Analysis',
    description: 'Clean datasets, explore patterns, and present findings others can act on.',
    level: 'beginner',
    kind: 'category',
    legacyRoadmapId: 'data-analysis',
    stageCount: 4,
    specializations: [
      {
        roadmapId: 'data-analysis-python',
        slug: 'python',
        title: 'Python-Based Data Analysis',
        status: 'active'
      },
      {
        roadmapId: 'data-analysis-bi',
        slug: 'bi',
        title: 'BI & Dashboarding',
        status: 'active'
      },
      {
        roadmapId: 'data-analysis-business',
        slug: 'business',
        title: 'Business & Product Analytics',
        status: 'active'
      },
      {
        roadmapId: 'data-analysis-engineering',
        slug: 'engineering',
        title: 'Data Engineering',
        status: 'active'
      }
    ]
  },
  {
    id: 'ui-ux',
    title: 'UI/UX Design',
    description: 'Research users, structure flows, and design interfaces that feel clear and intentional.',
    level: 'beginner',
    kind: 'roadmap',
    roadmapId: 'ui-ux',
    stageCount: 3
  },
  {
    id: 'mobile-flutter',
    title: 'Mobile Development (Flutter)',
    description: 'Build cross-platform mobile UIs with Flutter widgets, navigation, and state.',
    level: 'beginner',
    kind: 'roadmap',
    roadmapId: 'mobile-flutter',
    stageCount: 7
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity',
    description: 'Learn core security concepts: threats, hardening, and defensive thinking for beginners.',
    level: 'beginner',
    kind: 'roadmap',
    roadmapId: 'cybersecurity',
    stageCount: 4
  },
  {
    id: 'networking',
    title: 'Networking',
    description: 'Understand how devices talk: models, addressing, routing, and troubleshooting basics.',
    level: 'beginner',
    kind: 'category',
    legacyRoadmapId: 'networking',
    stageCount: 4,
    specializations: [
      { roadmapId: 'networking-foundation', slug: 'foundation', title: 'Networking Foundation', status: 'active',
        description: 'Recommended starting roadmap. You can also start any specialization directly.' },
      { roadmapId: 'networking-ccna', slug: 'ccna', title: 'CCNA', status: 'active' },
      { roadmapId: 'networking-ccnp-encor', slug: 'ccnp-encor', title: 'CCNP ENCOR', status: 'active' },
      { roadmapId: 'networking-ccnp-route', slug: 'ccnp-route', title: 'CCNP ROUTE', status: 'active' },
      { roadmapId: 'networking-ccnp-scor', slug: 'ccnp-scor', title: 'CCNP SCOR', status: 'active' },
      { roadmapId: 'networking-mcsa', slug: 'mcsa', title: 'MCSA', status: 'active' }
    ]
  }
]
