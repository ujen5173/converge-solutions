import { defineArrayMember, defineField, defineType } from 'sanity'

/** Singleton — Strapi single type `careers-page` (_id: "careersPage") */
export default defineType({
  name: 'careersPage',
  title: 'Careers Page',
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
      name: 'cultureTitle',
      title: 'Culture Title',
      type: 'string',
    }),
    defineField({
      name: 'cultureValues',
      title: 'Culture Values',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'benefitsTitle',
      title: 'Benefits Title',
      type: 'string',
    }),
    defineField({
      name: 'benefits',
      title: 'Benefits',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'hiringTitle',
      title: 'Hiring Title',
      type: 'string',
    }),
    defineField({
      name: 'hiringSteps',
      title: 'Hiring Steps',
      type: 'array',
      of: [defineArrayMember({ type: 'processStep' })],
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
      return { title: 'Careers Page', subtitle: title }
    },
  },
})
