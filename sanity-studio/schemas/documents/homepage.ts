import { defineArrayMember, defineField, defineType } from 'sanity'

/** Singleton — Strapi single type `homepage` (_id: "homepage") */
export default defineType({
  name: 'homepage',
  title: 'Homepage',
  type: 'document',
  fields: [
    defineField({
      name: 'heroEyebrow',
      title: 'Hero Eyebrow',
      type: 'string',
    }),
    defineField({
      name: 'heroTitle',
      title: 'Hero Title',
      type: 'string',
    }),
    defineField({
      name: 'heroSubtitle',
      title: 'Hero Subtitle',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'missionTitle',
      title: 'Mission Title',
      type: 'string',
    }),
    defineField({
      name: 'missionText',
      title: 'Mission Text',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'stats',
      title: 'Stats',
      type: 'array',
      of: [defineArrayMember({ type: 'stat' })],
    }),
    defineField({
      name: 'processTitle',
      title: 'Process Title',
      type: 'string',
    }),
    defineField({
      name: 'processSteps',
      title: 'Process Steps',
      type: 'array',
      of: [defineArrayMember({ type: 'processStep' })],
    }),
    defineField({
      name: 'industriesTitle',
      title: 'Industries Title',
      type: 'string',
    }),
    defineField({
      name: 'industries',
      title: 'Industries',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'whyUsTitle',
      title: 'Why Us Title',
      type: 'string',
    }),
    defineField({
      name: 'whyUs',
      title: 'Why Us',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
    }),
  ],
  preview: {
    select: { title: 'heroTitle' },
    prepare({ title }) {
      return { title: 'Homepage', subtitle: title }
    },
  },
})
