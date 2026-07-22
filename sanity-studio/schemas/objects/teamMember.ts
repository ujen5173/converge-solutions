import { defineField, defineType } from 'sanity'

/**
 * Strapi component: shared.team-member (used only by about-page.team).
 * This is an OBJECT, not a document — Strapi has no team content type.
 * `userImage` is NEW in Sanity (PLAN.md §7) and is left unset by the migration.
 */
export default defineType({
  name: 'teamMember',
  title: 'Team Member',
  type: 'object',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'string',
    }),
    defineField({
      name: 'bio',
      title: 'Bio',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'funFact',
      title: 'Fun Fact',
      type: 'string',
    }),
    defineField({
      name: 'userImage',
      title: 'User Image',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          description:
            'Describes the image for screen readers and when the image fails to load.',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'caption',
          title: 'Caption',
          type: 'string',
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'role', media: 'userImage' },
  },
})
