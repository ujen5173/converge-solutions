import { defineField, defineType } from 'sanity'

/**
 * Strapi collection type `faq-item` (_id: "faqItem-<strapiId>").
 * `category` is a free-text grouping label — deliberately not a reference (PLAN.md §6.4).
 */
export default defineType({
  name: 'faqItem',
  title: 'FAQ Item',
  type: 'document',
  fields: [
    defineField({
      name: 'question',
      title: 'Question',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'answer',
      title: 'Answer',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      description: 'Free-text grouping label, not a reference to the Category type.',
    }),
    defineField({
      name: 'order',
      title: 'Order',
      type: 'number',
    }),
  ],
  preview: {
    select: { title: 'question', subtitle: 'category' },
  },
})
