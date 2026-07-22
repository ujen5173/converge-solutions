import { defineField, defineType } from 'sanity'

/**
 * Strapi collection type `testimonial` (_id: "testimonial-<strapiId>").
 * `authorName` stays a flat string — deliberately not a reference to `author` (PLAN.md §6.4).
 */
export default defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  fields: [
    defineField({
      name: 'quote',
      title: 'Quote',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'authorName',
      title: 'Author Name',
      type: 'string',
    }),
    defineField({
      name: 'authorRole',
      title: 'Author Role',
      type: 'string',
    }),
    defineField({
      name: 'company',
      title: 'Company',
      type: 'string',
    }),
    defineField({
      name: 'featured',
      title: 'Featured',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'order',
      title: 'Order',
      type: 'number',
    }),
  ],
  preview: {
    select: { title: 'authorName', subtitle: 'company', description: 'quote' },
    prepare({ title, subtitle, description }) {
      return { title: title || description, subtitle }
    },
  },
})
