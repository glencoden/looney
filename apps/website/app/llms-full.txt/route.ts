import { llmsFullText, textResponse } from '@/lib/seo/llms'
import { readSiteData } from '@/lib/site-data'

export const dynamic = 'force-static'
export const revalidate = 60

export async function GET() {
    return textResponse(llmsFullText('de', await readSiteData()))
}
