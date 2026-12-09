import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const metadata = {
  title: z.string(),
  meta: z.array(z.record(z.string())),
  canonical: z.string().url(),
};
const block = z.object({
  t: z.enum(['toc', 'h2', 'p', 'ul', 'ol', 'note', 'table', 'faq', 'sources']),
  id: z.string().optional(),
  title: z.string().optional(),
  text: z.string().optional(),
  html: z.string().optional(),
  items: z.array(z.unknown()).optional(),
  links: z.array(z.object({ href: z.string(), label: z.string() })).optional(),
  disclaimer: z.string().optional(),
  plain: z.string().optional(),
});
export const collections = {
  guideHubs: defineCollection({
    loader: glob({ pattern: 'hub.json', base: './src/content' }),
    schema: z.object({ ...metadata,
      structured: z.array(z.unknown()),
      hero: z.object({ attrs: z.record(z.string()), heading: z.string(), description: z.string() }),
      groups: z.array(z.object({ id: z.string(), heading: z.string(), intro: z.string(),
        links: z.array(z.object({url:z.string(), number:z.string(), label:z.string()})) })),
    }),
  }),
  guideArticles: defineCollection({
    loader: glob({ pattern: '**/*.json', base: './src/content/guides' }),
    schema: z.object({ ...metadata,
      category: z.object({ id: z.string(), label: z.string(), section: z.string() }),
      tag: z.string(),
      accent: z.string(),
      heading: z.string(),
      description: z.string(),
      publishedAt: z.string(),
      updatedAt: z.string(),
      crumbs: z.array(z.object({ label: z.string(), href: z.string().optional(), current: z.boolean().optional() })),
      callout: z.object({ href: z.string(), ariaLabel: z.string(), emoji: z.string(), title: z.string(), sub: z.string() }).optional(),
      lead: z.string(),
      blocks: z.array(block),
      related: z.object({ heading: z.string(), links: z.array(z.object({ href: z.string(), label: z.string() })) }),
    }),
  }),
};
