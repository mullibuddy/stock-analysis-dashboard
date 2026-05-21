// lib/anthropic.ts
import Anthropic from '@anthropic-ai/sdk'

// SDK reads process.env.ANTHROPIC_API_KEY automatically.
// Do NOT add NEXT_PUBLIC_ prefix to ANTHROPIC_API_KEY in .env.local.
// This file is server-side only — never import in "use client" components.
export const anthropic = new Anthropic()
