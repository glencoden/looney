import { httpRouter } from 'convex/server'
import { authComponent, createAuth } from './auth'
import {
    purgeTestIdentity,
    takeTestIdentityCode,
} from './identity/testIdentityRoutes'

const http = httpRouter()

authComponent.registerRoutes(http, createAuth)

http.route({
    path: '/e2e/otp',
    method: 'POST',
    handler: takeTestIdentityCode,
})

http.route({
    path: '/e2e/purge',
    method: 'POST',
    handler: purgeTestIdentity,
})

export default http
