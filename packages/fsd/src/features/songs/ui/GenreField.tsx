import { SONG_GENRE } from '@looney/domain/catalog'
import {
    Autocomplete,
    AutocompleteContent,
    AutocompleteInput,
    AutocompleteItem,
} from '@looney/ui/components/autocomplete'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { useId } from 'react'
import { matchesSearch } from '../../../shared/ui'

export function GenreField({
    value,
    genres,
    onValueChange,
}: {
    value: string
    /** The ones in use, offered as suggestions. */
    genres: string[]
    onValueChange: (genre: string) => void
}) {
    const id = useId()

    return (
        <Field>
            <FieldLabel htmlFor={id}>Genre</FieldLabel>
            <Autocomplete
                items={genres}
                value={value}
                onValueChange={onValueChange}
                openOnInputClick
                // A finished genre offers all the others in its place.
                filter={(genre: string, typed) =>
                    genres.includes(typed) || matchesSearch(genre, typed)
                }
            >
                <AutocompleteInput
                    id={id}
                    autoComplete="off"
                    maxLength={SONG_GENRE.maxLength}
                    required={SONG_GENRE.required}
                />
                <AutocompleteContent>
                    {(genre: string) => (
                        <AutocompleteItem key={genre} value={genre}>
                            {genre}
                        </AutocompleteItem>
                    )}
                </AutocompleteContent>
            </Autocomplete>
        </Field>
    )
}
