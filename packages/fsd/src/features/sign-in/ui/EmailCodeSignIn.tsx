'use client'

import { Button } from '@looney/ui/components/button'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@looney/ui/components/card'
import { Field, FieldError, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@looney/ui/components/input-otp'
import { GoogleLogoIcon } from '@phosphor-icons/react'
import { Text } from '@looney/ui/components/text'
import { useState, type FormEvent } from 'react'
import { busy } from '@looney/ui/lib/busy'
import { authClient, authErrorOf } from '../../../shared/auth'

// Better Auth's default length for an email code.
const CODE_LENGTH = 6
const CODE_SLOTS = Array.from({ length: CODE_LENGTH }, (_, slot) => slot)

type Failure =
    | 'send-failed'
    | 'too-many-codes'
    | 'wrong-code'
    | 'no-answer'
    | 'google-failed'

type Act = 'code' | 'verify' | 'google'

const FAILURE_COPY: Record<Failure, string> = {
    'send-failed': 'The code could not be sent. Try again.',
    'too-many-codes': 'Too many codes were requested. Try again later.',
    'wrong-code': 'That code is wrong or has expired.',
    'no-answer': 'That did not work. Check your connection and try again.',
    'google-failed': 'Google sign-in did not start. Try again.',
}

/**
 * Signing in and signing up are the same act: the code creates the account
 * when there is none and resumes it when there is.
 */
export function EmailCodeSignIn({
    target,
    title = 'Sign in',
    address,
}: {
    target: string
    title?: string
    /** Where given, the only address that can sign in here. */
    address?: string
}) {
    const [email, setEmail] = useState(address ?? '')
    const [code, setCode] = useState('')
    const [isCodeSent, setIsCodeSent] = useState(false)
    // The act that is running. Its button shows the wait, the others rest.
    const [pending, setPending] = useState<Act | null>(null)
    const isPending = pending !== null
    const [failure, setFailure] = useState<Failure | null>(null)

    async function sendCode() {
        setPending('code')
        setFailure(null)

        const error = await authErrorOf(
            authClient.emailOtp.sendVerificationOtp({
                email: email.trim(),
                type: 'sign-in',
            })
        )

        setPending(null)

        if (error) {
            setFailure(error.status === 429 ? 'too-many-codes' : 'send-failed')

            return
        }

        setCode('')
        setIsCodeSent(true)
    }

    function submitEmail(event: FormEvent) {
        event.preventDefault()
        void sendCode()
    }

    async function verifyCode(otp: string) {
        setPending('verify')
        setFailure(null)

        const error = await authErrorOf(
            authClient.signIn.emailOtp({ email: email.trim(), otp })
        )

        if (error) {
            // Emptied so that the next sixth digit submits again.
            setCode('')
            setFailure(error.status === 0 ? 'no-answer' : 'wrong-code')
            setPending(null)

            return
        }

        // A full load, so the app's route gate sees the new session cookie.
        window.location.assign(target)
    }

    async function continueWithGoogle() {
        setPending('google')
        setFailure(null)

        // The browser leaves for Google inside this call, so an error is the
        // only way back.
        const error = await authErrorOf(
            authClient.signIn.social({
                provider: 'google',
                callbackURL: target,
            })
        )

        if (error) {
            setFailure('google-failed')
            setPending(null)
        }
    }

    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle>{isCodeSent ? 'Enter your code' : title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {address && (
                    <Text strong className="break-words">
                        {address}
                    </Text>
                )}
                {isCodeSent ? (
                    <>
                        <InputOTP
                            aria-label="Code"
                            maxLength={CODE_LENGTH}
                            value={code}
                            onChange={setCode}
                            onComplete={verifyCode}
                            disabled={isPending}
                            autoFocus
                        >
                            <InputOTPGroup>
                                {CODE_SLOTS.map((slot) => (
                                    <InputOTPSlot key={slot} index={slot} />
                                ))}
                            </InputOTPGroup>
                        </InputOTP>
                        <Button
                            variant="link"
                            className="self-start px-0"
                            {...busy(pending === 'code')}
                            disabled={isPending}
                            onClick={
                                address ? sendCode : () => setIsCodeSent(false)
                            }
                        >
                            {address
                                ? 'Send a new code'
                                : 'Use another address'}
                        </Button>
                    </>
                ) : (
                    <>
                        <Button
                            variant="accent"
                            {...busy(pending === 'google')}
                            disabled={isPending}
                            onClick={continueWithGoogle}
                        >
                            <GoogleLogoIcon weight="bold" />
                            Continue with Google
                        </Button>
                        <form
                            className="flex flex-col gap-4"
                            onSubmit={submitEmail}
                        >
                            {!address && (
                                <Field>
                                    <FieldLabel htmlFor="sign-in-email">
                                        Email
                                    </FieldLabel>
                                    <Input
                                        id="sign-in-email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                    />
                                </Field>
                            )}
                            <Button
                                type="submit"
                                {...busy(pending === 'code')}
                                disabled={isPending}
                            >
                                Email me a code
                            </Button>
                        </form>
                    </>
                )}
                {failure && <FieldError>{FAILURE_COPY[failure]}</FieldError>}
            </CardContent>
        </Card>
    )
}
