import { defineField, defineType } from 'sanity'

/** Strapi component: shared.feature */
export default defineType({
  name: 'feature',
  title: 'Feature',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'icon',
      title: 'Icon',
      type: 'string',
      description: 'lucide-react icon name, resolved dynamically by the frontend.',
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'description' },
  },
})
