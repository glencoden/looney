import { config } from '@looney/eslint-config/base'

/** @type {import("eslint").Linter.Config[]} */
export default [
    ...config,
    { ignores: ['convex/_generated/**'] },
    {
        // Convex reads these from the deployment, never from the build.
        rules: { 'turbo/no-undeclared-env-vars': 'off' },
    },
    {
        files: ['convex/**/*.ts'],
        ignores: ['convex/lib/**', 'convex/auth.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: ['**/_generated/server'],
                            importNames: ['query', 'mutation'],
                            message:
                                'Build public functions with the builders in convex/lib/functions.ts, which authorize the caller.',
                        },
                    ],
                },
            ],
        },
    },
]
