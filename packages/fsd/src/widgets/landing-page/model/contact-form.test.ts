import { expect, test } from 'vitest'
import { contactErrors, refusalErrors } from './contact-form'

const VALUES = {
    name: 'Ada',
    email: 'ada@example.com',
    eventDate: '',
    eventPlace: '',
    message: 'Hello',
}

test('a filled form has no errors, with or without the occasion', () => {
    expect(contactErrors(VALUES)).toEqual({})
    expect(
        contactErrors({
            ...VALUES,
            email: ' Ada@Example.com ',
            eventDate: '2027-06-12',
            eventPlace: 'Hamburg',
        })
    ).toEqual({})
})

test('each field says what is wrong with it', () => {
    expect(
        contactErrors({
            name: ' ',
            email: 'ada@example',
            eventDate: '2027-02-30',
            eventPlace: 'x'.repeat(201),
            message: 'x'.repeat(4001),
        })
    ).toEqual({
        name: 'required',
        email: 'email',
        eventDate: 'date',
        eventPlace: 'tooLong',
        message: 'tooLong',
    })
    expect(contactErrors({ ...VALUES, email: '' })).toEqual({
        email: 'required',
    })
})

test('a refusal lands at the field it names, or at the form', () => {
    expect(refusalErrors({ code: 'TEXT_REQUIRED', detail: 'message' })).toEqual(
        {
            message: 'required',
        }
    )
    expect(
        refusalErrors({ code: 'TEXT_TOO_LONG', detail: 'name: max 120' })
    ).toEqual({ name: 'tooLong' })
    expect(refusalErrors({ code: 'EMAIL_INVALID' })).toEqual({ email: 'email' })
    expect(refusalErrors({ code: 'DATE_INVALID' })).toEqual({
        eventDate: 'date',
    })
    expect(refusalErrors({ code: 'SENT_TOO_FAST' })).toEqual({
        form: 'tooFast',
    })
    expect(refusalErrors({ code: 'RATE_LIMITED' })).toEqual({
        form: 'rateLimited',
    })
    expect(refusalErrors({ code: 'NOT_FOUND' })).toEqual({ form: 'failed' })
    expect(refusalErrors(undefined)).toEqual({ form: 'failed' })
})
