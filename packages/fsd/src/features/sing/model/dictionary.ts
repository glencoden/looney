import { createContext, useContext } from 'react'
import { dictionaryFor, type Dictionary } from '../lib/dictionary'

export const DictionaryContext = createContext<Dictionary>(dictionaryFor([]))

/** The app's texts in the phone's language. */
export const useTexts = () => useContext(DictionaryContext)
