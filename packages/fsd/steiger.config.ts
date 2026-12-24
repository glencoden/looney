import fsd from '@feature-sliced/steiger-plugin'
import { defineConfig } from 'steiger'

const config = defineConfig([
    ...fsd.configs.recommended,
    {
        rules: {
            'fsd/insignificant-slice': 'off',
            'fsd/excessive-slicing': 'off',
        },
    },
])

export default config as ReturnType<typeof defineConfig>
