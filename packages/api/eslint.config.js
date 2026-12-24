import { config } from '@looney/eslint-config/base'

/** @type {import("eslint").Linter.Config[]} */
export default [...config, { ignores: ['convex/_generated/**'] }]
