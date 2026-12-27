'use client'

import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { apiVersion, dataset, projectId } from './sanity/env'
import { PRIVATE_TYPES } from './lib/private-ids'
import { schemaTypes } from './sanity/schemaTypes'
import { structure } from './sanity/structure'
import { RsvpTool } from './sanity/tools/RsvpTool'

/** The Studio gives new and duplicated documents a public ID, so these are only created by our own code. */
const SINGLE = ['siteSettings', 'privateSettings']
const isPrivate = (type: string) => (PRIVATE_TYPES as readonly string[]).includes(type)

export default defineConfig({
  basePath: '/studio',
  title: 'Our Wedding',
  projectId: projectId || 'placeholder',
  dataset,
  schema: {
    types: schemaTypes,
    // Not in "create new": settings are single documents; families are added from the RSVPs tab
    templates: (templates) => templates.filter((t) => !SINGLE.includes(t.schemaType) && !isPrivate(t.schemaType)),
  },
  document: {
    actions: (actions, ctx) => {
      if (SINGLE.includes(ctx.schemaType)) return actions.filter((a) => a.action !== 'duplicate' && a.action !== 'delete')
      return isPrivate(ctx.schemaType) ? actions.filter((a) => a.action !== 'duplicate') : actions
    },
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
  tools: (prev) => [...prev, { name: 'rsvps', title: 'RSVPs', component: RsvpTool }],
})
