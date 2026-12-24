import type { TextBound } from '../text-bound'

export const SONG_ARTIST: TextBound = {
    field: 'songArtist',
    maxLength: 120,
    required: true,
}

export const SONG_TITLE: TextBound = {
    field: 'songTitle',
    maxLength: 120,
    required: true,
}

export const SONG_GENRE: TextBound = {
    field: 'songGenre',
    maxLength: 60,
    required: true,
}

export const SONG_LYRICS: TextBound = {
    field: 'songLyrics',
    maxLength: 20_000,
    required: false,
}
