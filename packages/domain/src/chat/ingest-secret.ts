import type { TextBound } from '../text-bound'

export const INGEST_SECRET_NAME: TextBound = {
    field: 'ingestSecretName',
    maxLength: 60,
    required: true,
}
