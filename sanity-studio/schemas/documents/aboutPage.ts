import { defineArrayMember, defineField, defineType } from 'sanity'

/** Singleton — Strapi single type `about-page` (_id: "aboutPage") */
export default defineType({
  name: 'aboutPage',
  title: 'About Page',
  type: 'document',
  fields: [
    defineField({
      name: 'heroTitle',
      title: 'Hero Title',
      type: 'string',
    }),
    defineField({
      name: 'heroText',
      title: 'Hero Text',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'storyTitle',
      title: 'Story Title',
      type: 'string',
    }),
    defineField({
      name: 'storyText',
      title: 'Story Text',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'globalTitle',
      title: 'Global Title',
      type: 'string',
    }),
    defineField({
      name: 'globalText',
      title: 'Global Text',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'milestonesTitle',
      title: 'Milestones Title',
      type: 'string',
    }),
    defineField({
      name: 'milestones',
      title: 'Milestones',
      type: 'array',
      of: [defineArrayMember({ type: 'milestone' })],
    }),
    defineField({
      name: 'valuesTitle',
      title: 'Values Title',
      type: 'string',
    }),
    defineField({
      name: 'values',
      title: 'Values',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'team',
      title: 'Team',
      type: 'array',
      of: [defineArrayMember({ type: 'teamMember' })],
    }),
    defineField({
      name: 'stats',
      title: 'Stats',
      type: 'array',
      of: [defineArrayMember({ type: 'stat' })],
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
      return { title: 'About Page', subtitle: title }
    },
  },
})
