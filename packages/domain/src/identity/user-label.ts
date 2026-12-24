/** The name is empty for a person who signed up with an email code. */
export function userLabel({ name, email }: { name: string; email: string }) {
    return name.trim() || email
}
