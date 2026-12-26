import { config } from '@looney/eslint-config/base'

/** @type {import("eslint").Linter.Config[]} */
export default [
    ...config,
    {
        // Run by hand, never by turbo.
        files: ['evals/**'],
        rules: { 'turbo/no-undeclared-env-vars': 'off' },
    },
]
