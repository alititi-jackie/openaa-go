import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const metadata = {
  title: z.string(),
  meta: z.array(z.record(z.string())),
  canonical: z.string().url(),
  structured: z.array(z.unknown()),
};
export const collections = {
  guideHubs: defineCollection({
    loader: glob({ pattern: 'hub.json', base: './src/content' }),
    schema: z.object({ ...metadata,
      hero: z.object({ attrs: z.record(z.string()), heading: z.string(), description: z.string() }),
      groups: z.array(z.object({ id: z.string(), heading: z.string(), intro: z.string(),
        links: z.array(z.object({url:z.string(), number:z.string(), label:z.string()})) })),
    }),
  }),
  guideArticles: defineCollection({
    loader: glob({ pattern: 'identity.json', base: './src/content' }),
    schema: z.object({ ...metadata, crumbs:z.string(), callout:z.string(), related:z.string(),
      tag:z.string(), heading:z.string(), description:z.string(), blocks:z.array(z.string()) }),
  }),
};
