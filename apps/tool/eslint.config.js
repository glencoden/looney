import { config } from '@looney/eslint-config/react-internal'

/** @type {import("eslint").Linter.Config[]} */
export default [
    ...config,
    {
        // Set by Vite and electron-vite themselves.
        rules: {
            'turbo/no-undeclared-env-vars': [
                'warn',
                {
                    allowList: [
                        '^DEV$',
                        '^ELECTRON_RENDERER_URL$',
                        // Read by electron-builder, outside of turbo.
                        '^CSC_',
                        '^APPLE_',
                    ],
                },
            ],
        },
    },
]
