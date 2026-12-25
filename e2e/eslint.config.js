import { config } from '@looney/eslint-config/base'

/** @type {import("eslint").Linter.Config[]} */
export default [
    ...config,
    { ignores: ['test-results/**', 'playwright-report/**'] },
    {
        // Turbo never runs the suite.
        rules: { 'turbo/no-undeclared-env-vars': 'off' },
    },
]
