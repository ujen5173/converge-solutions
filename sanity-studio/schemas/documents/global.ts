import { defineField, defineType } from 'sanity'

/**
 * The social URL fields stay `type: 'string'` (they are plain strings in Strapi), so
 * `Rule.uri()` — which only exists on `UrlRule` — is not available. This reproduces the
 * same http/https constraint PLAN.md §3 asks for, without changing the field type.
 */
const httpUrl = (value: string | undefined): true | string => {
  if (!value) return true
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
      ? true
      : 'Must be an http or https URL'
  } catch {
    return 'Must be a valid URL'
  }
}

/** Singleton — Strapi single type `global` (_id: "global") */
export default defineType({
  name: 'global',
  title: 'Global Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'siteName',
      title: 'Site Name',
      type: 'string',
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string',
      validation: (Rule) =>
        Rule.regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
          name: 'email',
          invert: false,
        }).error('Must be a valid email address'),
    }),
    defineField({
      name: 'phone',
      title: 'Phone',
      type: 'string',
    }),
    defineField({
      name: 'address',
      title: 'Address',
      type: 'string',
    }),
    defineField({
      name: 'linkedinUrl',
      title: 'LinkedIn URL',
      type: 'string',
      validation: (Rule) => Rule.custom(httpUrl),
    }),
    defineField({
      name: 'twitterUrl',
      title: 'Twitter URL',
      type: 'string',
      validation: (Rule) => Rule.custom(httpUrl),
    }),
    defineField({
      name: 'githubUrl',
      title: 'GitHub URL',
      type: 'string',
      validation: (Rule) => Rule.custom(httpUrl),
    }),
    defineField({
      name: 'mapEmbedUrl',
      title: 'Map Embed URL',
      type: 'text',
      rows: 2,
      description: 'Google Maps iframe src.',
    }),
    defineField({
      name: 'footerText',
      title: 'Footer Text',
      type: 'text',
      rows: 3,
    }),
  ],
  preview: {
    select: { title: 'siteName', subtitle: 'tagline' },
    prepare({ title, subtitle }) {
      return { title: title || 'Global Settings', subtitle }
    },
  },
})
