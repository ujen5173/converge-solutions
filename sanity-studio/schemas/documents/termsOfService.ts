import { defineField, defineType } from 'sanity'

/** Singleton — Strapi single type `terms-of-service` (_id: "termsOfService") */
export default defineType({
  name: 'termsOfService',
  title: 'Terms of Service',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
    }),
    defineField({
      name: 'updatedDate',
      title: 'Updated Date',
      type: 'date',
      options: { dateFormat: 'YYYY-MM-DD' },
    }),
    defineField({
      name: 'content',
      title: 'Content',
      type: 'blockContent',
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'updatedDate' },
    prepare({ title, subtitle }) {
      return { title: title || 'Terms of Service', subtitle }
    },
  },
})
