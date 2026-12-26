import type { ProjectEntry } from '../content';

export const islands = ['astralith', 'vardiel', 'vigilia'];
export function chartProjects(projects: ProjectEntry[]) {
  return islands.map((slug) => {
    const entry = projects.find((p) => p.data.slug === slug);
    if (!entry) throw new Error(`Missing public island: ${slug}`);
    return entry.data;
  });
}
