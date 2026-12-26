import { AppLink } from '@/lib/AppLink'
import { ChatActivity } from '@looney/fsd/features/chat'
import ShellNotFound from '../not-found'

export default function ChatActivityPage() {
    return <ChatActivity Link={AppLink} missing={<ShellNotFound />} />
}
