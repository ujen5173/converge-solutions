import { defineField, defineType } from 'sanity'

/** Singleton — Strapi single type `privacy-policy` (_id: "privacyPolicy") */
export default defineType({
  name: 'privacyPolicy',
  title: 'Privacy Policy',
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
      return { title: title || 'Privacy Policy', subtitle }
    },
  },
})
