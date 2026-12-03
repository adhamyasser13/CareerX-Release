// Explicit placements approved for completion credit. Route slugs are not identities.
export const sharedLessons = {
  'foundation-python-functions-v1': {
    youtubeId: 'xB-3-qoTc_c',
    required: ['backend-python', 'python-control'],
    optional: ['data-analysis-python', 'analysis-prepare'],
  },
  'foundation-business-kpis-v1': {
    youtubeId: 'Y7rvx8KJ710',
    required: ['data-analysis-business', 'business-framing'],
    optional: ['data-analysis-bi', 'bi-dax'],
  },
  'foundation-power-query-missing-values-v1': {
    youtubeId: 'kQNQX9bBgSQ',
    required: ['data-analysis-business', 'business-clean'],
    optional: ['data-analysis-bi', 'bi-prepare'],
  },
  'foundation-star-schema-v1': {
    youtubeId: 'i7UAcGtuOlc',
    required: ['data-analysis-business', 'business-model'],
    optional: ['data-analysis-bi', 'bi-dax'],
  },
  'foundation-sql-joins-mvc-v1': {
    youtubeId: 'vIjI9cpACeo',
    required: ['backend-csharp', 'mvc-sql'],
    optional: ['backend-java', 'spring-jpa-rest'],
  },
  'foundation-networking-vlsm-v1': {
    youtubeId: 'I8zDK9GY1BM',
    required: ['networking-foundation', 'ipv4-subnetting'],
    optional: ['networking-ccna', 'cisco-ip-addressing'],
  },
  'foundation-networking-network-protection-v1': {
    youtubeId: 'rwe_TnOoayM',
    required: ['networking-foundation', 'security-fundamentals'],
    optional: ['networking-ccnp-scor', 'security-baseline'],
  },
  'foundation-networking-ospf-lab-v1': {
    youtubeId: '-sEe7tWmRmU',
    required: ['networking-ccna', 'cisco-routing'],
    optional: ['networking-ccnp-encor', 'enterprise-ospf'],
  },
  'foundation-networking-ad-ds-installation-v1': {
    youtubeId: 'WeoRsZ1Wvgk',
    required: ['networking-mcsa', 'active-directory-domains'],
    optional: ['networking-ccnp-scor', 'identity-administration'],
  },
}

export function approvedSharedLessonId(roadmapId, stage, video) {
  const id = video.sharedLessonId
  if (!Object.hasOwn(sharedLessons, id)) return null
  const lesson = sharedLessons[id]
  const placement = stage.videos.includes(video) ? lesson.required
    : stage.optionalVideos?.includes(video) ? lesson.optional : null
  return placement?.[0] === roadmapId && placement[1] === stage.id
    && lesson.youtubeId === video.youtubeId ? id : null
}
