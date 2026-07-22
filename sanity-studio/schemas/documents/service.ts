import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 * Strapi collection type `service` (_id: "service-<strapiId>").
 * Strapi's `projects` field is the inverse side of project → service and is NOT stored here;
 * it is derived at read time with GROQ `references(^._id)` (PLAN.md §6.2).
 */
export default defineType({
  name: 'service',
  title: 'Service',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'icon',
      title: 'Icon',
      type: 'string',
      description: 'lucide-react icon name, resolved dynamically by the frontend.',
    }),
    defineField({
      name: 'order',
      title: 'Order',
      type: 'number',
      description: 'Manual sort key.',
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
    }),
    defineField({
      name: 'excerpt',
      title: 'Excerpt',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'overview',
      title: 'Overview',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'offerings',
      title: 'Offerings',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'benefits',
      title: 'Benefits',
      type: 'array',
      of: [defineArrayMember({ type: 'feature' })],
    }),
    defineField({
      name: 'processSteps',
      title: 'Process Steps',
      type: 'array',
      of: [defineArrayMember({ type: 'processStep' })],
    }),
    defineField({
      name: 'caseStudyTitle',
      title: 'Case Study Title',
      type: 'string',
    }),
    defineField({
      name: 'caseStudySummary',
      title: 'Case Study Summary',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'caseStudyResults',
      title: 'Case Study Results',
      type: 'array',
      of: [defineArrayMember({ type: 'stat' })],
    }),
    defineField({
      name: 'faqs',
      title: 'FAQs',
      type: 'array',
      of: [defineArrayMember({ type: 'faq' })],
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'tagline' },
  },
})
