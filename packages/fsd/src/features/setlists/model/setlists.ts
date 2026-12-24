import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { moveBefore } from '@looney/domain/ordering'
import type { OptimisticLocalStore } from 'convex/browser'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import { changeQuery, useAuthenticatedQuery } from '../../../shared/convex'

export type Setlist = FunctionReturnType<
    typeof api.catalog.setlist.list
>[number]

/** Newest first. Undefined while loading. */
export function useSetlists(): Setlist[] | undefined {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.catalog.setlist.list, {
        organizationId: organization._id,
    })
}

function changeSetlist(
    store: OptimisticLocalStore,
    {
        organizationId,
        setlistId,
    }: { organizationId: Id<'organization'>; setlistId: Id<'setlist'> },
    change: (setlist: Setlist) => Setlist
) {
    changeQuery(
        store,
        api.catalog.setlist.list,
        { organizationId },
        (setlists) =>
            setlists.map((setlist) =>
                setlist._id === setlistId ? change(setlist) : setlist
            )
    )
}

/** The changes to a setlist that show before the server confirms them. */
export function useSetlistActs() {
    const rename = useMutation(api.catalog.setlist.rename).withOptimisticUpdate(
        (store, args) =>
            changeSetlist(store, args, (setlist) => ({
                ...setlist,
                title: args.title,
            }))
    )
    const setPublic = useMutation(
        api.catalog.setlist.setPublic
    ).withOptimisticUpdate((store, args) =>
        changeSetlist(store, args, (setlist) => ({
            ...setlist,
            isPublic: args.isPublic,
        }))
    )
    const setOnWebsite = useMutation(
        api.catalog.setlist.setOnWebsite
    ).withOptimisticUpdate(
        (store, { organizationId, setlistId, isOnWebsite }) =>
            changeQuery(
                store,
                api.catalog.setlist.list,
                { organizationId },
                (setlists) =>
                    setlists.map((setlist) => ({
                        ...setlist,
                        isOnWebsite:
                            setlist._id === setlistId
                                ? isOnWebsite
                                : setlist.isOnWebsite && !isOnWebsite,
                    }))
            )
    )
    const setSong = useMutation(
        api.catalog.setlist.setSong
    ).withOptimisticUpdate((store, args) =>
        changeSetlist(store, args, (setlist) => {
            const others = setlist.songIds.filter((id) => id !== args.songId)

            return {
                ...setlist,
                songIds: args.isIncluded ? [...others, args.songId] : others,
            }
        })
    )
    const moveSong = useMutation(
        api.catalog.setlist.moveSong
    ).withOptimisticUpdate((store, args) =>
        changeSetlist(store, args, (setlist) => ({
            ...setlist,
            songIds: moveBefore(
                setlist.songIds,
                args.songId,
                args.beforeSongId
            ),
        }))
    )

    return { rename, setPublic, setOnWebsite, setSong, moveSong }
}
