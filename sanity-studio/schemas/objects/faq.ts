import { defineField, defineType } from 'sanity'

/** Strapi component: shared.faq (distinct from the faqItem document type) */
export default defineType({
  name: 'faq',
  title: 'FAQ',
  type: 'object',
  fields: [
    defineField({
      name: 'question',
      title: 'Question',
      type: 'string',
    }),
    defineField({
      name: 'answer',
      title: 'Answer',
      type: 'text',
      rows: 4,
    }),
  ],
  preview: {
    select: { title: 'question', subtitle: 'answer' },
  },
})
