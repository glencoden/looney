import { config } from '@looney/eslint-config/base'

/** @type {import("eslint").Linter.Config[]} */
export default [
    ...config,
    {
        // It reads its environment where it runs, never while it is built.
        rules: { 'turbo/no-undeclared-env-vars': 'off' },
    },
]
