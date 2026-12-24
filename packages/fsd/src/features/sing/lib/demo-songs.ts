const song = (
    genre: string,
    artist: string,
    title: string,
    isFavorite = false
) => ({
    _id: `${artist} ${title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    artist,
    title,
    genre,
    isFavorite,
})

/** What the demo offers, since it has no setlist to read. */
export const DEMO_SONGS = [
    song('Rock', 'AC/DC', 'Highway to Hell', true),
    song('Rock', 'Bon Jovi', 'Livin’ on a Prayer', true),
    song('Rock', 'Guns N’ Roses', 'Sweet Child o’ Mine'),
    song('Rock', 'Journey', 'Don’t Stop Believin’', true),
    song('Rock', 'Nirvana', 'Smells Like Teen Spirit'),
    song('Rock', 'Queen', 'Bohemian Rhapsody'),
    song('Rock', 'Queen', 'Don’t Stop Me Now', true),
    song('Rock', 'The Killers', 'Mr. Brightside'),
    song('Pop', 'ABBA', 'Dancing Queen', true),
    song('Pop', 'Adele', 'Rolling in the Deep'),
    song('Pop', 'Backstreet Boys', 'I Want It That Way', true),
    song('Pop', 'Britney Spears', '…Baby One More Time'),
    song('Pop', 'Dua Lipa', 'Don’t Start Now'),
    song('Pop', 'Lady Gaga', 'Shallow'),
    song('Pop', 'Robbie Williams', 'Angels', true),
    song('Pop', 'Whitney Houston', 'I Wanna Dance with Somebody'),
    song('80s', 'a-ha', 'Take On Me', true),
    song('80s', 'Bonnie Tyler', 'Total Eclipse of the Heart'),
    song('80s', 'Cyndi Lauper', 'Girls Just Want to Have Fun'),
    song('80s', 'Eurythmics', 'Sweet Dreams (Are Made of This)'),
    song('80s', 'Nena', '99 Luftballons', true),
    song('80s', 'Toto', 'Africa'),
    song('Deutsch', 'Die Ärzte', 'Westerland'),
    song('Deutsch', 'Die Toten Hosen', 'Tage wie diese', true),
    song('Deutsch', 'Helene Fischer', 'Atemlos durch die Nacht'),
    song('Deutsch', 'Herbert Grönemeyer', 'Männer'),
    song('Deutsch', 'Peter Fox', 'Haus am See'),
    song('Deutsch', 'Udo Jürgens', 'Griechischer Wein'),
    song('Soul', 'Amy Winehouse', 'Valerie', true),
    song('Soul', 'Aretha Franklin', 'Respect'),
    song('Soul', 'Bill Withers', 'Ain’t No Sunshine'),
    song('Soul', 'Gloria Gaynor', 'I Will Survive'),
]

export const DEMO_SINGERS = [
    'Ada',
    'Emre',
    'Fiona',
    'Karl',
    'Lea',
    'Hala',
    'Ivo',
]
