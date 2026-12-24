import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { parseWebAddress } from '@looney/domain/event'
import { moveBefore } from '@looney/domain/ordering'
import type { OptimisticLocalStore } from 'convex/browser'
import { useAction, useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import { changeQuery, useAuthenticatedQuery } from '../../../shared/convex'
import { refusalOfLogo } from '../lib/logo-file'

export type Reference = FunctionReturnType<
    typeof api.site.reference.list
>[number]

/** In the website's order. Undefined while loading. */
export function useReferences(): Reference[] | undefined {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.site.reference.list, {
        organizationId: organization._id,
    })
}

function changeList(
    store: OptimisticLocalStore,
    organizationId: Id<'organization'>,
    change: (references: Reference[]) => Reference[]
) {
    changeQuery(store, api.site.reference.list, { organizationId }, change)
}

/** Renaming, linking and moving show before the server confirms them. */
export function useReferenceActs() {
    const { organization } = useMembership()
    const organizationId = organization._id
    const generateUploadUrl = useMutation(
        api.site.reference.generateLogoUploadUrl
    )
    const addUploaded = useAction(api.site.reference.add)
    const replaceWithUploaded = useAction(api.site.reference.replaceLogo)
    const removeById = useMutation(api.site.reference.remove)
    const update = useMutation(api.site.reference.update).withOptimisticUpdate(
        (store, { organizationId, referenceId, name, url }) =>
            changeList(store, organizationId, (references) =>
                references.map((reference) =>
                    reference._id === referenceId
                        ? {
                              ...reference,
                              name: name ?? reference.name,
                              // Null for what the server will refuse.
                              url:
                                  parseWebAddress(url ?? reference.url) ??
                                  reference.url,
                          }
                        : reference
                )
            )
    )
    const moveById = useMutation(api.site.reference.move).withOptimisticUpdate(
        (store, { organizationId, referenceId, beforeReferenceId }) =>
            changeList(store, organizationId, (references) => {
                const byId = new Map(
                    references.map((reference) => [reference._id, reference])
                )

                return moveBefore(
                    [...byId.keys()],
                    referenceId,
                    beforeReferenceId
                ).flatMap((id) => byId.get(id) ?? [])
            })
    )

    async function upload(file: File): Promise<Id<'_storage'>> {
        const refusal = refusalOfLogo(file)

        if (refusal) {
            throw refusal
        }

        const response = await fetch(
            await generateUploadUrl({ organizationId }),
            {
                method: 'POST',
                headers: { 'Content-Type': file.type },
                body: file,
            }
        )

        if (!response.ok) {
            throw new Error(`The upload was answered with ${response.status}`)
        }

        const { storageId } = (await response.json()) as {
            storageId: Id<'_storage'>
        }

        return storageId
    }

    return {
        add: async (logo: File, given: { name: string; url: string }) =>
            addUploaded({
                organizationId,
                ...given,
                uploadId: await upload(logo),
            }),
        replaceLogo: async (referenceId: Id<'reference'>, logo: File) =>
            replaceWithUploaded({
                organizationId,
                referenceId,
                uploadId: await upload(logo),
            }),
        change: (
            referenceId: Id<'reference'>,
            change: { name: string } | { url: string }
        ) => update({ organizationId, referenceId, ...change }),
        move: (
            referenceId: Id<'reference'>,
            beforeReferenceId: Id<'reference'> | null
        ) => moveById({ organizationId, referenceId, beforeReferenceId }),
        remove: (referenceId: Id<'reference'>) =>
            removeById({ organizationId, referenceId }),
    }
}
