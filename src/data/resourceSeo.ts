import { creator } from './creatorResources.ts';
import { findResources, type LibraryResource } from './resourceLibrary.ts';

export function resourceStructuredData(origin: string, items: LibraryResource[] = findResources(new URLSearchParams(), [])) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'AI/ML Learning Resources · ML Roadmap',
    description: 'Videos, courses, papers, code and guides organized around the AI/ML and LLM inference curriculum.',
    ...(origin ? { url: new URL('/resources', origin).href } : {}),
    about: ['Machine learning', 'Large language models', 'LLM inference'],
    mainEntity: {
      '@type': 'ItemList',
      name: 'Learning resources',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem', position: index + 1,
        item: {
          '@type': 'CreativeWork', name: item.title, url: item.url,
          description: item.focus, creditText: item.author,
          learningResourceType: item.format, about: item.phase.title,
          ...(item.creator === 'avb' ? {
            author: { '@type': 'Person', name: creator.authorName, url: creator.channelUrl },
            isAccessibleForFree: true,
          } : {}),
        },
      })),
    },
  };
}
