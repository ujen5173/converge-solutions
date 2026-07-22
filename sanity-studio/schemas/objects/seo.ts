import { defineField, defineType } from 'sanity'

/** Strapi component: shared.seo */
export default defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  fields: [
    defineField({
      name: 'metaTitle',
      title: 'Meta Title',
      type: 'string',
    }),
    defineField({
      name: 'metaDescription',
      title: 'Meta Description',
      type: 'text',
      rows: 3,
    }),
  ],
  preview: {
    select: { title: 'metaTitle', subtitle: 'metaDescription' },
  },
})
